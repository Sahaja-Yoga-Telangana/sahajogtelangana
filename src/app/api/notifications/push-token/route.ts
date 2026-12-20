import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { exactEmailMatch, getSessionFromRequest, normalizeEmail } from "@/lib/auth";
import { isValidExpoPushToken } from "@/lib/pushNotifications";
import { User } from "@/models/User";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  await connect();

  const session = await getSessionFromRequest(request);
  if (!session?.email) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const token = String(body?.token || "").trim();
  if (!isValidExpoPushToken(token)) {
    return NextResponse.json({ message: "Invalid Expo push token." }, { status: 400 });
  }

  await User.updateOne(
    { email: exactEmailMatch(normalizeEmail(session.email)) },
    { $addToSet: { expoPushTokens: token } }
  );

  return NextResponse.json({ status: 200, message: "Push token registered." }, { status: 200 });
}
