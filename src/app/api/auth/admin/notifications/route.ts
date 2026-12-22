import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { requireAdminSession } from "@/lib/auth";
import { isValidExpoPushToken, notifyUsersByIds } from "@/lib/pushNotifications";
import { User } from "@/models/User";

export const dynamic = "force-dynamic";

type BroadcastAudience = "all" | "yuva" | "volunteers" | "yogis";

function buildAudienceFilter(audience: BroadcastAudience, city: string): Record<string, unknown> {
  const query: Record<string, unknown> = {};

  if (audience === "yuva") {
    query.isYuvaShakti = true;
  } else if (audience === "volunteers") {
    query.role = { $in: ["Volunteer", "Admin", "volunteer", "admin"] };
  } else if (audience === "yogis") {
    query.role = { $in: ["Yogi", "Volunteer", "Admin", "yogi", "volunteer", "admin"] };
  }

  if (city) {
    const escaped = city.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    query.city = { $regex: new RegExp(escaped, "i") };
  }

  return query;
}

export async function GET(request: NextRequest) {
  await connect();

  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
  }

  const sp = request.nextUrl.searchParams;
  const rawAudience = String(sp.get("audience") || "all").trim() as BroadcastAudience;
  const audience: BroadcastAudience = ["all", "yuva", "volunteers", "yogis"].includes(rawAudience)
    ? rawAudience
    : "all";
  const city = String(sp.get("city") || "").trim();

  const users = (await User.find(buildAudienceFilter(audience, city), {
    _id: 1,
    expoPushTokens: 1,
  }).lean()) as Array<{ _id: unknown; expoPushTokens?: string[] }>;

  let pushDevices = 0;
  for (const u of users) {
    pushDevices += (u.expoPushTokens || []).filter(isValidExpoPushToken).length;
  }

  return NextResponse.json(
    { status: 200, totalUsers: users.length, pushDevices },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  await connect();

  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ message: "Unauthorized" }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const title = String(body?.title || "").trim();
  const message = String(body?.body || "").trim();
  const rawAudience = String(body?.audience || "all").trim() as BroadcastAudience;
  const audience: BroadcastAudience = ["all", "yuva", "volunteers", "yogis"].includes(rawAudience)
    ? rawAudience
    : "all";
  const city = String(body?.city || "").trim();

  if (!title || !message) {
    return NextResponse.json(
      { message: "Title and message are required." },
      { status: 400 }
    );
  }

  const users = (await User.find(buildAudienceFilter(audience, city), { _id: 1 }).lean()) as Array<{
    _id: unknown;
  }>;
  const userIds = users.map((u) => String(u._id));

  const result = await notifyUsersByIds(userIds, {
    type: "announcement",
    title: title.slice(0, 140),
    body: message.slice(0, 400),
    data: { screen: "notifications" },
  });

  return NextResponse.json(
    {
      status: 200,
      message: `Sent to ${result.notifiedUsers} user(s) (${result.delivered} push notification(s) delivered).`,
      ...result,
    },
    { status: 200 }
  );
}
