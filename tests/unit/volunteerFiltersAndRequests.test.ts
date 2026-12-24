import { describe, it, expect } from "vitest";
import {
  VOLUNTEER_INTEREST_OPTIONS,
  VOLUNTEER_AVAILABILITY_OPTIONS,
  VOLUNTEER_SKILL_FILTERS,
  matchesVolunteerSkillFilter,
} from "@/constants/volunteer";

describe("volunteer options and admin skill filters", () => {
  it("exposes enhanced interest and availability options", () => {
    expect(VOLUNTEER_INTEREST_OPTIONS).toEqual(
      expect.arrayContaining([
        "Follow-up",
        "Events",
        "Center support",
        "Music",
        "Public programs",
        "Digital Support",
        "Tech / IT Support",
        "App & Resource Management",
        "Approvals & Coordinator Support",
      ])
    );
    expect(VOLUNTEER_AVAILABILITY_OPTIONS).toContain("Seminar & Events");
  });

  it("matches volunteers accurately across interests, roles, staffingFocus, and notes", () => {
    expect(VOLUNTEER_SKILL_FILTERS.length).toBeGreaterThanOrEqual(6);

    expect(
      matchesVolunteerSkillFilter(
        { interests: ["Tech / IT Support", "Digital Support"] },
        "tech"
      )
    ).toBe(true);

    expect(
      matchesVolunteerSkillFilter(
        { notes: "Full-time IT engineer ready to maintain the app" },
        "tech"
      )
    ).toBe(true);

    // Must not false-match substrings like "hospitality" for "it"
    expect(
      matchesVolunteerSkillFilter(
        { interests: ["Center support"], notes: "Handles hospitality and seating" },
        "tech"
      )
    ).toBe(false);

    expect(
      matchesVolunteerSkillFilter(
        { interests: ["Approvals & Coordinator Support"] },
        "approvals"
      )
    ).toBe(true);

    expect(
      matchesVolunteerSkillFilter(
        { roles: ["Bhajan & Music"] },
        "music"
      )
    ).toBe(true);
  });
});
