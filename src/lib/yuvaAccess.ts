import { NextRequest } from "next/server";
import { connect } from "@/database/mongo.config";
import { exactEmailMatch, getSessionFromRequest, normalizeEmail } from "@/lib/auth";
import { User } from "@/models/User";
import { hasYuvaAccess } from "@/lib/yuva";

export type YuvaActor = {
  id: string;
  email: string;
  name: string;
  role: string;
  city: string;
  phone: string;
  centerInterest: string;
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
    { _id: 1, name: 1, email: 1, role: 1, isYuvaShakti: 1, phone: 1, city: 1, centerInterest: 1 }
  ).lean()) as any;

  if (!dbUser) return null;

  const isYuvaShakti = Boolean(dbUser.isYuvaShakti);
  const role = String(dbUser.role || "User");

  return {
    id: String(dbUser._id),
    email: dbUser.email || normalizedEmail,
    name: dbUser.name || session.name || "",
    role,
    city: dbUser.city || "",
    phone: dbUser.phone || "",
    centerInterest: dbUser.centerInterest || "",
    isYuvaShakti,
    allowed: hasYuvaAccess({ role, isYuvaShakti }),
  };
}
