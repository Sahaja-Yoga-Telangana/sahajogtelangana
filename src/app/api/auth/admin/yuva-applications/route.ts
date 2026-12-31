import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { requireAdminSession } from "@/lib/auth";
import { User } from "@/models/User";
import { YuvaApplication } from "@/models/YuvaApplication";
import { notifyUser } from "@/lib/pushNotifications";
import { ensureYuvaProfileForUser } from "@/lib/yuvaDirectorySync";

export const dynamic = "force-dynamic";

export async function GET() {
  await connect();

  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const applications = await YuvaApplication.find({})
    .sort({ createdAt: -1 })
    .limit(100)
    .lean();

  return NextResponse.json({ status: 200, data: applications }, { status: 200 });
}

export async function PATCH(request: NextRequest) {
  await connect();

  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const applicationId = String(body.applicationId || "").trim();
  const action = String(body.action || "").trim().toLowerCase();
  const reviewNote = String(body.reviewNote || "").trim().slice(0, 300);

  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    return NextResponse.json({ error: "Valid applicationId is required." }, { status: 400 });
  }

  if (!["approve", "reject"].includes(action)) {
    return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
  }

  const app = await YuvaApplication.findById(applicationId);
  if (!app) {
    return NextResponse.json({ error: "Application not found." }, { status: 404 });
  }

  if (action === "approve") {
    // Only grants independent Yuva Shakti flag; does NOT change Volunteer/User/Yogi role.
    const approvedUser = (await User.findByIdAndUpdate(
      app.userId,
      { $set: { isYuvaShakti: true } },
      { new: true }
    ).lean()) as any;
    if (approvedUser) {
      await ensureYuvaProfileForUser(approvedUser, {
        center: app.center,
        city: app.city,
        phone: app.whatsappNumber,
        forcePublic: true,
      }).catch(() => {});
    }
    app.status = "Approved";
  } else {
    app.status = "Rejected";
  }

  app.reviewedBy = session.user?.email || "";
  app.reviewedAt = new Date();
  app.reviewNote = reviewNote;
  await app.save();

  await notifyUser({
    userId: String(app.userId),
    type: "account_update",
    title: action === "approve" ? "Yuva Shakti Approved!" : "Yuva Shakti Application Update",
    body:
      action === "approve"
        ? "Welcome to Yuva Connect! Your Yuva Shakti profile and mentorship access are now enabled."
        : reviewNote || "Please review your Yuva Shakti application details and try again.",
    data: { screen: "yuva-shakti" },
  });

  return NextResponse.json({ status: 200, data: app }, { status: 200 });
}
