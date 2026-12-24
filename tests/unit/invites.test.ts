import { describe, it, expect } from "vitest";
import {
  generateInviteToken,
  hashInviteToken,
  isInviteExpired,
  istDayUtcRange,
  INVITE_TTL_MS,
  MAX_DAILY_INVITES,
} from "@/lib/invites";

describe("invite token helpers", () => {
  it("caps daily invites at 2 per IST calendar day", () => {
    expect(MAX_DAILY_INVITES).toBe(2);
    const { dayKey, start, end } = istDayUtcRange(new Date("2026-12-24T15:50:00Z"));
    expect(dayKey).toBe("2026-12-24");
    expect(end.getTime() - start.getTime()).toBe(24 * 60 * 60 * 1000);
    // 18:29:59Z is 23:59:59 IST on Dec 24; 18:30:00Z rolls into Dec 25 IST
    expect(istDayUtcRange(new Date("2026-12-24T18:29:59Z")).dayKey).toBe("2026-12-24");
    expect(istDayUtcRange(new Date("2026-12-24T18:30:00Z")).dayKey).toBe("2026-12-25");
  });
  it("generates a 48-char hex token", () => {
    const token = generateInviteToken();
    expect(token).toMatch(/^[0-9a-f]{48}$/);
  });

  it("generates unique tokens", () => {
    const a = generateInviteToken();
    const b = generateInviteToken();
    expect(a).not.toBe(b);
  });

  it("hashes tokens deterministically and irreversibly", () => {
    const token = generateInviteToken();
    expect(hashInviteToken(token)).toBe(hashInviteToken(token));
    expect(hashInviteToken(token)).not.toBe(token);
    expect(hashInviteToken(token)).toMatch(/^[0-9a-f]{64}$/);
  });

  it("flags invites past their expiry", () => {
    expect(isInviteExpired({ expiresAt: new Date(Date.now() - 1000) })).toBe(true);
    expect(isInviteExpired({ expiresAt: new Date(Date.now() + INVITE_TTL_MS) })).toBe(false);
    // Legacy invites created before the expiry system have no expiresAt and must
    // be treated as expired so they never linger as "active".
    expect(isInviteExpired({ expiresAt: null })).toBe(true);
    expect(isInviteExpired({})).toBe(true);
  });
});
