import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connect } from "@/database/mongo.config";
import { exactEmailMatch, getSessionFromRequest, normalizeEmail } from "@/lib/auth";
import { AppNotification } from "@/models/AppNotification";
import { User } from "@/models/User";

export const dynamic = "force-dynamic";

async function resolveUserId(request: NextRequest): Promise<string | null> {
  const session = await getSessionFromRequest(request);
  if (!session?.email) return null;
  if (session.id && mongoose.Types.ObjectId.isValid(session.id)) {
    return String(session.id);
  }
  const dbUser = (await User.findOne(
    { email: exactEmailMatch(normalizeEmail(session.email)) },
    { _id: 1 }
  ).lean()) as { _id?: unknown } | null;
  return dbUser?._id ? String(dbUser._id) : null;
}

export async function GET(request: NextRequest) {
  await connect();

  const userId = await resolveUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }

  const docs = (await AppNotification.find({ userId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean()) as any[];

  const notifications = docs.map((d) => ({
    id: `srv_${String(d._id)}`,
    serverId: String(d._id),
    type: d.type || "system",
    title: d.title || "",
    body: d.body || "",
    timestamp: d.createdAt ? new Date(d.createdAt).toISOString() : new Date().toISOString(),
    read: Boolean(d.read),
    data: d.data || {},
  }));

  const unreadCount = notifications.filter((n) => !n.read).length;

  return NextResponse.json(
    { status: 200, notifications, unreadCount },
    { status: 200 }
  );
}

export async function PATCH(request: NextRequest) {
  await connect();

  const userId = await resolveUserId(request);
  if (!userId) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  if (body?.markAllRead) {
    await AppNotification.updateMany({ userId, read: false }, { $set: { read: true } });
    return NextResponse.json({ status: 200, message: "Marked all as read." }, { status: 200 });
  }

  const rawId = String(body?.id || "").replace(/^srv_/, "").trim();
  if (!mongoose.Types.ObjectId.isValid(rawId)) {
    return NextResponse.json({ message: "Valid notification ID is required." }, { status: 400 });
  }

  await AppNotification.updateOne({ _id: rawId, userId }, { $set: { read: true } });
  return NextResponse.json({ status: 200, message: "Marked as read." }, { status: 200 });
}
