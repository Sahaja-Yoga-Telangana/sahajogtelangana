export const VOLUNTEER_INTEREST_OPTIONS = [
  "Follow-up",
  "Events",
  "Center support",
  "Music",
  "Public programs",
  "Digital Support",
  "Tech / IT Support",
  "App & Resource Management",
  "Approvals & Coordinator Support",
];

export const VOLUNTEER_AVAILABILITY_OPTIONS = [
  "Weekends",
  "Evenings",
  "Mornings",
  "Flexible",
  "Seminar & Events",
];

export type VolunteerSkillFilter = {
  key: string;
  label: string;
  keywords: string[];
};

export const VOLUNTEER_SKILL_FILTERS: VolunteerSkillFilter[] = [
  {
    key: "tech",
    label: "Tech / IT & Digital",
    keywords: ["tech", "digital", "software", "app &", "app development", "developer", "engineer", "web", "audio", "video", "social media", "coding", "computer"],
  },
  {
    key: "approvals",
    label: "App & Approvals",
    keywords: ["approval", "app & resource", "coordinator", "admin", "managing"],
  },
  {
    key: "followup",
    label: "Follow-up",
    keywords: ["follow-up", "followup", "follow up", "seeker"],
  },
  {
    key: "events",
    label: "Events",
    keywords: ["event", "puja", "organizing", "seminar"],
  },
  {
    key: "center",
    label: "Center support",
    keywords: ["center"],
  },
  {
    key: "music",
    label: "Music",
    keywords: ["music", "bhajan", "tabla", "harmonium"],
  },
  {
    key: "programs",
    label: "Public programs",
    keywords: ["public program", "outreach", "youth", "teaching"],
  },
];

export function matchesVolunteerSkillFilter(
  record: {
    interests?: string[];
    roles?: string[];
    assignments?: string[];
    staffingFocus?: string;
    notes?: string;
    experience?: string;
  },
  filterKey: string,
): boolean {
  const filter = VOLUNTEER_SKILL_FILTERS.find((f) => f.key === filterKey || f.label === filterKey);
  if (!filter) return true;

  const rawHaystack = [
    ...(Array.isArray(record.interests) ? record.interests : []),
    ...(Array.isArray(record.roles) ? record.roles : []),
    ...(Array.isArray(record.assignments) ? record.assignments : []),
    record.staffingFocus || "",
    record.notes || "",
    record.experience || "",
  ].join(" ");
  const haystack = rawHaystack.toLowerCase();

  if (!haystack.trim()) return false;
  if (
    filter.key === "tech" &&
    (/\bIT\b/.test(rawHaystack) || /\bit\s+(?:support|team|skills?|admin|ops|infra|help)\b/.test(haystack) || haystack.includes("information technology"))
  ) {
    return true;
  }
  return filter.keywords.some((kw) => haystack.includes(kw));
}

export const VOLUNTEER_LANGUAGES = [
  "English",
  "Hindi",
  "Telugu",
  "Tamil",
  "Kannada",
  "Malayalam",
  "Marathi",
  "Odia",
  "Bengali",
  "Gujarati",
  "Punjabi",
  "Assamese",
  "Other",
];
