import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { getSessionFromRequest } from "@/lib/auth";
import { YuvaProfile } from "@/models/YuvaProfile";
import { YUVA_USERNAME_RE, normalizeUsername } from "@/lib/yuva";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  await connect();

  const session = await getSessionFromRequest(request);
  if (!session?.id) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }

  const u = normalizeUsername(request.nextUrl.searchParams.get("u"));
  if (!YUVA_USERNAME_RE.test(u)) {
    return NextResponse.json({ available: false, valid: false }, { status: 200 });
  }

  const taken = await YuvaProfile.findOne(
    { username: u, userId: { $ne: session.id } },
    { _id: 1 }
  ).lean();

  return NextResponse.json({ available: !taken, valid: true }, { status: 200 });
}
