import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { getYuvaActor } from "@/lib/yuvaAccess";
import { YuvaProfile } from "@/models/YuvaProfile";
import { YUVA_PUBLIC_SELECT, normalizeUsername } from "@/lib/yuva";

export const dynamic = "force-dynamic";

type RouteContext = { params: { username: string } };

export async function GET(request: NextRequest, { params }: RouteContext) {
  await connect();

  const actor = await getYuvaActor(request);
  if (!actor) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }
  if (!actor.allowed) {
    return NextResponse.json(
      { message: "Yuva Shakti approval is required to view mentor profiles." },
      { status: 403 }
    );
  }

  const username = normalizeUsername(params.username);
  if (!username) {
    return NextResponse.json({ message: "This profile isn't available" }, { status: 404 });
  }

  const profile = await YuvaProfile.findOne({
    username,
    isPublic: true,
    isModeratedHidden: { $ne: true },
  })
    .select(YUVA_PUBLIC_SELECT)
    .lean();

  if (!profile) {
    return NextResponse.json({ message: "This profile isn't available" }, { status: 404 });
  }

  return NextResponse.json({ status: 200, profile }, { status: 200 });
}
