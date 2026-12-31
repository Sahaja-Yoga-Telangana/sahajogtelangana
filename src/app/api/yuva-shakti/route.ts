import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { getYuvaActor } from "@/lib/yuvaAccess";
import { enforceJourneyRateLimit } from "@/lib/journeySecurity";
import { YuvaProfile } from "@/models/YuvaProfile";
import { User } from "@/models/User";
import { YUVA_LIMITS, YUVA_PUBLIC_SELECT, escapeRegex } from "@/lib/yuva";
import { syncMatchingYuvaUsersToDirectory } from "@/lib/yuvaDirectorySync";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  await connect();

  const actor = await getYuvaActor(request);
  if (!actor) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }
  if (!actor.allowed) {
    return NextResponse.json(
      { message: "Yuva Shakti approval is required to browse or connect with mentors." },
      { status: 403 }
    );
  }

  const rateLimit = await enforceJourneyRateLimit({
    request,
    routeKey: "yuva-directory",
    windowMs: 60 * 1000,
    maxRequests: 60,
    extraFingerprintParts: [actor.id],
  });
  if (!rateLimit.allowed) {
    return NextResponse.json({ message: rateLimit.message }, { status: 429 });
  }

  const sp = request.nextUrl.searchParams;
  const q = String(sp.get("q") || "").trim().slice(0, YUVA_LIMITS.searchQuery);
  const city = String(sp.get("city") || "").trim().slice(0, 80);
  const skill = String(sp.get("skill") || "").trim().slice(0, 60);
  const language = String(sp.get("language") || "").trim().slice(0, 60);
  const searchOnly = sp.get("searchOnly") === "1" || sp.get("searchOnly") === "true";
  const page = Math.max(1, Number.parseInt(sp.get("page") || "1", 10) || 1);
  const limit = Math.min(50, Math.max(1, Number.parseInt(sp.get("limit") || "18", 10) || 18));

  if (searchOnly && !q && !city && !skill && !language) {
    return NextResponse.json({
      status: 200,
      items: [],
      total: 0,
      page,
      limit,
      hasMore: false,
      searchRequired: true,
    });
  }

  await syncMatchingYuvaUsersToDirectory(User, { q, city, language });

  const basePublicFilter: Record<string, any> = {
    isPublic: true,
    isModeratedHidden: { $ne: true },
    username: { $exists: true, $nin: ["", null] },
  };

  const query: Record<string, any> = { ...basePublicFilter };

  if (city) {
    query.city = new RegExp(`^${escapeRegex(city)}$`, "i");
  }

  if (skill) {
    query.skills = skill;
  }

  if (language) {
    query.languages = language;
  }

  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    query.$or = [
      { fullName: pattern },
      { username: pattern },
      { city: pattern },
      { state: pattern },
      { center: pattern },
      { educationOrInstitution: pattern },
      { studyingOrProfession: pattern },
      { skills: pattern },
      { hobbies: pattern },
      { languages: pattern },
    ];
  }

  const [items, total, distinctCities] = await Promise.all([
    YuvaProfile.find(query)
      .select(YUVA_PUBLIC_SELECT)
      .sort({ updatedAt: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .lean(),
    YuvaProfile.countDocuments(query),
    YuvaProfile.distinct("city", { ...basePublicFilter, city: { $nin: ["", null] } }),
  ]);

  const cities = (distinctCities as string[])
    .map((c) => String(c || "").trim())
    .filter(Boolean)
    .sort((a, b) => a.localeCompare(b));

  return NextResponse.json(
    {
      status: 200,
      items,
      total,
      page,
      limit,
      totalPages: Math.max(1, Math.ceil(total / limit)),
      cities,
    },
    { status: 200 }
  );
}
