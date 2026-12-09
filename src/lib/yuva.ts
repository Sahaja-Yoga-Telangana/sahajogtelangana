import { INDIAN_CITIES } from "@/data/indian-districts";

export const YUVA_SKILLS_OPTIONS = [
  "Harmonium",
  "Tabla",
  "Singing",
  "Tech / IT",
  "Design",
  "Video",
  "Teaching",
  "Event Support",
  "Translation",
  "Photography",
  "Social media",
  "Accounts",
] as const;

export const YUVA_HOBBY_OPTIONS = [
  "Reading",
  "Music",
  "Cooking",
  "Gardening",
  "Travel",
  "Painting",
  "Writing",
  "Trekking",
  "Sports",
] as const;

export const YUVA_LANGUAGE_OPTIONS = [
  "Telugu",
  "Hindi",
  "English",
  "Odia",
  "Marathi",
  "Tamil",
  "Kannada",
  "Bengali",
  "Malayalam",
] as const;

export const YUVA_AGE_GROUPS = ["", "12-17", "13-17", "18-24", "25-28", "25-30", "31+"] as const;

export type YuvaAgeGroup = (typeof YUVA_AGE_GROUPS)[number];

export const YUVA_MIN_AGE = 12;
export const YUVA_MAX_AGE = 28;

export function parseDateOfBirth(value?: string | Date | null, now = new Date()): Date | null {
  if (!value) return null;
  let year: number;
  let month: number;
  let day: number;

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    year = value.getUTCFullYear();
    month = value.getUTCMonth() + 1;
    day = value.getUTCDate();
  } else {
    const raw = String(value).trim();
    if (!raw) return null;
    const isoMatch = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})(?:$|T)/);
    const dmyMatch = !isoMatch ? raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/) : null;
    if (isoMatch) {
      year = Number(isoMatch[1]);
      month = Number(isoMatch[2]);
      day = Number(isoMatch[3]);
    } else if (dmyMatch) {
      day = Number(dmyMatch[1]);
      month = Number(dmyMatch[2]);
      year = Number(dmyMatch[3]);
    } else {
      return null;
    }
  }

  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return null;
  const dt = new Date(Date.UTC(year, month - 1, day));
  if (dt.getUTCFullYear() !== year || dt.getUTCMonth() !== month - 1 || dt.getUTCDate() !== day) {
    return null;
  }
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate());
  if (dt.getTime() > todayUtc) return null;
  return dt;
}

export function formatDateOfBirthIso(value?: string | Date | null): string {
  const dt = parseDateOfBirth(value);
  if (!dt) return "";
  const y = dt.getUTCFullYear();
  const m = String(dt.getUTCMonth() + 1).padStart(2, "0");
  const d = String(dt.getUTCDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function computeAgeFromDob(value?: string | Date | null, now = new Date()): number | null {
  const dt = parseDateOfBirth(value, now);
  if (!dt) return null;
  let age = now.getUTCFullYear() - dt.getUTCFullYear();
  const monthDiff = now.getUTCMonth() - dt.getUTCMonth();
  if (monthDiff < 0 || (monthDiff === 0 && now.getUTCDate() < dt.getUTCDate())) {
    age -= 1;
  }
  return age >= 0 && age <= 130 ? age : null;
}

export function isYuvaAge(value?: string | Date | null, now = new Date()): boolean {
  const age = computeAgeFromDob(value, now);
  return age !== null && age >= YUVA_MIN_AGE && age <= YUVA_MAX_AGE;
}

export function ageGroupFromDob(value?: string | Date | null, now = new Date()): YuvaAgeGroup {
  const age = computeAgeFromDob(value, now);
  if (age === null) return "";
  if (age >= 12 && age <= 17) return "13-17";
  if (age >= 18 && age <= 24) return "18-24";
  if (age >= 25 && age <= 28) return "25-28";
  if (age <= 30) return "25-30";
  return "31+";
}

export const YUVA_USERNAME_RE = /^[a-z0-9._]{3,30}$/;

export const YUVA_LIMITS = {
  skills: 8,
  hobbies: 8,
  languages: 6,
  bio: 160,
  fullName: 80,
  studyingOrProfession: 100,
  educationOrInstitution: 120,
  center: 100,
  whatsappNumber: 20,
  searchQuery: 50,
  mentorshipTopic: 80,
  mentorshipMessage: 300,
  mentorshipNote: 300,
} as const;

/**
 * Strict Mongoose projection for public directory & detail responses.
 * Never includes email, phone, userId, moderationNote, or internal fields.
 */
export const YUVA_PUBLIC_SELECT =
  "fullName username avatarUrl city state ageGroup studyingOrProfession educationOrInstitution center skills hobbies languages bio updatedAt -_id";

export type PublicYuvaProfile = {
  fullName: string;
  username: string;
  avatarUrl: string;
  city: string;
  state: string;
  ageGroup: string;
  studyingOrProfession: string;
  educationOrInstitution: string;
  center: string;
  skills: string[];
  hobbies: string[];
  languages: string[];
  bio: string;
  updatedAt?: string;
};

export type OwnerYuvaProfile = PublicYuvaProfile & {
  whatsappNumber: string;
  isPublic: boolean;
  isModeratedHidden?: boolean;
};

export function hasYuvaAccess(
  user?: { role?: string | null; isYuvaShakti?: boolean | null; dateOfBirth?: string | Date | null } | null
): boolean {
  if (!user) return false;
  if (String(user.role || "").trim().toLowerCase() === "admin") return true;
  return Boolean(user.isYuvaShakti);
}

export function isEligibleForYuvaApplication(
  user?: { role?: string | null; isYuvaShakti?: boolean | null; dateOfBirth?: string | Date | null } | null,
  now = new Date()
): boolean {
  if (!user) return false;
  if (hasYuvaAccess(user)) return false;
  return isYuvaAge(user.dateOfBirth, now);
}

export function normalizeWhatsappNumber(value?: string | null): string {
  const trimmed = String(value || "").trim();
  if (!trimmed) return "";
  const cleaned = trimmed.replace(/[^\d+]/g, "");
  return cleaned.slice(0, YUVA_LIMITS.whatsappNumber);
}

export function normalizeUsername(value?: string | null): string {
  return String(value || "")
    .trim()
    .toLowerCase();
}

export function sanitizeStringList(value: unknown, max: number): string[] {
  if (!Array.isArray(value)) return [];
  const seen = new Set<string>();
  const out: string[] = [];
  for (const item of value) {
    const trimmed = String(item || "").trim();
    if (!trimmed) continue;
    const key = trimmed.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    out.push(trimmed);
    if (out.length >= max) break;
  }
  return out;
}

/**
 * Allow only same-origin relative avatar paths (or explicitly allow-listed storage hosts)
 * so arbitrary external URLs cannot track viewers or inject unmoderated remote assets.
 */
export function sanitizeAvatarUrl(value?: string | null): string {
  const raw = String(value || "").trim();
  if (!raw) return "";
  if (raw.startsWith("/") && !raw.startsWith("//")) return raw;

  const allowedHosts = String(process.env.NEXT_PUBLIC_AVATAR_ALLOWED_HOSTS || "")
    .split(",")
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean);

  if (allowedHosts.length === 0) {
    return "";
  }

  try {
    const parsed = new URL(raw);
    if (
      parsed.protocol === "https:" &&
      allowedHosts.includes(parsed.hostname.toLowerCase())
    ) {
      return parsed.toString();
    }
  } catch {
    return "";
  }
  return "";
}

export function resolveCityState(city?: string | null, fallbackState?: string | null): string {
  const cleanCity = String(city || "").trim();
  if (cleanCity) {
    const match = INDIAN_CITIES.find(
      (entry) => entry.name.toLowerCase() === cleanCity.toLowerCase()
    );
    if (match) return match.state;
  }
  return String(fallbackState || "").trim();
}

export function computeYuvaCompletion(profile?: Partial<OwnerYuvaProfile> | null): number {
  if (!profile) return 0;
  const skillsCount = profile.skills?.length || 0;
  const checks = [
    Boolean(profile.fullName?.trim()),
    Boolean(profile.username?.trim()),
    Boolean(profile.city?.trim()),
    Boolean(profile.ageGroup?.trim()),
    Boolean(profile.studyingOrProfession?.trim()),
    Boolean(profile.bio?.trim()),
    skillsCount > 0,
    (profile.languages?.length || 0) > 0,
  ];
  return Math.round((checks.filter(Boolean).length / checks.length) * 100);
}

export function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

export function getInitials(name?: string | null): string {
  const parts = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return "?";
  return parts
    .slice(0, 2)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}
