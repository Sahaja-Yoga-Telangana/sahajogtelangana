import { NextRequest } from "next/server";
import { connect } from "@/database/mongo.config";
import { exactEmailMatch, getSessionFromRequest, normalizeEmail } from "@/lib/auth";
import { User } from "@/models/User";
import { YuvaApplication } from "@/models/YuvaApplication";
import { YuvaInvite } from "@/models/YuvaInvite";
import { computeAgeFromDob, formatDateOfBirthIso, hasYuvaAccess, isYuvaAge } from "@/lib/yuva";

export type YuvaActor = {
  id: string;
  email: string;
  name: string;
  role: string;
  city: string;
  phone: string;
  centerInterest: string;
  dateOfBirth: string;
  age: number | null;
  isYuvaByAge: boolean;
  isYuvaShakti: boolean;
  allowed: boolean;
};

export async function getYuvaActor(request: NextRequest): Promise<YuvaActor | null> {
  await connect();

  const session = await getSessionFromRequest(request);
  if (!session?.email) return null;

  const normalizedEmail = normalizeEmail(session.email);
  const dbUser = (await User.findOne(
    { email: exactEmailMatch(normalizedEmail) },
    { _id: 1, name: 1, email: 1, role: 1, isYuvaShakti: 1, phone: 1, city: 1, centerInterest: 1, dateOfBirth: 1 }
  ).lean()) as any;

  if (!dbUser) return null;

  const isYuvaShakti = Boolean(dbUser.isYuvaShakti);
  const role = String(dbUser.role || "User");
  const dateOfBirth = formatDateOfBirthIso(dbUser.dateOfBirth);
  const age = computeAgeFromDob(dbUser.dateOfBirth);
  const isYuvaByAge = isYuvaAge(dbUser.dateOfBirth);

  return {
    id: String(dbUser._id),
    email: dbUser.email || normalizedEmail,
    name: dbUser.name || session.name || "",
    role,
    city: dbUser.city || "",
    phone: dbUser.phone || "",
    centerInterest: dbUser.centerInterest || "",
    dateOfBirth,
    age,
    isYuvaByAge,
    isYuvaShakti,
    allowed: hasYuvaAccess({ role, isYuvaShakti, dateOfBirth: dbUser.dateOfBirth }),
  };
}

/**
 * Determine whether a user's stored `isYuvaShakti` flag should remain active based on explicit
 * approval (an approved Yuva application or a redeemed peer vouch invite).
 * Age 12-28 establishes eligibility to apply, rather than auto-granting Yuva Shakti access.
 */
export async function resolveYuvaStatusForDob(
  userId: string,
  normalizedEmail: string,
  _parsedDob: Date | null
): Promise<boolean> {
  const [approvedApp, usedInvite] = await Promise.all([
    YuvaApplication.findOne({ userId, status: "Approved" }, { _id: 1 }).lean(),
    YuvaInvite.findOne({ usedByEmail: normalizedEmail, status: "used" }, { _id: 1 }).lean(),
  ]);

  return Boolean(approvedApp || usedInvite);
}
