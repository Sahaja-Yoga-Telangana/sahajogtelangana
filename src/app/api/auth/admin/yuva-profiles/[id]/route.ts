import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { requireAdminSession } from "@/lib/auth";
import { YuvaProfile } from "@/models/YuvaProfile";

export const dynamic = "force-dynamic";

type RouteContext = { params: { id: string } };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  await connect();

  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const updates: Record<string, any> = {};

  if (typeof body.isPublic === "boolean") {
    updates.isPublic = body.isPublic;
  }

  if (typeof body.isModeratedHidden === "boolean") {
    updates.isModeratedHidden = body.isModeratedHidden;
    if (body.isModeratedHidden) {
      updates.isPublic = false;
    }
  }

  if (typeof body.moderationNote === "string") {
    updates.moderationNote = body.moderationNote.trim().slice(0, 200);
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json({ error: "No valid moderation fields provided." }, { status: 400 });
  }

  const updated = await YuvaProfile.findByIdAndUpdate(
    params.id,
    { $set: updates },
    { new: true }
  )
    .select("fullName username city ageGroup isPublic isModeratedHidden moderationNote updatedAt")
    .lean();

  if (!updated) {
    return NextResponse.json({ error: "Yuva profile not found" }, { status: 404 });
  }

  return NextResponse.json({ status: 200, data: updated }, { status: 200 });
}
