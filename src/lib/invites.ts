import crypto from "crypto";

export const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;
export const MAX_ACTIVE_INVITES = 5;
export const MAX_DAILY_INVITES = 2;

const IST_OFFSET_MS = 330 * 60 * 1000;

/** Start (inclusive) and end (exclusive) UTC instants for the current IST calendar day. */
export function istDayUtcRange(now: Date = new Date()): { dayKey: string; start: Date; end: Date } {
  const istShifted = new Date(now.getTime() + IST_OFFSET_MS);
  const year = istShifted.getUTCFullYear();
  const month = istShifted.getUTCMonth();
  const day = istShifted.getUTCDate();
  const startUtcMs = Date.UTC(year, month, day) - IST_OFFSET_MS;
  const endUtcMs = startUtcMs + 24 * 60 * 60 * 1000;
  const dayKey = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
  return { dayKey, start: new Date(startUtcMs), end: new Date(endUtcMs) };
}

export function generateInviteToken(): string {
  return crypto.randomBytes(24).toString("hex");
}

export function hashInviteToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function isInviteExpired(invite: { expiresAt?: Date | null }): boolean {
  // Legacy invites created before the expiry system have no expiresAt and never
  // auto-delete; treat them as expired so they don't linger as "active" forever.
  if (!invite?.expiresAt) return true;
  return invite.expiresAt.getTime() < Date.now();
}
