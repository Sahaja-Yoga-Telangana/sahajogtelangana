export type ErrorSource = "api" | "web" | "app";
export type ErrorSeverity = "critical" | "high" | "medium" | "low";
export type ErrorCategory =
  | "db"
  | "smtp"
  | "auth"
  | "payment"
  | "api"
  | "ui"
  | "network"
  | "ocr"
  | "other";

export interface ThresholdRule {
  minHits: number;
  minUsers?: number;
  windowMs: number;
  cooldownMs: number;
}

/**
 * Balanced thresholds ("not too strict, not too loose"):
 * - Critical: >= 3 hits in 15 min (2h cooldown)
 * - High: >= 10 hits in 1 hour OR >= 3 distinct users in 1 hour (2h cooldown)
 * - Medium: >= 15 hits in 2 hours (4h cooldown)
 * - Daily summary: >= 2 hits/day for low-frequency recurring issues
 */
export const ALERT_RULES: Record<Exclude<ErrorSeverity, "low">, ThresholdRule> = {
  critical: {
    minHits: 3,
    windowMs: 15 * 60 * 1000,
    cooldownMs: 2 * 60 * 60 * 1000,
  },
  high: {
    minHits: 10,
    minUsers: 3,
    windowMs: 60 * 60 * 1000,
    cooldownMs: 2 * 60 * 60 * 1000,
  },
  medium: {
    minHits: 15,
    windowMs: 2 * 60 * 60 * 1000,
    cooldownMs: 4 * 60 * 60 * 1000,
  },
};

export const DAILY_SUMMARY_MIN_HITS = 2;
export const MAX_WINDOW_HITS = 200;
export const MAX_WINDOW_AGE_MS = 2 * 60 * 60 * 1000;
export const MAX_USER_KEYS = 100;
export const SPIKE_REALERT_MULTIPLIER = 5;
export const ERROR_TTL_MS = 30 * 24 * 60 * 60 * 1000;

export function normalizeRoute(rawRoute?: string | null): string {
  if (!rawRoute) return "unknown";
  const withoutQuery = String(rawRoute).split("?")[0].split("#")[0].trim();
  if (!withoutQuery) return "unknown";

  return withoutQuery
    .replace(/\/[0-9a-f]{24}(?=\/|$)/gi, "/:id")
    .replace(/\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}(?=\/|$)/gi, "/:id")
    .replace(/\/[0-9a-f]{24,}(?=\/|$)/gi, "/:token")
    .replace(/\/\d+(?=\/|$)/g, "/:id")
    .slice(0, 180);
}

/**
 * Strip dynamic parts (names after em-dash in admin subjects, ticket IDs,
 * ObjectIds, emails, phone numbers, timestamps, query strings) so recurring
 * instances of the same bug collapse into a single fingerprint.
 */
export function normalizeErrorMessage(rawMessage: string): string {
  return String(rawMessage || "Unknown error")
    .replace(/\s+/g, " ")
    // Collapse "New Center Registration — Ravi K" style suffixes
    .replace(/—\s*[^:"]+/g, "— :detail")
    .replace(/DEL-[A-Z0-9-]+/gi, "DEL-:id")
    .replace(/SYT-[A-Z0-9]+/gi, "SYT-:id")
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, ":email")
    .replace(/\b[0-9a-f]{24}\b/gi, ":id")
    .replace(/\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi, ":uuid")
    .replace(/\b\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d+)?Z?\b/g, ":timestamp")
    .replace(/(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, ":phone")
    .replace(/\b\d{5,}\b/g, ":num")
    .trim()
    .slice(0, 400);
}

export function sanitizeText(raw?: string | null, maxLen = 600): string {
  if (!raw) return "";
  return String(raw)
    .replace(/Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi, "Bearer [REDACTED]")
    .replace(/(password|passwd|secret|token|apikey|api_key|authorization|cookie)\s*[:=]\s*["']?[^\s"',;}]+/gi, "$1=[REDACTED]")
    .replace(/[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g, "[email]")
    .replace(/(?:\+?91[\s-]?)?[6-9]\d{9}\b/g, "[phone]")
    .slice(0, maxLen);
}

export function classifyError(input: {
  source: ErrorSource;
  category?: ErrorCategory;
  route?: string;
  message?: string;
  statusCode?: number;
}): { severity: ErrorSeverity; category: ErrorCategory } {
  const msg = String(input.message || "").toLowerCase();
  const route = normalizeRoute(input.route).toLowerCase();
  const status = input.statusCode ?? 0;

  let category: ErrorCategory = input.category || "other";

  if (
    category === "db" ||
    /mongooseserverselectionerror|buffering timed out|mongoservererror|e11000|replicaSetNoPrimary|topology was destroyed|econnrefused.*27017/i.test(
      msg
    )
  ) {
    category = "db";
  } else if (
    category === "smtp" ||
    /missing credentials for "plain"|eauth|smtp|nodemailer|failed to send admin notification/i.test(msg)
  ) {
    category = "smtp";
  } else if (route.includes("/api/ocr") || category === "ocr") {
    category = "ocr";
  } else if (route.includes("/api/payments") || route.includes("/pay/") || category === "payment") {
    category = "payment";
  } else if (route.includes("/api/auth") || /oauth_callback_error|next-auth/i.test(msg) || category === "auth") {
    category = "auth";
  } else if (category === "ui" || /errorboundary|render error|cannot read propert|undefined is not/i.test(msg)) {
    category = "ui";
  } else if (category === "network" || /network error|timeout|econnaborted|failed to fetch/i.test(msg)) {
    category = "network";
  } else if (input.source === "api" || route.startsWith("/api/")) {
    category = "api";
  }

  // Critical outages
  if (
    category === "db" &&
    /serverselectionerror|buffering timed out|econnrefused|replicasetnoprimary|topology was destroyed/i.test(msg)
  ) {
    return { severity: "critical", category };
  }
  if (category === "smtp" && /missing credentials|eauth|invalid login|authentication failed/i.test(msg)) {
    return { severity: "critical", category };
  }
  if (route.includes("/api/health")) {
    return { severity: "critical", category: "db" };
  }
  if (status >= 500 && (category === "payment" || (category === "auth" && !/state cookie/i.test(msg)))) {
    return { severity: "critical", category };
  }

  // High severity
  if (
    category === "db" ||
    category === "ocr" ||
    status >= 500 ||
    (category === "smtp" && input.source === "api")
  ) {
    return { severity: "high", category };
  }

  // Medium severity
  if (
    category === "ui" ||
    category === "network" ||
    (category === "auth" && /oauth_callback_error|state cookie|client_id/i.test(msg))
  ) {
    return { severity: "medium", category };
  }

  return { severity: "low", category };
}

/** Pure JS FNV-1a 64-bit-ish hex hash (works in Node, browser, and React Native). */
export function shortHash(input: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x01000193;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 ^= ch;
    h1 = Math.imul(h1, 0x01000193);
    h2 ^= ch + i;
    h2 = Math.imul(h2, 0x85ebca6b);
  }
  const p1 = (h1 >>> 0).toString(16).padStart(8, "0");
  const p2 = (h2 >>> 0).toString(16).padStart(8, "0");
  return `${p1}${p2}`;
}

export function computeFingerprint(
  source: ErrorSource,
  category: ErrorCategory,
  route: string,
  message: string
): string {
  const key = [
    source,
    category,
    normalizeRoute(route).toLowerCase(),
    normalizeErrorMessage(message).toLowerCase(),
  ].join("|");
  return shortHash(key);
}

export interface AlertCheckInput {
  severity: ErrorSeverity;
  windowHits: Date[];
  userKeys: string[];
  lastAlertedAt?: Date | null;
  lastAlertCount?: number;
  now?: Date;
}

export interface AlertCheckResult {
  fire: boolean;
  reason: string;
  windowCount: number;
  distinctUsers: number;
}

export function evaluateAlertThreshold(input: AlertCheckInput): AlertCheckResult {
  const now = input.now ?? new Date();
  if (input.severity === "low") {
    return { fire: false, reason: "low_severity_digest_only", windowCount: 0, distinctUsers: 0 };
  }

  const rule = ALERT_RULES[input.severity];
  const cutoff = now.getTime() - rule.windowMs;
  const recentHits = (input.windowHits || []).filter((d) => new Date(d).getTime() >= cutoff);
  const windowCount = recentHits.length;
  const distinctUsers = new Set((input.userKeys || []).filter(Boolean)).size;

  const hitBreached = windowCount >= rule.minHits;
  const userBreached = Boolean(rule.minUsers && distinctUsers >= rule.minUsers);

  if (!hitBreached && !userBreached) {
    return { fire: false, reason: "below_threshold", windowCount, distinctUsers };
  }

  if (input.lastAlertedAt) {
    const elapsed = now.getTime() - new Date(input.lastAlertedAt).getTime();
    const prevCount = Math.max(1, input.lastAlertCount || 0);
    const isMajorSpike = windowCount >= prevCount * SPIKE_REALERT_MULTIPLIER;

    if (elapsed < rule.cooldownMs && !isMajorSpike) {
      return { fire: false, reason: "in_cooldown", windowCount, distinctUsers };
    }
    if (isMajorSpike && elapsed < rule.cooldownMs) {
      return {
        fire: true,
        reason: `spike_${SPIKE_REALERT_MULTIPLIER}x (${windowCount} hits in window)`,
        windowCount,
        distinctUsers,
      };
    }
  }

  const reason = hitBreached
    ? `${windowCount} hits in last ${Math.round(rule.windowMs / 60000)}m (threshold ${rule.minHits})`
    : `${distinctUsers} affected users in window (threshold ${rule.minUsers})`;

  return { fire: true, reason, windowCount, distinctUsers };
}

export function formatDailyBucket(date: Date = new Date()): string {
  return date.toISOString().slice(0, 10);
}

export function parseSentryDsn(dsn: string): {
  envelopeUrl: string;
  publicKey: string;
} | null {
  try {
    const trimmed = dsn.trim();
    if (!trimmed) return null;
    const url = new URL(trimmed);
    const publicKey = url.username;
    const projectId = url.pathname.replace(/^\/+/, "");
    if (!publicKey || !projectId) return null;
    const envelopeUrl = `${url.protocol}//${url.host}/api/${projectId}/envelope/`;
    return { envelopeUrl, publicKey };
  } catch {
    return null;
  }
}

export function shouldIgnoreClientError(input: {
  statusCode?: number;
  message?: string;
  route?: string;
}): boolean {
  const route = String(input.route || "").toLowerCase();
  if (route.includes("/telemetry/error")) return true;

  const status = input.statusCode ?? 0;
  // Ignore expected client/auth/validation status codes
  if (status >= 400 && status < 500 && status !== 408 && status !== 429) {
    return true;
  }

  const msg = String(input.message || "").toLowerCase();
  if (/aborterror|canceled|cancelled|resizeobserver loop/i.test(msg)) {
    return true;
  }

  return false;
}
