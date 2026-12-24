import {
  SNOOZE_DEFAULT_DAYS,
  SNOOZE_MAX_DAYS,
  SNOOZE_MIN_DAYS,
  SNOOZE_WEEKLY_DAYS,
  TERMINAL_STATUSES,
} from "@/constants/snooze";

const LEGACY_STATUS_MAP: Record<string, string> = {
  new: "New",
  contacted: "Contacted",
  "follow-up scheduled": "Follow-up scheduled",
  "practicing weekly": "Practicing Weekly",
  "continuing weekly": "Practicing Weekly",
  established: "Established",
  converted: "Established",
  "not interested": "Not Interested",
  dormant: "Not Interested",
};

export function normalizeFollowUpStatus(status?: string | null): string {
  const trimmed = String(status || "").trim();
  if (!trimmed) return "New";
  return LEGACY_STATUS_MAP[trimmed.toLowerCase()] || trimmed;
}

export function isTerminalStatus(status: string): boolean {
  const normalized = normalizeFollowUpStatus(status);
  return TERMINAL_STATUSES.some(
    (s) => s.toLowerCase() === normalized.toLowerCase() || s.toLowerCase() === String(status || "").trim().toLowerCase(),
  );
}

export function defaultSnoozeDaysForStatus(status: string): number {
  const normalized = normalizeFollowUpStatus(status);
  if (normalized === "Practicing Weekly") return SNOOZE_WEEKLY_DAYS;
  return SNOOZE_DEFAULT_DAYS;
}

export function clampSnoozeDays(days: number | undefined | null): number {
  if (!Number.isFinite(days)) return SNOOZE_DEFAULT_DAYS;
  const rounded = Math.round(days as number);
  if (rounded < SNOOZE_MIN_DAYS) return SNOOZE_MIN_DAYS;
  if (rounded > SNOOZE_MAX_DAYS) return SNOOZE_MAX_DAYS;
  return rounded;
}

export function computeSnoozedUntil(now: Date, days: number | undefined | null): Date {
  return new Date(now.getTime() + clampSnoozeDays(days) * 24 * 60 * 60 * 1000);
}
