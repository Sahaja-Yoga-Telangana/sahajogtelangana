import { describe, it, expect } from "vitest";
import {
  isTerminalStatus,
  clampSnoozeDays,
  computeSnoozedUntil,
  computeStaleAssignmentCutoff,
  buildStaleAssignmentFilter,
  releaseStaleAssignments,
  normalizeFollowUpStatus,
  defaultSnoozeDaysForStatus,
} from "@/lib/seeker-snooze";
import {
  SNOOZE_DEFAULT_DAYS,
  SNOOZE_WEEKLY_DAYS,
  SNOOZE_MIN_DAYS,
  SNOOZE_MAX_DAYS,
  STALE_ASSIGNMENT_DAYS,
} from "@/constants/snooze";

const DAY_MS = 24 * 60 * 60 * 1000;

describe("isTerminalStatus & lifecycle helpers", () => {
  it("flags Established, Not Interested, and legacy aliases as terminal", () => {
    expect(isTerminalStatus("Established")).toBe(true);
    expect(isTerminalStatus("Not Interested")).toBe(true);
    expect(isTerminalStatus("Converted")).toBe(true);
    expect(isTerminalStatus("Dormant")).toBe(true);
  });

  it("keeps intermediate lifecycle statuses non-terminal and sets weekly cadence", () => {
    expect(isTerminalStatus("New")).toBe(false);
    expect(isTerminalStatus("Contacted")).toBe(false);
    expect(isTerminalStatus("Follow-up scheduled")).toBe(false);
    expect(isTerminalStatus("Practicing Weekly")).toBe(false);
    expect(defaultSnoozeDaysForStatus("Practicing Weekly")).toBe(SNOOZE_WEEKLY_DAYS);
    expect(defaultSnoozeDaysForStatus("Contacted")).toBe(SNOOZE_DEFAULT_DAYS);
    expect(normalizeFollowUpStatus("Converted")).toBe("Established");
    expect(normalizeFollowUpStatus("Dormant")).toBe("Not Interested");
  });
});

describe("clampSnoozeDays", () => {
  it("uses the default when no days are provided", () => {
    expect(clampSnoozeDays(undefined)).toBe(SNOOZE_DEFAULT_DAYS);
    expect(clampSnoozeDays(null)).toBe(SNOOZE_DEFAULT_DAYS);
    expect(clampSnoozeDays(NaN)).toBe(SNOOZE_DEFAULT_DAYS);
  });

  it("rounds fractional values", () => {
    expect(clampSnoozeDays(3.5)).toBe(4);
  });

  it("clamps below the minimum", () => {
    expect(clampSnoozeDays(0)).toBe(SNOOZE_MIN_DAYS);
    expect(clampSnoozeDays(-3)).toBe(SNOOZE_MIN_DAYS);
  });

  it("clamps above the maximum", () => {
    expect(clampSnoozeDays(60)).toBe(SNOOZE_MAX_DAYS);
  });
});

describe("computeSnoozedUntil", () => {
  it("computes the release date N days from now", () => {
    const now = new Date("2026-08-01T10:00:00Z");
    const until = computeSnoozedUntil(now, 4);
    expect(until.getTime()).toBe(now.getTime() + 4 * DAY_MS);
  });

  it("defaults to the default duration", () => {
    const now = new Date("2026-08-01T10:00:00Z");
    const until = computeSnoozedUntil(now, undefined);
    expect(until.getTime()).toBe(now.getTime() + SNOOZE_DEFAULT_DAYS * DAY_MS);
  });
});

describe("stale 7-day auto-deassignment helpers", () => {
  it("computes cutoff 7 days before now", () => {
    const now = new Date("2026-08-10T10:00:00Z");
    const cutoff = computeStaleAssignmentCutoff(now);
    expect(STALE_ASSIGNMENT_DAYS).toBe(7);
    expect(cutoff.getTime()).toBe(now.getTime() - 7 * DAY_MS);
  });

  it("calls updateMany with non-terminal, incomplete, 7-day cutoff filter and clears assignment fields", async () => {
    const now = new Date("2026-08-10T10:00:00Z");
    let capturedFilter: any;
    let capturedUpdate: any;
    const mockModel = {
      updateMany: async (filter: any, update: any) => {
        capturedFilter = filter;
        capturedUpdate = update;
        return { modifiedCount: 3 };
      },
    };

    const count = await releaseStaleAssignments(mockModel, now);
    expect(count).toBe(3);
    expect(capturedFilter).toEqual(buildStaleAssignmentFilter(now));
    expect(capturedUpdate.$set.assignedVolunteer).toBe("");
    expect(capturedUpdate.$unset).toMatchObject({
      assignedAt: "",
      snoozedUntil: "",
      volunteerFollowUpCompletedAt: "",
    });
  });
});
