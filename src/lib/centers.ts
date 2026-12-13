import { connect } from "@/database/mongo.config";
import { Center } from "@/models/Center";

export type PublicCenter = {
  _id: string;
  address: string;
  day: string;
  time: string;
  zone: string;
  city?: string;
  link?: string;
  contactNumbers: string;
  weeklyUpdate?: string;
  announcement?: string;
  createdAt?: string;
};

function slugify(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/-{2,}/g, "-");
}

export function centerSlug(center: Pick<PublicCenter, "_id" | "zone" | "city">) {
  const location = [center.zone, center.city].filter(Boolean).join(" ");
  return `${slugify(location || "center")}--${center._id}`;
}

export function centerIdFromSlug(slug: string) {
  const parts = slug.split("--");
  return parts.at(-1) || slug;
}

export function formatSingleTime(value: string) {
  const match = value.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!match) {
    return value.trim();
  }

  const [, hourPart, minutePart = "00", meridiem] = match;
  let hour = Number(hourPart);

  if (Number.isNaN(hour) || hour > 23) {
    return value.trim();
  }

  if (meridiem) {
    const normalizedHour = ((hour + 11) % 12) + 1;
    return `${normalizedHour}:${minutePart} ${meridiem.toUpperCase()}`;
  }

  const suffix = hour >= 12 ? "PM" : "AM";
  hour = hour % 12 || 12;
  return `${hour}:${minutePart} ${suffix}`;
}

export function formatCenterTime(value: string) {
  const normalized = value.trim();
  if (!normalized) {
    return value;
  }

  const rangeSeparator = normalized.includes(" - ")
    ? " - "
    : normalized.includes("-")
      ? "-"
      : normalized.includes(" to ")
        ? " to "
        : null;

  if (!rangeSeparator) {
    return formatSingleTime(normalized);
  }

  const [start, end, ...rest] = normalized.split(rangeSeparator);
  if (!start || !end || rest.length > 0) {
    return normalized;
  }

  return `${formatSingleTime(start)}${rangeSeparator}${formatSingleTime(end)}`;
}

export const CENTER_WEEKDAYS = [
  "Sunday",
  "Monday",
  "Tuesday",
  "Wednesday",
  "Thursday",
  "Friday",
  "Saturday",
] as const;

export type TimePeriod = "morning" | "afternoon" | "evening";

/**
 * Extracts canonical weekday names from a center schedule string (e.g. "Thursday & Saturday").
 */
export function extractCenterDays(value: string): string[] {
  const normalized = value.trim().toLowerCase();
  if (!normalized) return [];
  if (normalized.includes("daily") || normalized.includes("every day") || normalized.includes("all days")) {
    return [...CENTER_WEEKDAYS];
  }

  return CENTER_WEEKDAYS.filter((day) => normalized.includes(day.toLowerCase()));
}

/**
 * Returns the 24-hour start hour (0-23) for a single time or range string.
 */
export function parseCenterStartHour(value: string): number | null {
  const trimmed = value.trim();
  if (!trimmed) return null;

  const firstPart = trimmed.split(/\s*(?:-|to)\s*/i)[0]?.trim() || trimmed;
  const match = firstPart.match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!match) return null;

  let hour = Number(match[1]);
  if (Number.isNaN(hour) || hour > 23) return null;

  const meridiem = match[3]?.toLowerCase();
  if (meridiem === "am") {
    hour = hour === 12 ? 0 : hour;
  } else if (meridiem === "pm") {
    hour = hour === 12 ? 12 : (hour % 12) + 12;
  }

  return hour;
}

export function getTimePeriod(value: string): TimePeriod | null {
  const hour = parseCenterStartHour(value);
  if (hour === null) return null;
  if (hour < 12) return "morning";
  if (hour < 16) return "afternoon";
  return "evening";
}

export function centerMatchesDay(centerDay: string, selectedDay: string): boolean {
  if (!selectedDay || selectedDay === "all") return true;
  const days = extractCenterDays(centerDay);

  if (selectedDay === "weekends") {
    return days.includes("Sunday") || days.includes("Saturday");
  }
  if (selectedDay === "weekdays") {
    return days.some((d) => d !== "Sunday" && d !== "Saturday");
  }

  return days.some((d) => d.toLowerCase() === selectedDay.toLowerCase());
}

export function centerMatchesTime(centerTime: string, selectedTime: string): boolean {
  if (!selectedTime || selectedTime === "all") return true;
  if (selectedTime === "morning" || selectedTime === "afternoon" || selectedTime === "evening") {
    return getTimePeriod(centerTime) === selectedTime;
  }

  return formatCenterTime(centerTime).trim().toLowerCase() === selectedTime.trim().toLowerCase();
}

export async function getPublicCenters(): Promise<PublicCenter[]> {
  await connect();
  const centers = await Center.find({}).sort({ city: 1, zone: 1, createdAt: -1 }).lean();

  return centers.map((center: any) => ({
    _id: String(center._id),
    address: center.address || "",
    day: center.day || "",
    time: center.time || "",
    zone: center.zone || "",
    city: center.city || "Hyderabad",
    link: center.link || "",
    contactNumbers: center.contactNumbers || "",
    weeklyUpdate: center.weeklyUpdate || "",
    announcement: center.announcement || "",
    createdAt: center.createdAt ? new Date(center.createdAt).toISOString() : undefined,
  }));
}
