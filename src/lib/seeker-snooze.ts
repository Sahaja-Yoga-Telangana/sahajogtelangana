import {
  SNOOZE_DEFAULT_DAYS,
  SNOOZE_MAX_DAYS,
  SNOOZE_MIN_DAYS,
  SNOOZE_WEEKLY_DAYS,
  STALE_ASSIGNMENT_MS,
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

export function computeStaleAssignmentCutoff(now: Date = new Date()): Date {
  return new Date(now.getTime() - STALE_ASSIGNMENT_MS);
}

/**
 * Mongo filter selecting non-terminal, incomplete seeker assignments whose assignment
 * age (and latest contact date, if any) is at least STALE_ASSIGNMENT_DAYS old.
 */
export function buildStaleAssignmentFilter(now: Date = new Date()): Record<string, any> {
  const cutoff = computeStaleAssignmentCutoff(now);
  return {
    assignedVolunteer: { $exists: true, $nin: ["", null] },
    $and: [
      {
        $or: [
          { volunteerFollowUpCompletedAt: { $exists: false } },
          { volunteerFollowUpCompletedAt: null },
        ],
      },
      {
        $or: [
          { followUpStatus: { $exists: false } },
          { followUpStatus: { $nin: TERMINAL_STATUSES } },
        ],
      },
      {
        $or: [
          { assignedAt: { $lte: cutoff } },
          { assignedAt: { $exists: false }, addedAt: { $lte: cutoff } },
          { assignedAt: null, addedAt: { $lte: cutoff } },
        ],
      },
      {
        $or: [
          { lastContactDate: { $exists: false } },
          { lastContactDate: null },
          { lastContactDate: { $lte: cutoff } },
        ],
      },
    ],
  };
}

/**
 * Automatically returns stale assigned seekers (7+ days with no follow-up update) back to the shared pool.
 */
export async function releaseStaleAssignments(
  SeekerModel: { updateMany: (filter: Record<string, any>, update: Record<string, any>) => Promise<any> },
  now: Date = new Date(),
): Promise<number> {
  const result = await SeekerModel.updateMany(buildStaleAssignmentFilter(now), {
    $set: { assignedVolunteer: "" },
    $unset: {
      assignedAt: "",
      snoozedUntil: "",
      snoozedBy: "",
      snoozeReason: "",
      volunteerFollowUpCompletedAt: "",
      volunteerFollowUpCompletedBy: "",
    },
  });
  return Number(result?.modifiedCount ?? 0);
}
