import {
  YUVA_LANGUAGE_OPTIONS,
  YUVA_LIMITS,
  YUVA_SKILLS_OPTIONS,
  YUVA_USERNAME_RE,
  ageGroupFromDob,
  computeAgeFromDob,
  escapeRegex,
  normalizeWhatsappNumber,
  resolveCityState,
  sanitizeAvatarUrl,
  sanitizeStringList,
} from "@/lib/yuva";
import { YuvaApplication } from "@/models/YuvaApplication";
import { YuvaProfile } from "@/models/YuvaProfile";

const SKILL_MATCHERS: Array<{ skill: (typeof YUVA_SKILLS_OPTIONS)[number]; pattern: RegExp }> = [
  { skill: "Harmonium", pattern: /\bharmonium\b/i },
  { skill: "Tabla", pattern: /\btabla\b/i },
  { skill: "Singing", pattern: /\b(sing|singing|bhajan|vocal|music)\b/i },
  { skill: "Tech / IT", pattern: /\b(tech|it|software|developer|engineer|coding|computer|btech|mca|bca|ai|data|web|app)\b/i },
  { skill: "Design", pattern: /\b(design|ui|ux|graphic|canva|art)\b/i },
  { skill: "Video", pattern: /\b(video|editing|reels|film|youtube)\b/i },
  { skill: "Teaching", pattern: /\b(teach|teaching|mentor|tutor|education|faculty|professor)\b/i },
  { skill: "Event Support", pattern: /\b(event|seminar|puja|logistics|stage|registration|host|coord|support|volunteer)\b/i },
  { skill: "Translation", pattern: /\b(translat|interpreter|dubbing)\b/i },
  { skill: "Photography", pattern: /\b(photo|photography|camera)\b/i },
  { skill: "Social media", pattern: /\b(social media|instagram|marketing|outreach|pr)\b/i },
  { skill: "Accounts", pattern: /\b(account|accounts|finance|ca\b|bcom|mba|audit|commerce)\b/i },
];

export function parseSeminarInterestsToSkills(interests?: string | null): string[] {
  const raw = String(interests || "").trim();
  if (!raw) return [];
  const matched: string[] = [];
  for (const { skill, pattern } of SKILL_MATCHERS) {
    if (pattern.test(raw) && !matched.includes(skill)) {
      matched.push(skill);
    }
    if (matched.length >= YUVA_LIMITS.skills) break;
  }
  return matched;
}

export function parseVolunteerInterests(interests?: string | null): {
  interests: string[];
  roles: string[];
} {
  const raw = String(interests || "").trim();
  const outInterests: string[] = [];
  const outRoles = new Set<string>(["Follow-up"]);

  if (/\b(event|seminar|puja|registration|logistics|support)\b/i.test(raw)) {
    outInterests.push("Events");
    outRoles.add("Events");
  }
  if (/\b(music|tabla|harmonium|sing|bhajan)\b/i.test(raw)) {
    outInterests.push("Music");
    outRoles.add("Music");
  }
  if (/\b(tech|it|software|web|app|design|video|photo|social)\b/i.test(raw)) {
    outInterests.push("Tech / IT");
    outRoles.add("Digital Support");
  }
  if (/\b(center|centre|meditation)\b/i.test(raw)) {
    outInterests.push("Center support");
    outRoles.add("Center support");
  }
  if (/\b(public|outreach|program|college|youth|yuva)\b/i.test(raw)) {
    outInterests.push("Public programs");
    outRoles.add("Public programs");
  }
  if (outInterests.length === 0) {
    outInterests.push("Follow-up", "Events");
  }

  return {
    interests: outInterests,
    roles: Array.from(outRoles),
  };
}

function parseUserLanguages(rawLanguage?: string | null): string[] {
  if (!rawLanguage) return [];
  const parts = String(rawLanguage)
    .split(/[,/|]+/)
    .map((s) => s.trim())
    .filter(Boolean);
  const canonicalMap = new Map(YUVA_LANGUAGE_OPTIONS.map((l) => [l.toLowerCase(), l]));
  const normalized = parts.map((p) => canonicalMap.get(p.toLowerCase()) || p);
  return sanitizeStringList(normalized, YUVA_LIMITS.languages);
}

export async function generateUniqueYuvaUsername(
  fullName?: string | null,
  userId?: string | null
): Promise<string> {
  const cleaned = String(fullName || "yuva")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ".")
    .replace(/\.{2,}/g, ".")
    .replace(/^\.+|\.+$/g, "");

  const suffix = String(userId || "").slice(-4).toLowerCase().replace(/[^a-z0-9]/g, "") || "sy";
  let base = cleaned.slice(0, 22).replace(/\.+$/g, "");
  if (base.length < 3) {
    base = `yuva.${suffix}`.slice(0, 22);
  }

  const candidates = [
    base,
    `${base.slice(0, 24)}.${suffix}`,
    `${base.slice(0, 22)}.${suffix}1`,
    `${base.slice(0, 22)}.${suffix}2`,
  ];

  for (const candidate of candidates) {
    if (!YUVA_USERNAME_RE.test(candidate)) continue;
    const taken = await YuvaProfile.exists({ username: candidate });
    if (!taken) return candidate;
  }

  for (let i = 3; i <= 30; i += 1) {
    const candidate = `${base.slice(0, 20)}.${suffix}${i}`;
    if (!YUVA_USERNAME_RE.test(candidate)) continue;
    const taken = await YuvaProfile.exists({ username: candidate });
    if (!taken) return candidate;
  }

  return `yuva.${Date.now().toString(36).slice(-8)}`;
}

async function readApplicationMetadata(userId: string): Promise<{
  interestsText: string;
  center: string;
  city: string;
  whatsapp: string;
}> {
  const app = (await YuvaApplication.findOne(
    { userId },
    { center: 1, city: 1, whatsappNumber: 1, answers: 1 }
  )
    .sort({ createdAt: -1 })
    .lean()) as any;

  if (!app) {
    return { interestsText: "", center: "", city: "", whatsapp: "" };
  }

  const answers: Array<{ questionId?: string; question?: string; answer?: string }> =
    Array.isArray(app.answers) ? app.answers : [];
  const interestAnswers = answers
    .filter((a) => {
      const qid = String(a?.questionId || "").toLowerCase();
      return (
        qid !== "seminar_submitted_at" &&
        qid !== "seminar_window" &&
        Boolean(String(a?.answer || "").trim())
      );
    })
    .map((a) => String(a.answer || "").trim());

  return {
    interestsText: interestAnswers.join(" · ").slice(0, YUVA_LIMITS.bio),
    center: String(app.center || "").trim(),
    city: String(app.city || "").trim(),
    whatsapp: String(app.whatsappNumber || "").trim(),
  };
}

function isDupKeyField(err: any, field: string): boolean {
  if (err?.code !== 11000) return false;
  if (err?.keyPattern?.[field]) return true;
  const errText = String(err?.message || "");
  if (field === "email") return /email_1|dup key:.*email/i.test(errText);
  return new RegExp(field, "i").test(errText);
}

export async function ensureYuvaProfileForUser(
  user: any,
  opts?: {
    interests?: string;
    center?: string;
    city?: string;
    phone?: string;
    forcePublic?: boolean;
  }
): Promise<any | null> {
  if (!user?._id) return null;

  const existing = (await YuvaProfile.findOne({ userId: user._id })) as any;
  if (existing?.isModeratedHidden) {
    return existing;
  }

  const age = computeAgeFromDob(user.dateOfBirth);
  const ageGroup = existing?.ageGroup || ageGroupFromDob(user.dateOfBirth) || "";
  const isMinor =
    ageGroup === "13-17" ||
    ageGroup === "12-17" ||
    (age !== null && age < 18);

  const shouldLookupApp =
    !existing ||
    (!existing.bio && !opts?.interests) ||
    (!existing.center && !opts?.center && !user.centerInterest);

  const appMeta = shouldLookupApp
    ? await readApplicationMetadata(String(user._id))
    : { interestsText: "", center: "", city: "", whatsapp: "" };

  const rawInterests = String(opts?.interests || appMeta.interestsText || "").trim();
  const parsedSkills = parseSeminarInterestsToSkills(rawInterests);
  const userLanguages = parseUserLanguages(user.language);

  const fullName = String(
    existing?.fullName || user.name || "Yuva Sadhak"
  )
    .trim()
    .slice(0, YUVA_LIMITS.fullName);
  const city = String(
    existing?.city || opts?.city || user.city || appMeta.city || ""
  )
    .trim()
    .slice(0, 80);
  const state = existing?.state || resolveCityState(city);
  const center = String(
    existing?.center || opts?.center || user.centerInterest || appMeta.center || ""
  )
    .trim()
    .slice(0, YUVA_LIMITS.center);
  const whatsappNumber = normalizeWhatsappNumber(
    existing?.whatsappNumber || opts?.phone || user.phone || appMeta.whatsapp || ""
  );
  const avatarUrl = sanitizeAvatarUrl(existing?.avatarUrl || user.avtar || "");

  if (existing) {
    let changed = false;
    if (!existing.fullName && fullName) {
      existing.fullName = fullName;
      changed = true;
    }
    if (!existing.city && city) {
      existing.city = city;
      changed = true;
    }
    if (!existing.state && state) {
      existing.state = state;
      changed = true;
    }
    if (!existing.center && center) {
      existing.center = center;
      changed = true;
    }
    if (!existing.ageGroup && ageGroup) {
      existing.ageGroup = ageGroup;
      changed = true;
    }
    if (!existing.whatsappNumber && whatsappNumber) {
      existing.whatsappNumber = whatsappNumber;
      changed = true;
    }
    if (!existing.avatarUrl && avatarUrl) {
      existing.avatarUrl = avatarUrl;
      changed = true;
    }
    if ((!Array.isArray(existing.languages) || existing.languages.length === 0) && userLanguages.length > 0) {
      existing.languages = userLanguages;
      changed = true;
    }
    if ((!Array.isArray(existing.skills) || existing.skills.length === 0) && parsedSkills.length > 0) {
      existing.skills = parsedSkills;
      changed = true;
    }
    if (!existing.bio && rawInterests) {
      existing.bio = rawInterests.slice(0, YUVA_LIMITS.bio);
      changed = true;
    }
    if (!existing.username) {
      existing.username = await generateUniqueYuvaUsername(fullName, String(user._id));
      changed = true;
    }
    if (!isMinor && !existing.isPublic && (opts?.forcePublic || !existing.studyingOrProfession)) {
      existing.isPublic = true;
      changed = true;
    }
    if (isMinor && opts?.forcePublic && !existing.isPublic) {
      console.info("[yuvaDirectorySync] Skipping forcePublic for minor profile:", String(user._id), ageGroup, age);
    }
    if (changed) {
      try {
        await existing.save();
      } catch (err: any) {
        if (isDupKeyField(err, "email")) {
          await YuvaProfile.collection.dropIndex("email_1").catch(() => null);
          await existing.save();
        } else if (isDupKeyField(err, "username")) {
          existing.username = `yuva.${String(user._id).slice(-6)}.${Date.now().toString(36).slice(-4)}`;
          await existing.save();
        } else {
          throw err;
        }
      }
    }
    return existing.toObject ? existing.toObject() : existing;
  }

  if (isMinor && opts?.forcePublic) {
    console.info("[yuvaDirectorySync] Creating private profile for minor user:", String(user._id), ageGroup, age);
  }

  const profilePayload = {
    userId: user._id,
    fullName,
    username: await generateUniqueYuvaUsername(fullName, String(user._id)),
    avatarUrl,
    city,
    state,
    ageGroup,
    center,
    whatsappNumber,
    skills: parsedSkills,
    languages: userLanguages,
    bio: rawInterests.slice(0, YUVA_LIMITS.bio),
    isPublic: !isMinor,
    isModeratedHidden: false,
  };

  let created: any;
  try {
    created = await YuvaProfile.create(profilePayload);
  } catch (err: any) {
    if (isDupKeyField(err, "email")) {
      await YuvaProfile.collection.dropIndex("email_1").catch(() => null);
      created = await YuvaProfile.create(profilePayload);
    } else if (isDupKeyField(err, "username")) {
      created = await YuvaProfile.create({
        ...profilePayload,
        username: `yuva.${String(user._id).slice(-6)}.${Date.now().toString(36).slice(-4)}`,
      });
    } else if (isDupKeyField(err, "userId")) {
      created = await YuvaProfile.findOne({ userId: user._id });
    } else {
      throw err;
    }
  }

  return created?.toObject ? created.toObject() : created;
}

/**
 * Ensures any approved Yuva Shakti user matching a directory search already has
 * a searchable YuvaProfile so admin-approved or seminar-onboarded Yuvas appear
 * immediately in Yuva Connect.
 */
export async function syncMatchingYuvaUsersToDirectory(
  UserModel: any,
  params: { q?: string; city?: string; language?: string; limit?: number }
): Promise<void> {
  const { q = "", city = "", language = "", limit = 25 } = params;
  const accessFilter: Record<string, any> = {
    $or: [{ isYuvaShakti: true }, { role: /^admin$/i }],
  };
  const clauses: Record<string, any>[] = [accessFilter];

  if (city) {
    clauses.push({ city: new RegExp(`^${escapeRegex(city)}$`, "i") });
  }
  if (language) {
    clauses.push({ language: new RegExp(escapeRegex(language), "i") });
  }
  if (q) {
    const pattern = new RegExp(escapeRegex(q), "i");
    clauses.push({
      $or: [
        { name: pattern },
        { city: pattern },
        { centerInterest: pattern },
        { language: pattern },
      ],
    });
  }

  const userFilter: Record<string, any> = clauses.length === 1 ? accessFilter : { $and: clauses };

  const candidateUsers = (await UserModel.find(userFilter, {
    _id: 1,
    name: 1,
    city: 1,
    centerInterest: 1,
    language: 1,
    avtar: 1,
    phone: 1,
    dateOfBirth: 1,
    isYuvaShakti: 1,
    role: 1,
  })
    .limit(limit)
    .lean()) as any[];

  if (candidateUsers.length === 0) return;

  const existingProfiles = (await YuvaProfile.find(
    { userId: { $in: candidateUsers.map((u) => u._id) } },
    { userId: 1, username: 1, isPublic: 1, isModeratedHidden: 1 }
  ).lean()) as any[];

  const byUserId = new Map(existingProfiles.map((p) => [String(p.userId), p]));

  for (const user of candidateUsers) {
    const existing = byUserId.get(String(user._id));
    if (existing?.isModeratedHidden) {
      console.info("[yuvaDirectorySync] Skipping moderated hidden user:", String(user._id));
      continue;
    }
    if (existing?.isPublic && existing?.username) continue;
    await ensureYuvaProfileForUser(user, { forcePublic: true }).catch((err) => {
      console.error("[yuvaDirectorySync] Failed to sync user:", String(user._id), err?.message || err);
      return null;
    });
  }
}
