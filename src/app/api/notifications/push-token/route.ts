import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import {
  isValidExpoPushToken,
  resolveAuthenticatedUser,
} from "@/lib/pushNotifications";
import { User } from "@/models/User";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  await connect();

  const user = await resolveAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const token = String(body?.token || "").trim();
  if (!isValidExpoPushToken(token)) {
    return NextResponse.json({ message: "Invalid Expo push token." }, { status: 400 });
  }

  await User.updateOne(
    { _id: user._id },
    { $addToSet: { expoPushTokens: token } }
  );

  return NextResponse.json({ status: 200, message: "Push token registered." }, { status: 200 });
}

export async function DELETE(request: NextRequest) {
  await connect();

  const user = await resolveAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const token = String(
    body?.token || request.nextUrl.searchParams.get("token") || ""
  ).trim();

  if (token) {
    await User.updateOne(
      { _id: user._id },
      { $pull: { expoPushTokens: token } }
    );
  }

  return NextResponse.json({ status: 200, message: "Push token removed." }, { status: 200 });
}
