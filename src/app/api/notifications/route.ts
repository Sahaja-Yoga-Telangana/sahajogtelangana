import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connect } from "@/database/mongo.config";
import { resolveAuthenticatedUser } from "@/lib/pushNotifications";
import { AppNotification } from "@/models/AppNotification";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  await connect();

  const user = await resolveAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }

  const docs = (await AppNotification.find({ userId: user.id })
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

  const user = await resolveAuthenticatedUser(request);
  if (!user) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  if (body?.markAllRead) {
    await AppNotification.updateMany(
      { userId: user.id, read: false },
      { $set: { read: true } }
    );
    return NextResponse.json({ status: 200, message: "Marked all as read." }, { status: 200 });
  }

  const rawId = String(body?.id || "").replace(/^srv_/, "").trim();
  if (!mongoose.Types.ObjectId.isValid(rawId)) {
    return NextResponse.json({ message: "Valid notification ID is required." }, { status: 400 });
  }

  await AppNotification.updateOne(
    { _id: rawId, userId: user.id },
    { $set: { read: true } }
  );
  return NextResponse.json({ status: 200, message: "Marked as read." }, { status: 200 });
}
