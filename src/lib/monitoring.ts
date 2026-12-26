import crypto from "crypto";
import { connect } from "@/database/mongo.config";
import { ErrorEvent } from "@/models/ErrorEvent";
import Env from "@/config/env";
import { getMailConfigStatus, sendEmail } from "@/config/mail";
import {
  DAILY_SUMMARY_MIN_HITS,
  ERROR_TTL_MS,
  MAX_USER_KEYS,
  MAX_WINDOW_AGE_MS,
  MAX_WINDOW_HITS,
  classifyError,
  computeFingerprint,
  evaluateAlertThreshold,
  formatDailyBucket,
  normalizeErrorMessage,
  normalizeRoute,
  parseSentryDsn,
  sanitizeText,
  type ErrorCategory,
  type ErrorSeverity,
  type ErrorSource,
} from "./monitoringCore";

export interface ReportErrorInput {
  source: ErrorSource;
  category?: ErrorCategory;
  title?: string;
  message: string;
  route?: string;
  statusCode?: number;
  appVersion?: string;
  platform?: string;
  stack?: string;
  userKey?: string;
  skipAlertEmail?: boolean;
  skipSentry?: boolean;
}

function escapeHtml(value: unknown): string {
  return String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function hashUserKey(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = String(raw).trim().toLowerCase();
  if (!trimmed) return null;
  return crypto.createHash("sha256").update(trimmed).digest("hex").slice(0, 12);
}

/**
 * Pure HTTP Sentry envelope sender — requires zero extra npm packages and
 * works identically in serverless Node functions, browsers, and Expo OTA.
 */
export async function sendToSentryHttp(payload: {
  dsn?: string;
  source: ErrorSource;
  severity: ErrorSeverity;
  category: ErrorCategory;
  title: string;
  message: string;
  route: string;
  stack?: string;
  statusCode?: number;
  appVersion?: string;
  platform?: string;
  fingerprint: string;
}): Promise<boolean> {
  const dsn = (payload.dsn ?? process.env.SENTRY_DSN ?? Env.SENTRY_DSN ?? "").trim();
  const parsed = parseSentryDsn(dsn);
  if (!parsed) return false;

  try {
    const eventId = crypto.randomBytes(16).toString("hex");
    const sentAt = new Date().toISOString();
    const level =
      payload.severity === "critical"
        ? "fatal"
        : payload.severity === "high"
          ? "error"
          : payload.severity === "medium"
            ? "warning"
            : "info";

    const header = JSON.stringify({
      event_id: eventId,
      sent_at: sentAt,
      dsn,
    });
    const itemHeader = JSON.stringify({ type: "event" });
    const eventBody = JSON.stringify({
      event_id: eventId,
      timestamp: Date.now() / 1000,
      platform: payload.source === "api" ? "node" : "javascript",
      level,
      environment: process.env.VERCEL_ENV || process.env.NODE_ENV || "production",
      release: payload.appVersion || undefined,
      fingerprint: [payload.fingerprint],
      message: { formatted: payload.title },
      tags: {
        source: payload.source,
        category: payload.category,
        route: payload.route,
        app_platform: payload.platform || payload.source,
        status_code: payload.statusCode ? String(payload.statusCode) : undefined,
      },
      extra: {
        message: payload.message,
        stack: payload.stack,
      },
    });

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 3000);
    try {
      const res = await fetch(parsed.envelopeUrl, {
        method: "POST",
        headers: {
          "Content-Type": "application/x-sentry-envelope",
          "X-Sentry-Auth": `Sentry sentry_version=7, sentry_key=${parsed.publicKey}, sentry_client=sadhak-monitor/1.0`,
        },
        body: `${header}\n${itemHeader}\n${eventBody}`,
        signal: controller.signal,
      });
      return res.ok;
    } finally {
      clearTimeout(timer);
    }
  } catch {
    return false;
  }
}

export function getAlertRecipient(): string {
  return (process.env.ALERT_EMAIL || Env.ALERT_EMAIL || "sahajogtelangana@gmail.com").trim();
}

function severityColor(severity: string): string {
  switch (severity) {
    case "critical":
      return "#B91C1C";
    case "high":
      return "#C2410C";
    case "medium":
      return "#B45309";
    default:
      return "#4B5563";
  }
}

function buildAlertEmailHtml(params: {
  severity: string;
  source: string;
  category: string;
  title: string;
  message: string;
  route: string;
  reason: string;
  windowCount: number;
  distinctUsers: number;
  totalCount: number;
  firstSeen: Date;
  lastSeen: Date;
  sampleStack?: string;
}): string {
  const color = severityColor(params.severity);
  const appUrl = (process.env.APP_URL || Env.APP_URL || "https://www.sahajayogatelangana.org").replace(/\/$/, "");
  return `
    <!DOCTYPE html>
    <html>
      <body style="font-family: Arial, sans-serif; color: #222; line-height: 1.5; max-width: 640px; margin: 0 auto; padding: 20px;">
        <div style="border: 1px solid #e5e7eb; border-radius: 10px; overflow: hidden;">
          <div style="background: ${color}; color: #fff; padding: 14px 20px;">
            <strong style="text-transform: uppercase; font-size: 12px; letter-spacing: 0.06em;">${escapeHtml(params.severity)} Alert</strong>
            <h2 style="margin: 4px 0 0; font-size: 18px;">${escapeHtml(params.title)}</h2>
          </div>
          <div style="padding: 20px;">
            <p style="margin: 0 0 12px;"><strong>Trigger:</strong> ${escapeHtml(params.reason)}</p>
            <table style="width: 100%; border-collapse: collapse; font-size: 14px; margin-bottom: 16px;">
              <tr><td style="padding: 6px 0; color: #666; width: 140px;">Source</td><td><strong>${escapeHtml(params.source)}</strong> (${escapeHtml(params.category)})</td></tr>
              <tr><td style="padding: 6px 0; color: #666;">Route</td><td><code>${escapeHtml(params.route)}</code></td></tr>
              <tr><td style="padding: 6px 0; color: #666;">Window Hits</td><td>${params.windowCount} (total: ${params.totalCount})</td></tr>
              <tr><td style="padding: 6px 0; color: #666;">Affected Users</td><td>${params.distinctUsers}</td></tr>
              <tr><td style="padding: 6px 0; color: #666;">First Seen</td><td>${params.firstSeen.toISOString()}</td></tr>
              <tr><td style="padding: 6px 0; color: #666;">Last Seen</td><td>${params.lastSeen.toISOString()}</td></tr>
            </table>
            <div style="background: #f9fafb; border: 1px solid #e5e7eb; border-radius: 8px; padding: 12px; font-size: 13px; margin-bottom: 16px;">
              <strong>Message:</strong><br/>${escapeHtml(params.message)}
            </div>
            ${
              params.sampleStack
                ? `<pre style="background: #111827; color: #f3f4f6; padding: 12px; border-radius: 8px; font-size: 11px; overflow-x: auto; white-space: pre-wrap;">${escapeHtml(params.sampleStack.slice(0, 1200))}</pre>`
                : ""
            }
            <p style="font-size: 13px; color: #555; margin-top: 16px;">
              Open the <strong>Sadhak app → Profile → Admin → System Health</strong> or check
              <a href="${escapeHtml(appUrl)}/api/health">${escapeHtml(appUrl)}/api/health</a>.
            </p>
          </div>
        </div>
      </body>
    </html>
  `;
}

/**
 * Send a raw monitoring alert email without calling back into recordServerError
 * (prevents infinite recursion if SMTP itself is failing).
 */
export async function sendAlertEmail(subject: string, html: string): Promise<boolean> {
  const status = getMailConfigStatus();
  if (!status.configured) return false;
  try {
    await sendEmail(getAlertRecipient(), subject, html);
    return true;
  } catch (error) {
    console.error(`[monitoring] Alert email failed ("${subject}"):`, error);
    return false;
  }
}

export async function sendTestAlertEmail(): Promise<{ sent: boolean; recipient: string; reason?: string }> {
  const recipient = getAlertRecipient();
  const status = getMailConfigStatus();
  if (!status.configured) {
    return {
      sent: false,
      recipient,
      reason: "SMTP is not fully configured (missing host, user, password, or from address).",
    };
  }

  const html = buildAlertEmailHtml({
    severity: "medium",
    source: "api",
    category: "other",
    title: "Test Alert — Monitoring is Live",
    message: "This is a test email triggered from Sadhak System Health to confirm alert delivery works.",
    route: "/api/auth/admin/health",
    reason: "Manual test alert",
    windowCount: 1,
    distinctUsers: 1,
    totalCount: 1,
    firstSeen: new Date(),
    lastSeen: new Date(),
  });

  try {
    await sendEmail(recipient, "[Sadhak Monitor] Test Alert — Email Delivery OK", html);
    return { sent: true, recipient };
  } catch (error: any) {
    const code = error?.code ? ` [${String(error.code)}]` : "";
    const detail = sanitizeText(error?.message || "Failed to send test email", 240);
    const meta = `port=${status.port}, secure=${status.secure}, fallback=${status.usingFallback}`;
    const reason = `${detail}${code} (${meta})`;
    console.error("[monitoring] Test alert email failed:", reason);
    return {
      sent: false,
      recipient,
      reason,
    };
  }
}

/**
 * Record an error event into MongoDB (grouped by fingerprint), forward to
 * Sentry HTTP when configured, and send a threshold email alert if breached.
 * Never throws so callers aren't disrupted by monitoring failures.
 */
export async function recordErrorEvent(input: ReportErrorInput): Promise<{
  recorded: boolean;
  alerted: boolean;
  fingerprint: string;
  severity: ErrorSeverity;
}> {
  const route = normalizeRoute(input.route);
  const rawMessage = sanitizeText(input.message || "Unknown error", 500);
  const normalizedMsg = normalizeErrorMessage(rawMessage);
  const { severity, category } = classifyError({
    source: input.source,
    category: input.category,
    route,
    message: rawMessage,
    statusCode: input.statusCode,
  });
  const title = sanitizeText(input.title || normalizedMsg, 160);
  const fingerprint = computeFingerprint(input.source, category, route, rawMessage);
  const sampleStack = input.stack ? sanitizeText(input.stack, 1800) : undefined;
  const now = new Date();

  // Always fire Sentry HTTP independently of MongoDB so DB outages still alert!
  const sentryPromise = input.skipSentry
    ? Promise.resolve(false)
    : sendToSentryHttp({
        source: input.source,
        severity,
        category,
        title,
        message: rawMessage,
        route,
        stack: sampleStack,
        statusCode: input.statusCode,
        appVersion: input.appVersion,
        platform: input.platform,
        fingerprint,
      });

  let alerted = false;
  let recorded = false;

  try {
    await connect();
    const userHash = hashUserKey(input.userKey);
    const cutoff = now.getTime() - MAX_WINDOW_AGE_MS;
    const todayBucket = formatDailyBucket(now);

    const existing = await ErrorEvent.findOne({ fingerprint });

    let doc: any;
    if (!existing) {
      doc = await ErrorEvent.create({
        fingerprint,
        source: input.source,
        severity,
        category,
        title,
        message: rawMessage,
        route,
        statusCode: input.statusCode,
        appVersion: input.appVersion ? sanitizeText(input.appVersion, 40) : undefined,
        platform: input.platform ? sanitizeText(input.platform, 30) : undefined,
        sampleStack,
        totalCount: 1,
        windowHits: [now],
        userKeys: userHash ? [userHash] : [],
        dailyBucket: todayBucket,
        dailyCount: 1,
        status: "open",
        firstSeen: now,
        lastSeen: now,
        lastAlertCount: 0,
        alertCount: 0,
        expiresAt: new Date(now.getTime() + ERROR_TTL_MS),
      });
    } else {
      const prunedHits = (Array.isArray(existing.windowHits) ? existing.windowHits : [])
        .map((d: any) => new Date(d))
        .filter((d: Date) => d.getTime() >= cutoff);
      const wentQuiet = prunedHits.length === 0;
      prunedHits.push(now);
      const cappedHits = prunedHits.slice(-MAX_WINDOW_HITS);

      let nextUserKeys: string[] = wentQuiet
        ? []
        : Array.isArray(existing.userKeys)
          ? [...existing.userKeys]
          : [];
      if (userHash && !nextUserKeys.includes(userHash)) {
        nextUserKeys.push(userHash);
      }
      if (nextUserKeys.length > MAX_USER_KEYS) {
        nextUserKeys = nextUserKeys.slice(-MAX_USER_KEYS);
      }

      const nextDailyCount =
        existing.dailyBucket === todayBucket ? (existing.dailyCount || 0) + 1 : 1;

      existing.severity = severity;
      existing.category = category;
      existing.title = title;
      existing.message = rawMessage;
      existing.route = route;
      if (input.statusCode) existing.statusCode = input.statusCode;
      if (input.appVersion) existing.appVersion = sanitizeText(input.appVersion, 40);
      if (input.platform) existing.platform = sanitizeText(input.platform, 30);
      if (sampleStack) existing.sampleStack = sampleStack;
      existing.totalCount = (existing.totalCount || 0) + 1;
      existing.windowHits = cappedHits;
      existing.userKeys = nextUserKeys;
      existing.dailyBucket = todayBucket;
      existing.dailyCount = nextDailyCount;
      // Re-open if a previously resolved issue recurs
      if (existing.status === "resolved") {
        existing.status = "open";
      }
      existing.lastSeen = now;
      existing.expiresAt = new Date(now.getTime() + ERROR_TTL_MS);

      doc = await existing.save();
    }

    recorded = true;

    if (!input.skipAlertEmail && doc.status !== "acknowledged") {
      const check = evaluateAlertThreshold({
        severity: doc.severity,
        windowHits: doc.windowHits,
        userKeys: doc.userKeys,
        lastAlertedAt: doc.lastAlertedAt,
        lastAlertCount: doc.lastAlertCount,
        now,
      });

      if (check.fire) {
        const html = buildAlertEmailHtml({
          severity: doc.severity,
          source: doc.source,
          category: doc.category,
          title: doc.title,
          message: doc.message,
          route: doc.route,
          reason: check.reason,
          windowCount: check.windowCount,
          distinctUsers: check.distinctUsers,
          totalCount: doc.totalCount,
          firstSeen: new Date(doc.firstSeen),
          lastSeen: new Date(doc.lastSeen),
          sampleStack: doc.sampleStack,
        });
        const subject = `[Sadhak ${doc.severity.toUpperCase()}] ${doc.title} (${check.windowCount} hits)`;
        alerted = await sendAlertEmail(subject, html);
        if (alerted) {
          doc.lastAlertedAt = now;
          doc.lastAlertCount = check.windowCount;
          doc.alertCount = (doc.alertCount || 0) + 1;
          await doc.save();
        }
      }
    }
  } catch (err) {
    console.error("[monitoring] Failed to persist error event:", err);
  }

  await sentryPromise.catch(() => {});

  return { recorded, alerted, fingerprint, severity };
}

export async function recordServerError(
  error: unknown,
  context: Omit<ReportErrorInput, "source" | "message" | "stack"> & { source?: ErrorSource } = {}
) {
  const errObj = error as any;
  const message =
    typeof error === "string"
      ? error
      : errObj?.message || String(error || "Unknown server error");
  const stack = errObj?.stack ? String(errObj.stack) : undefined;

  return recordErrorEvent({
    source: context.source || "api",
    category: context.category,
    title: context.title,
    message,
    route: context.route,
    statusCode: context.statusCode ?? 500,
    appVersion: context.appVersion,
    platform: context.platform || "server",
    stack,
    userKey: context.userKey,
    skipAlertEmail: context.skipAlertEmail,
    skipSentry: context.skipSentry,
  });
}

/**
 * Evaluate open errors for missed threshold alerts AND send a daily digest
 * for low-frequency recurring issues (>= DAILY_SUMMARY_MIN_HITS in 24h).
 */
export async function runMonitoringDigest(options?: { sendDigest?: boolean }) {
  await connect();
  const now = new Date();
  const since24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const openEvents = await ErrorEvent.find({
    status: "open",
    lastSeen: { $gte: since24h },
  })
    .sort({ lastSeen: -1 })
    .limit(100);

  let thresholdAlertsSent = 0;
  const digestItems: any[] = [];

  for (const doc of openEvents) {
    const check = evaluateAlertThreshold({
      severity: doc.severity,
      windowHits: doc.windowHits || [],
      userKeys: doc.userKeys || [],
      lastAlertedAt: doc.lastAlertedAt,
      lastAlertCount: doc.lastAlertCount,
      now,
    });

    if (check.fire) {
      const html = buildAlertEmailHtml({
        severity: doc.severity,
        source: doc.source,
        category: doc.category,
        title: doc.title,
        message: doc.message,
        route: doc.route,
        reason: check.reason,
        windowCount: check.windowCount,
        distinctUsers: check.distinctUsers,
        totalCount: doc.totalCount,
        firstSeen: new Date(doc.firstSeen),
        lastSeen: new Date(doc.lastSeen),
        sampleStack: doc.sampleStack,
      });
      const sent = await sendAlertEmail(
        `[Sadhak ${doc.severity.toUpperCase()}] ${doc.title} (${check.windowCount} hits)`,
        html
      );
      if (sent) {
        doc.lastAlertedAt = now;
        doc.lastAlertCount = check.windowCount;
        doc.alertCount = (doc.alertCount || 0) + 1;
        await doc.save();
        thresholdAlertsSent++;
      }
      continue;
    }

    const hits24h = doc.dailyBucket === formatDailyBucket(now) ? doc.dailyCount || 0 : 0;
    if (hits24h >= DAILY_SUMMARY_MIN_HITS) {
      digestItems.push(doc);
    }
  }

  let digestSent = false;
  if (options?.sendDigest !== false && digestItems.length > 0) {
    const rowsHtml = digestItems
      .slice(0, 25)
      .map(
        (item) => `
          <tr>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">
              <span style="color: ${severityColor(item.severity)}; font-weight: bold; text-transform: uppercase; font-size: 11px;">${escapeHtml(item.severity)}</span>
            </td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${escapeHtml(item.source)}</td>
            <td style="padding: 8px; border-bottom: 1px solid #eee;">${escapeHtml(item.title)}<br/><code style="font-size: 11px; color: #666;">${escapeHtml(item.route)}</code></td>
            <td style="padding: 8px; border-bottom: 1px solid #eee; text-align: right;">${item.dailyCount || item.totalCount}</td>
          </tr>`
      )
      .join("");

    const digestHtml = `
      <!DOCTYPE html>
      <html>
        <body style="font-family: Arial, sans-serif; color: #222; line-height: 1.5; max-width: 680px; margin: 0 auto; padding: 20px;">
          <h2 style="margin-bottom: 4px;">Sadhak Daily Error Summary</h2>
          <p style="color: #666; margin-top: 0;">${digestItems.length} recurring issue(s) seen at least ${DAILY_SUMMARY_MIN_HITS} times today (${formatDailyBucket(now)}).</p>
          <table style="width: 100%; border-collapse: collapse; font-size: 13px;">
            <thead>
              <tr style="background: #f3f4f6; text-align: left;">
                <th style="padding: 8px;">Severity</th>
                <th style="padding: 8px;">Source</th>
                <th style="padding: 8px;">Issue</th>
                <th style="padding: 8px; text-align: right;">Today</th>
              </tr>
            </thead>
            <tbody>${rowsHtml}</tbody>
          </table>
        </body>
      </html>
    `;
    digestSent = await sendAlertEmail(
      `[Sadhak Monitor] Daily Summary — ${digestItems.length} recurring issue(s)`,
      digestHtml
    );
  }

  return {
    checked: openEvents.length,
    thresholdAlertsSent,
    digestItems: digestItems.length,
    digestSent,
  };
}
