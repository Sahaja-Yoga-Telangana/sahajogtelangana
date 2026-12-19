import { describe, expect, it } from "vitest";
import {
  formatIstTimestamp,
  isWithinSeminarAutoWindow,
  normalizeSeminarPhone,
} from "@/lib/seminarOnboarding";

describe("seminarOnboarding", () => {
  it("enables auto-approval strictly from 1 Jan to 5 Jan 2027 IST", () => {
    // Before Jan 1 2027 IST (Dec 31 2026 23:59:59 IST)
    expect(isWithinSeminarAutoWindow(new Date("2026-12-31T23:59:59.000+05:30"))).toBe(false);
    // Start boundary: Jan 1 2027 00:00:00 IST
    expect(isWithinSeminarAutoWindow(new Date("2027-01-01T00:00:00.000+05:30"))).toBe(true);
    // Mid-window
    expect(isWithinSeminarAutoWindow(new Date("2027-01-03T12:30:00.000+05:30"))).toBe(true);
    // End boundary: Jan 5 2027 23:59:59 IST
    expect(isWithinSeminarAutoWindow(new Date("2027-01-05T23:59:59.000+05:30"))).toBe(true);
    // After Jan 5 2027 IST (Jan 6 2027 00:00:00 IST)
    expect(isWithinSeminarAutoWindow(new Date("2027-01-06T00:00:00.000+05:30"))).toBe(false);
  });

  it("normalizes Indian mobile numbers and generates lookup candidates", () => {
    const res = normalizeSeminarPhone("+91 98765-43210");
    expect(res.tenDigit).toBe("9876543210");
    expect(res.candidates).toContain("9876543210");
    expect(res.candidates).toContain("+919876543210");
    expect(res.candidates).toContain("919876543210");
  });

  it("formats IST timestamp cleanly", () => {
    const formatted = formatIstTimestamp(new Date("2027-01-02T04:30:00.000Z"));
    expect(formatted).toContain("IST");
    expect(formatted).toContain("2027");
  });
});
