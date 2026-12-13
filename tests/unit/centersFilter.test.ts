import { describe, expect, it } from "vitest";
import {
  centerMatchesDay,
  centerMatchesTime,
  extractCenterDays,
  getTimePeriod,
  parseCenterStartHour,
} from "@/lib/centers";

describe("centers schedule filtering helpers", () => {
  it("extracts single, compound, and daily weekdays cleanly", () => {
    expect(extractCenterDays("Sunday")).toEqual(["Sunday"]);
    expect(extractCenterDays("Thursday & Saturday")).toEqual(["Thursday", "Saturday"]);
    expect(extractCenterDays("Daily")).toHaveLength(7);
    expect(extractCenterDays("")).toEqual([]);
  });

  it("matches all, weekends, weekdays, and individual days including compound schedules", () => {
    expect(centerMatchesDay("Sunday", "all")).toBe(true);
    expect(centerMatchesDay("Sunday", "weekends")).toBe(true);
    expect(centerMatchesDay("Sunday", "weekdays")).toBe(false);

    expect(centerMatchesDay("Thursday & Saturday", "Thursday")).toBe(true);
    expect(centerMatchesDay("Thursday & Saturday", "Saturday")).toBe(true);
    expect(centerMatchesDay("Thursday & Saturday", "weekdays")).toBe(true);
    expect(centerMatchesDay("Thursday & Saturday", "weekends")).toBe(true);
    expect(centerMatchesDay("Wednesday", "weekends")).toBe(false);
    expect(centerMatchesDay("Wednesday", "Wednesday")).toBe(true);
  });

  it("parses start hours from 24-hour, 12-hour, and range strings", () => {
    expect(parseCenterStartHour("10:30")).toBe(10);
    expect(parseCenterStartHour("17:00")).toBe(17);
    expect(parseCenterStartHour("18:30 - 19:30")).toBe(18);
    expect(parseCenterStartHour("6:00 PM")).toBe(18);
    expect(parseCenterStartHour("11:00 am")).toBe(11);
    expect(parseCenterStartHour("invalid")).toBeNull();
  });

  it("classifies time periods and matches exact or period filters", () => {
    expect(getTimePeriod("10:30")).toBe("morning");
    expect(getTimePeriod("11:00")).toBe("morning");
    expect(getTimePeriod("14:00")).toBe("afternoon");
    expect(getTimePeriod("17:00")).toBe("evening");
    expect(getTimePeriod("19:00")).toBe("evening");

    expect(centerMatchesTime("10:30", "morning")).toBe(true);
    expect(centerMatchesTime("10:30", "evening")).toBe(false);
    expect(centerMatchesTime("18:00", "evening")).toBe(true);
    expect(centerMatchesTime("18:00", "6:00 PM")).toBe(true);
    expect(centerMatchesTime("18:30", "6:00 PM")).toBe(false);
    expect(centerMatchesTime("17:30", "all")).toBe(true);
  });
});
