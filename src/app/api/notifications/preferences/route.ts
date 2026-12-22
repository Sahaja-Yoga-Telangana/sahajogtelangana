import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import {
  normalizeNotificationPreferences,
  resolveAuthenticatedUser,
} from "@/lib/pushNotifications";
import { User } from "@/models/User";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  await connect();

  const user = await resolveAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }

  return NextResponse.json(
    {
      status: 200,
      preferences: normalizeNotificationPreferences(user.notificationPreferences),
    },
    { status: 200 }
  );
}

export async function PUT(request: NextRequest) {
  await connect();

  const user = await resolveAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const current = normalizeNotificationPreferences(user.notificationPreferences);
  const next = normalizeNotificationPreferences({
    ...current,
    ...(body && typeof body === "object" ? body : {}),
  });

  await User.updateOne(
    { _id: user._id },
    { $set: { notificationPreferences: next } }
  );

  return NextResponse.json(
    {
      status: 200,
      message: "Notification preferences updated.",
      preferences: next,
    },
    { status: 200 }
  );
}

export async function PATCH(request: NextRequest) {
  return PUT(request);
}
