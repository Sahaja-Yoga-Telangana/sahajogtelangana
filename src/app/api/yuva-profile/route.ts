import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { getYuvaActor } from "@/lib/yuvaAccess";
import { User } from "@/models/User";
import { YuvaProfile } from "@/models/YuvaProfile";
import { recordServerError } from "@/lib/monitoring";
import {
  YUVA_AGE_GROUPS,
  YUVA_LIMITS,
  YUVA_USERNAME_RE,
  ageGroupFromDob,
  normalizeUsername,
  normalizeWhatsappNumber,
  resolveCityState,
  sanitizeAvatarUrl,
  sanitizeStringList,
} from "@/lib/yuva";

export const dynamic = "force-dynamic";

function serializeOwnerProfile(doc: any, fallbackUser?: any) {
  const skills = Array.isArray(doc?.skills) ? doc.skills : [];

  return {
    fullName: doc?.fullName || fallbackUser?.name || "",
    username: doc?.username || "",
    avatarUrl: sanitizeAvatarUrl(doc?.avatarUrl || fallbackUser?.avtar || ""),
    city: doc?.city || fallbackUser?.city || "",
    state: doc?.state || resolveCityState(doc?.city || fallbackUser?.city || ""),
    ageGroup: doc?.ageGroup || ageGroupFromDob(fallbackUser?.dateOfBirth) || "",
    studyingOrProfession: doc?.studyingOrProfession || "",
    educationOrInstitution: doc?.educationOrInstitution || "",
    center: doc?.center || fallbackUser?.centerInterest || "",
    whatsappNumber: doc?.whatsappNumber || fallbackUser?.phone || "",
    skills,
    hobbies: Array.isArray(doc?.hobbies) ? doc.hobbies : [],
    languages: Array.isArray(doc?.languages) ? doc.languages : [],
    bio: doc?.bio || "",
    isPublic: Boolean(doc?.isPublic),
    isModeratedHidden: Boolean(doc?.isModeratedHidden),
    updatedAt: doc?.updatedAt ? new Date(doc.updatedAt).toISOString() : undefined,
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
      { message: "Yuva Shakti approval is required to manage a Yuva Shakti profile." },
      { status: 403 }
    );
  }

  const [profile, user] = await Promise.all([
    YuvaProfile.findOne({ userId: actor.id }).lean(),
    User.findById(actor.id, { name: 1, city: 1, avtar: 1, centerInterest: 1, phone: 1, dateOfBirth: 1 }).lean(),
  ]);

  return NextResponse.json(
    {
      status: 200,
      hasProfile: Boolean(profile),
      profile: serializeOwnerProfile(profile, user),
    },
    { status: 200 }
  );
}

export async function PUT(request: NextRequest) {
  await connect();

  const actor = await getYuvaActor(request);
  if (!actor) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }
  if (!actor.allowed) {
    return NextResponse.json(
      { message: "Yuva Shakti approval is required to manage a Yuva Shakti profile." },
      { status: 403 }
    );
  }

  const body = await request.json().catch(() => ({}));

  const fullName = String(body.fullName || "").trim().slice(0, YUVA_LIMITS.fullName);
  if (!fullName) {
    return NextResponse.json({ message: "Please add your name." }, { status: 400 });
  }

  const requestedPublic = Boolean(body.isPublic);
  const username = normalizeUsername(body.username);

  if (requestedPublic && !username) {
    return NextResponse.json(
      { message: "Choose a username to appear in Find Yuva Shakti" },
      { status: 400 }
    );
  }

  if (username && !YUVA_USERNAME_RE.test(username)) {
    return NextResponse.json(
      { message: "Username must be 3-30 lowercase letters, numbers, dot or underscore." },
      { status: 400 }
    );
  }

  if (username) {
    const existingUsername = await YuvaProfile.findOne(
      { username, userId: { $ne: actor.id } },
      { _id: 1 }
    ).lean();
    if (existingUsername) {
      return NextResponse.json(
        { message: "This username is taken. Try another." },
        { status: 409 }
      );
    }
  }

  const existingOwnProfile = (await YuvaProfile.findOne(
    { userId: actor.id },
    { isModeratedHidden: 1 }
  ).lean()) as any;

  const ageGroupRaw = String(body.ageGroup || "").trim();
  const ageGroup = (YUVA_AGE_GROUPS as readonly string[]).includes(ageGroupRaw)
    ? ageGroupRaw
    : ageGroupFromDob(actor.dateOfBirth);

  const city = String(body.city || "").trim().slice(0, 80);
  const state = resolveCityState(city, body.state);
  const studyingOrProfession = String(body.studyingOrProfession || "")
    .trim()
    .slice(0, YUVA_LIMITS.studyingOrProfession);
  const educationOrInstitution = String(body.educationOrInstitution || "")
    .trim()
    .slice(0, YUVA_LIMITS.educationOrInstitution);
  const center = String(body.center || "").trim().slice(0, YUVA_LIMITS.center);
  const whatsappNumber = normalizeWhatsappNumber(body.whatsappNumber);
  const bio = String(body.bio || "").trim().slice(0, YUVA_LIMITS.bio);
  const avatarUrl = sanitizeAvatarUrl(body.avatarUrl);

  const skills = sanitizeStringList(body.skills, YUVA_LIMITS.skills);
  const hobbies = sanitizeStringList(body.hobbies, YUVA_LIMITS.hobbies);
  const languages = sanitizeStringList(body.languages, YUVA_LIMITS.languages);

  // Minors (under 18 / 12-17 / 13-17) and admin-hidden profiles cannot be self-published
  const isMinor =
    ageGroup === "13-17" ||
    ageGroup === "12-17" ||
    (actor.age !== null && actor.age < 18);
  const isModeratedHidden = Boolean(existingOwnProfile?.isModeratedHidden);
  const isPublic = requestedPublic && !isMinor && !isModeratedHidden;

  const updateFields: Record<string, any> = {
    userId: actor.id,
    fullName,
    avatarUrl,
    city,
    state,
    ageGroup,
    studyingOrProfession,
    educationOrInstitution,
    center,
    whatsappNumber,
    skills,
    hobbies,
    languages,
    bio,
    isPublic,
  };

  const updateQuery: Record<string, any> = {
    $set: updateFields,
  };

  if (username) {
    updateFields.username = username;
  } else {
    updateQuery.$unset = { username: "" };
  }

  try {
    const saved = await YuvaProfile.findOneAndUpdate(
      { userId: actor.id },
      updateQuery,
      { upsert: true, new: true, runValidators: true }
    ).lean();

    let message = "Profile saved. Jai Shri Mataji.";
    if (requestedPublic && isMinor) {
      message = "Profile saved. Profiles for ages 13-17 remain private for safety.";
    } else if (requestedPublic && isModeratedHidden) {
      message = "Profile saved, but visibility is paused by an admin.";
    }

    return NextResponse.json(
      {
        status: 200,
        message,
        profile: serializeOwnerProfile(saved),
      },
      { status: 200 }
    );
  } catch (error: any) {
    if (error?.name === "ValidationError" && error?.errors) {
      const firstErr = Object.values(error.errors)[0] as any;
      return NextResponse.json(
        { message: firstErr?.message || "Please check your profile details and try again." },
        { status: 400 }
      );
    }
    if (error?.code === 11000) {
      const errText = String(error?.message || "");
      const isEmailIndexDup = Boolean(
        error?.keyPattern?.email || /email_1|dup key:.*email/i.test(errText)
      );
      if (isEmailIndexDup) {
        try {
          // Drop legacy email_1 unique index left over from an older YuvaProfile schema.
          await YuvaProfile.collection.dropIndex("email_1").catch(() => null);
          const saved = await YuvaProfile.findOneAndUpdate(
            { userId: actor.id },
            updateQuery,
            { upsert: true, new: true, runValidators: true }
          ).lean();
          return NextResponse.json(
            {
              status: 200,
              message: "Profile saved. Jai Shri Mataji.",
              profile: serializeOwnerProfile(saved),
            },
            { status: 200 }
          );
        } catch (retryError) {
          console.error("Failed legacy email_1 recovery save for YuvaProfile:", retryError);
        }
      }
      const isUsernameDup = Boolean(
        error?.keyPattern?.username || /username/i.test(errText)
      );
      if (isUsernameDup && username) {
        return NextResponse.json(
          { message: "This username is taken. Try another." },
          { status: 409 }
        );
      }
      if (isUsernameDup && !username) {
        try {
          const existing = await YuvaProfile.findOne({ userId: actor.id });
          if (existing) {
            Object.assign(existing, updateFields);
            existing.set("username", undefined);
            const saved = await existing.save();
            return NextResponse.json(
              {
                status: 200,
                message: "Profile saved. Jai Shri Mataji.",
                profile: serializeOwnerProfile(saved.toObject(), existingOwnProfile),
              },
              { status: 200 }
            );
          }
        } catch (retryError) {
          console.error("Failed fallback save for YuvaProfile:", retryError);
        }
      }
    }
    console.error("Failed to save YuvaProfile:", error);
    recordServerError(error, {
      category: "db",
      route: "/api/yuva-profile",
      title: `Failed to save YuvaProfile: ${error?.codeName || error?.name || "Error"}`,
      userKey: actor.id,
    }).catch(() => {});
    return NextResponse.json(
      { message: "Couldn't save right now. Please try again." },
      { status: 500 }
    );
  }
}
