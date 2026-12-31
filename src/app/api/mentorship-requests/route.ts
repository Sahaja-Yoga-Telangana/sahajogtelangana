import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { getYuvaActor } from "@/lib/yuvaAccess";
import { enforceJourneyRateLimit } from "@/lib/journeySecurity";
import { MentorshipRequest } from "@/models/MentorshipRequest";
import { User } from "@/models/User";
import { YuvaProfile } from "@/models/YuvaProfile";
import { YUVA_LIMITS, normalizeUsername, sanitizeAvatarUrl } from "@/lib/yuva";
import { notifyUser } from "@/lib/pushNotifications";

export const dynamic = "force-dynamic";

type CounterpartSummary = {
  fullName: string;
  username: string;
  avatarUrl: string;
  city: string;
  state: string;
  ageGroup: string;
  center: string;
  studyingOrProfession: string;
  educationOrInstitution: string;
  skills: string[];
  hobbies: string[];
  languages: string[];
  bio: string;
};

type SharedContact = {
  email: string;
  whatsappNumber: string;
  phone: string;
};

function buildCounterpartSummary(
  profile: any | undefined,
  user: any | undefined,
  fallbackUsername = ""
): CounterpartSummary {
  const userLanguages = typeof user?.language === "string"
    ? user.language.split(/[,/|]+/).map((s: string) => s.trim()).filter(Boolean)
    : [];
  const profileLanguages = Array.isArray(profile?.languages) ? profile.languages : [];

  return {
    fullName: profile?.fullName || user?.name || fallbackUsername || "Yuva Shakti",
    username: profile?.username || fallbackUsername || "",
    avatarUrl: sanitizeAvatarUrl(profile?.avatarUrl || user?.avtar || ""),
    city: profile?.city || user?.city || "",
    state: profile?.state || "",
    ageGroup: profile?.ageGroup || "",
    center: profile?.center || user?.centerInterest || "",
    studyingOrProfession: profile?.studyingOrProfession || "",
    educationOrInstitution: profile?.educationOrInstitution || "",
    skills: Array.isArray(profile?.skills) ? profile.skills : [],
    hobbies: Array.isArray(profile?.hobbies) ? profile.hobbies : [],
    languages: profileLanguages.length > 0 ? profileLanguages : userLanguages,
    bio: profile?.bio || "",
  };
}

export async function GET(request: NextRequest) {
  await connect();

  const actor = await getYuvaActor(request);
  if (!actor) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }
  if (!actor.allowed) {
    return NextResponse.json(
      { message: "Yuva Shakti approval is required to access mentorship requests." },
      { status: 403 }
    );
  }

  const [incomingDocs, sentDocs] = await Promise.all([
    MentorshipRequest.find({ mentorId: actor.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
    MentorshipRequest.find({ requesterId: actor.id })
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
  ]);

  const incomingRequesterIds = incomingDocs.map((d: any) => String(d.requesterId));
  const sentMentorIds = sentDocs.map((d: any) => String(d.mentorId));
  const allUserIds = Array.from(new Set([...incomingRequesterIds, ...sentMentorIds]));

  // Reveal contact details mutually to BOTH mentor and mentee when a request is accepted (with shareContact !== false).
  const sharedContactUserIds = Array.from(
    new Set([
      ...incomingDocs
        .filter((d: any) => d.status === "accepted" && d.shareContact === true)
        .map((d: any) => String(d.requesterId)),
      ...sentDocs
        .filter((d: any) => d.status === "accepted" && d.shareContact === true)
        .map((d: any) => String(d.mentorId)),
    ])
  );

  const [profiles, users, sharedUsers] = await Promise.all([
    allUserIds.length
      ? YuvaProfile.find(
          { userId: { $in: allUserIds } },
          {
            userId: 1,
            fullName: 1,
            username: 1,
            avatarUrl: 1,
            city: 1,
            state: 1,
            center: 1,
            whatsappNumber: 1,
            studyingOrProfession: 1,
            educationOrInstitution: 1,
            skills: 1,
            hobbies: 1,
            languages: 1,
            bio: 1,
            ageGroup: 1,
            isPublic: 1,
          }
        ).lean()
      : [],
    allUserIds.length
      ? User.find(
          { _id: { $in: allUserIds } },
          { name: 1, city: 1, avtar: 1, centerInterest: 1, language: 1 }
        ).lean()
      : [],
    sharedContactUserIds.length
      ? User.find(
          { _id: { $in: sharedContactUserIds } },
          { email: 1, phone: 1 }
        ).lean()
      : [],
  ]);

  const profileMap = new Map<string, any>();
  for (const p of profiles as any[]) {
    profileMap.set(String(p.userId), p);
  }
  const userMap = new Map<string, any>();
  for (const u of users as any[]) {
    userMap.set(String(u._id), u);
  }
  const sharedContactMap = new Map<string, SharedContact>();
  for (const u of sharedUsers as any[]) {
    const uid = String(u._id);
    const prof = profileMap.get(uid);
    const whatsapp = String(prof?.whatsappNumber || "").trim();
    const phone = String(u.phone || "").trim();
    sharedContactMap.set(uid, {
      email: String(u.email || "").trim(),
      whatsappNumber: whatsapp || phone,
      phone,
    });
  }

  const incoming = incomingDocs.map((doc: any) => {
    const uid = String(doc.requesterId);
    const canReveal = doc.status === "accepted" && doc.shareContact === true;
    const contact = canReveal ? sharedContactMap.get(uid) || null : null;
    return {
      id: String(doc._id),
      role: "mentor" as const,
      status: doc.status,
      topic: doc.topic,
      message: doc.message || "",
      mentorNote: doc.mentorNote || "",
      shareContact: Boolean(doc.shareContact),
      sharedContact: contact,
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
      respondedAt: doc.respondedAt ? new Date(doc.respondedAt).toISOString() : undefined,
      counterpart: buildCounterpartSummary(profileMap.get(uid), userMap.get(uid)),
    };
  });

  const sent = sentDocs.map((doc: any) => {
    const uid = String(doc.mentorId);
    const canReveal = doc.status === "accepted" && doc.shareContact === true;
    const contact = canReveal ? sharedContactMap.get(uid) || null : null;
    return {
      id: String(doc._id),
      role: "mentee" as const,
      mentorUsername: doc.mentorUsername,
      status: doc.status,
      topic: doc.topic,
      message: doc.message || "",
      mentorNote: doc.mentorNote || "",
      shareContact: Boolean(doc.shareContact),
      sharedContact: contact,
      createdAt: doc.createdAt ? new Date(doc.createdAt).toISOString() : undefined,
      respondedAt: doc.respondedAt ? new Date(doc.respondedAt).toISOString() : undefined,
      counterpart: buildCounterpartSummary(
        profileMap.get(uid),
        userMap.get(uid),
        doc.mentorUsername
      ),
    };
  });

  const pendingIncomingCount = incoming.filter((r) => r.status === "pending").length;

  return NextResponse.json(
    {
      status: 200,
      incoming,
      sent,
      pendingIncomingCount,
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  await connect();

  const actor = await getYuvaActor(request);
  if (!actor) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }
  if (!actor.allowed) {
    return NextResponse.json(
      { message: "Yuva Shakti approval is required to send mentorship requests." },
      { status: 403 }
    );
  }

  const rateLimit = await enforceJourneyRateLimit({
    request,
    routeKey: "mentorship:request",
    windowMs: 60 * 60 * 1000,
    maxRequests: 10,
    extraFingerprintParts: [actor.id],
  });
  if (!rateLimit.allowed) {
    return NextResponse.json(
      { status: rateLimit.status, message: rateLimit.message },
      { status: rateLimit.status }
    );
  }

  const body = await request.json().catch(() => ({}));
  const mentorUsername = normalizeUsername(body.mentorUsername);
  const topic = String(body.topic || "").trim().slice(0, YUVA_LIMITS.mentorshipTopic);
  const message = String(body.message || "").trim().slice(0, YUVA_LIMITS.mentorshipMessage);

  if (!mentorUsername) {
    return NextResponse.json({ message: "Mentor username is required." }, { status: 400 });
  }
  if (topic.length < 2) {
    return NextResponse.json(
      { message: "Please enter what you would like guidance on (at least 2 characters)." },
      { status: 400 }
    );
  }

  const mentorProfile = (await YuvaProfile.findOne(
    {
      username: mentorUsername,
      isPublic: true,
      isModeratedHidden: { $ne: true },
      ageGroup: { $ne: "13-17" },
    },
    { userId: 1, username: 1, fullName: 1 }
  ).lean()) as any;

  if (!mentorProfile) {
    return NextResponse.json(
      { message: "Yuva Shakti mentor not found or unavailable." },
      { status: 404 }
    );
  }

  if (String(mentorProfile.userId) === String(actor.id)) {
    return NextResponse.json(
      { message: "You cannot send a guidance request to yourself." },
      { status: 400 }
    );
  }

  const existingPending = await MentorshipRequest.findOne(
    {
      requesterId: actor.id,
      mentorId: mentorProfile.userId,
      status: "pending",
    },
    { _id: 1 }
  ).lean();

  if (existingPending) {
    return NextResponse.json(
      { message: "You already have a pending request with this mentor." },
      { status: 409 }
    );
  }

  try {
    const created = await MentorshipRequest.create({
      requesterId: actor.id,
      mentorId: mentorProfile.userId,
      mentorUsername: mentorProfile.username,
      topic,
      message,
      status: "pending",
    });

    await notifyUser({
      userId: String(mentorProfile.userId),
      type: "mentorship_request",
      title: "New Yuva Connect Request",
      body: `${actor.name || "A Yuva Sadhak"} asked for guidance on ${topic}.`,
      data: {
        screen: "mentorship",
        subMode: "requests",
        requestId: String(created._id),
      },
    });

    return NextResponse.json(
      {
        status: 201,
        message: "Guidance request sent. Jai Shri Mataji.",
        request: {
          id: String(created._id),
          mentorUsername: created.mentorUsername,
          topic: created.topic,
          message: created.message,
          status: created.status,
          createdAt: created.createdAt.toISOString(),
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error?.code === 11000) {
      return NextResponse.json(
        { message: "You already have a pending request with this mentor." },
        { status: 409 }
      );
    }
    console.error("Failed to create MentorshipRequest:", error);
    return NextResponse.json(
      { message: "Couldn't send your request right now. Please try again." },
      { status: 500 }
    );
  }
}
