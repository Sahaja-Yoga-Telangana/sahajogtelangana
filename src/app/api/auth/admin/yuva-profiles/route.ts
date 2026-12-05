import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { requireAdminSession } from "@/lib/auth";
import { YuvaProfile } from "@/models/YuvaProfile";
import { YUVA_LIMITS, escapeRegex } from "@/lib/yuva";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  await connect();

  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const sp = request.nextUrl.searchParams;
  const q = String(sp.get("q") || "").trim().slice(0, YUVA_LIMITS.searchQuery);
  const city = String(sp.get("city") || "").trim().slice(0, 80);
  const ageGroup = String(sp.get("ageGroup") || "").trim();
  const visibility = String(sp.get("visibility") || "all").trim().toLowerCase();

  const query: Record<string, any> = {};

  if (city) {
    query.city = new RegExp(`^${escapeRegex(city)}$`, "i");
  }

  if (ageGroup) {
    query.ageGroup = ageGroup;
  }

  if (visibility === "public") {
    query.isPublic = true;
    query.isModeratedHidden = { $ne: true };
  } else if (visibility === "private") {
    query.isPublic = false;
    query.isModeratedHidden = { $ne: true };
  } else if (visibility === "hidden") {
    query.isModeratedHidden = true;
  }

  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    query.$or = [
      { fullName: pattern },
      { username: pattern },
      { city: pattern },
      { skills: pattern },
    ];
  }

  const [profiles, distinctCities] = await Promise.all([
    YuvaProfile.find(query)
      .select(
        "fullName username city state ageGroup studyingOrProfession skills languages bio isPublic isModeratedHidden moderationNote updatedAt"
      )
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean(),
    YuvaProfile.distinct("city", { city: { $nin: ["", null] } }),
  ]);

  const cities = (distinctCities as string[])
    .map((c) => String(c || "").trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  return NextResponse.json({ status: 200, data: profiles, cities }, { status: 200 });
}
