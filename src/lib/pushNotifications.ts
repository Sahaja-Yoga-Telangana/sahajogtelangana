import mongoose from "mongoose";
import type { NextRequest } from "next/server";
import { AppNotification } from "@/models/AppNotification";
import { User } from "@/models/User";
import { exactEmailMatch, getSessionFromRequest, normalizeEmail } from "@/lib/auth";
import { INDIAN_CITIES } from "@/data/indian-districts";
import { ONLINE_STATE } from "@/lib/indianStates";

export type NotificationType =
  | "mentorship_request"
  | "mentorship_accepted"
  | "mentorship_declined"
  | "event_reminder"
  | "announcement"
  | "account_update"
  | "streak_milestone"
  | "system";

export type NotificationPreferences = {
  pushEnabled: boolean;
  meditationReminder: boolean;
  meditationReminderTime: string;
  eveningMeditationReminder: boolean;
  eveningMeditationReminderTime: string;
  dailyTalkReminder: boolean;
  dailyTalkReminderTime: string;
  streakReminder: boolean;
  eventNotifications: boolean;
  announcementNotifications: boolean;
  yuvaMentorshipNotifications: boolean;
  accountAndRoleNotifications: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  timezone?: string;
};

export const DEFAULT_NOTIFICATION_PREFERENCES: NotificationPreferences = {
  pushEnabled: true,
  meditationReminder: true,
  meditationReminderTime: "06:00",
  eveningMeditationReminder: true,
  eveningMeditationReminderTime: "18:00",
  dailyTalkReminder: false,
  dailyTalkReminderTime: "08:00",
  streakReminder: true,
  eventNotifications: true,
  announcementNotifications: true,
  yuvaMentorshipNotifications: true,
  accountAndRoleNotifications: true,
  quietHoursEnabled: false,
  quietHoursStart: "22:00",
  quietHoursEnd: "05:00",
};

export type NotifyUserParams = {
  userId: string;
  type: NotificationType;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  /** Bypass category/quiet-hours suppression (used for explicit self-triggered test push). */
  ignorePreferences?: boolean;
};

export type PushDeliveryReport = {
  stored: boolean;
  attempted: number;
  delivered: number;
  failed: number;
  skippedReason?: string;
  errors: string[];
};

const EXPO_PUSH_ENDPOINT = "https://exp.host/--/api/v2/push/send";
const HHMM_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function normalizeTimeHHMM(value: unknown, fallback: string): string {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return HHMM_REGEX.test(trimmed) ? trimmed : fallback;
}

function normalizeTimezone(value: unknown): string | undefined {
  const trimmed = typeof value === "string" ? value.trim().slice(0, 64) : "";
  if (!trimmed) return undefined;
  try {
    new Intl.DateTimeFormat("en-US", { timeZone: trimmed });
    return trimmed;
  } catch {
    return undefined;
  }
}

export function normalizeNotificationPreferences(raw: unknown): NotificationPreferences {
  const input = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  const bool = (key: keyof NotificationPreferences, fallback: boolean) =>
    typeof input[key] === "boolean" ? (input[key] as boolean) : fallback;
  const tz = normalizeTimezone(input.timezone);

  return {
    pushEnabled: bool("pushEnabled", DEFAULT_NOTIFICATION_PREFERENCES.pushEnabled),
    meditationReminder: bool("meditationReminder", DEFAULT_NOTIFICATION_PREFERENCES.meditationReminder),
    meditationReminderTime: normalizeTimeHHMM(
      input.meditationReminderTime,
      DEFAULT_NOTIFICATION_PREFERENCES.meditationReminderTime
    ),
    eveningMeditationReminder: bool(
      "eveningMeditationReminder",
      DEFAULT_NOTIFICATION_PREFERENCES.eveningMeditationReminder
    ),
    eveningMeditationReminderTime: normalizeTimeHHMM(
      input.eveningMeditationReminderTime,
      DEFAULT_NOTIFICATION_PREFERENCES.eveningMeditationReminderTime
    ),
    dailyTalkReminder: bool("dailyTalkReminder", DEFAULT_NOTIFICATION_PREFERENCES.dailyTalkReminder),
    dailyTalkReminderTime: normalizeTimeHHMM(
      input.dailyTalkReminderTime,
      DEFAULT_NOTIFICATION_PREFERENCES.dailyTalkReminderTime
    ),
    streakReminder: bool("streakReminder", DEFAULT_NOTIFICATION_PREFERENCES.streakReminder),
    eventNotifications: bool("eventNotifications", DEFAULT_NOTIFICATION_PREFERENCES.eventNotifications),
    announcementNotifications: bool(
      "announcementNotifications",
      DEFAULT_NOTIFICATION_PREFERENCES.announcementNotifications
    ),
    yuvaMentorshipNotifications: bool(
      "yuvaMentorshipNotifications",
      DEFAULT_NOTIFICATION_PREFERENCES.yuvaMentorshipNotifications
    ),
    accountAndRoleNotifications: bool(
      "accountAndRoleNotifications",
      DEFAULT_NOTIFICATION_PREFERENCES.accountAndRoleNotifications
    ),
    quietHoursEnabled: bool("quietHoursEnabled", DEFAULT_NOTIFICATION_PREFERENCES.quietHoursEnabled),
    quietHoursStart: normalizeTimeHHMM(
      input.quietHoursStart,
      DEFAULT_NOTIFICATION_PREFERENCES.quietHoursStart
    ),
    quietHoursEnd: normalizeTimeHHMM(
      input.quietHoursEnd,
      DEFAULT_NOTIFICATION_PREFERENCES.quietHoursEnd
    ),
    ...(tz ? { timezone: tz } : {}),
  };
}

export function isValidExpoPushToken(token: unknown): token is string {
  if (typeof token !== "string") return false;
  return /^(ExponentPushToken|ExpoPushToken)\[[^\]]+\]$/.test(token.trim());
}

export function isNotificationCategoryEnabled(
  prefs: NotificationPreferences,
  type: NotificationType
): boolean {
  switch (type) {
    case "mentorship_request":
    case "mentorship_accepted":
    case "mentorship_declined":
      return prefs.yuvaMentorshipNotifications;
    case "event_reminder":
      return prefs.eventNotifications;
    case "announcement":
      return prefs.announcementNotifications;
    case "account_update":
      return prefs.accountAndRoleNotifications;
    case "streak_milestone":
      return prefs.streakReminder;
    case "system":
    default:
      return true;
  }
}

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
}

export function isWithinQuietHoursIST(
  prefs: NotificationPreferences,
  now: Date = new Date()
): boolean {
  if (!prefs.quietHoursEnabled) return false;
  const start = toMinutes(normalizeTimeHHMM(prefs.quietHoursStart, "22:00"));
  const end = toMinutes(normalizeTimeHHMM(prefs.quietHoursEnd, "05:00"));
  if (start === end) return false;

  const istParts = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  })
    .format(now)
    .split(":");
  const currentMinutes = Number(istParts[0]) * 60 + Number(istParts[1]);

  if (start < end) {
    return currentMinutes >= start && currentMinutes < end;
  }
  return currentMinutes >= start || currentMinutes < end;
}

function channelForType(type: NotificationType): string {
  switch (type) {
    case "mentorship_request":
    case "mentorship_accepted":
    case "mentorship_declined":
      return "mentorship";
    case "event_reminder":
      return "events";
    case "announcement":
      return "announcements";
    case "account_update":
      return "account";
    case "streak_milestone":
      return "meditation";
    default:
      return "default";
  }
}

type ExpoMessagePayload = {
  to: string;
  sound: "default";
  priority?: "default" | "normal" | "high";
  title: string;
  body: string;
  channelId: string;
  data: Record<string, unknown>;
};

async function sendExpoPushBatch(messages: ExpoMessagePayload[]): Promise<{
  delivered: number;
  failed: number;
  deadTokens: string[];
  errors: string[];
}> {
  if (messages.length === 0) {
    return { delivered: 0, failed: 0, deadTokens: [], errors: [] };
  }

  let delivered = 0;
  let failed = 0;
  const deadTokens: string[] = [];
  const errors: string[] = [];

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Accept-Encoding": "gzip, deflate",
    "Content-Type": "application/json",
  };
  if (process.env.EXPO_ACCESS_TOKEN) {
    headers.Authorization = `Bearer ${process.env.EXPO_ACCESS_TOKEN}`;
  }

  // Expo Push API accepts up to 100 messages per request.
  for (let i = 0; i < messages.length; i += 100) {
    const chunk = messages.slice(i, i + 100);
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(EXPO_PUSH_ENDPOINT, {
        method: "POST",
        headers,
        body: JSON.stringify(chunk),
        signal: controller.signal,
      });
      const json = (await res.json().catch(() => null)) as {
        data?: Array<{ status?: string; message?: string; details?: { error?: string } }>;
        errors?: Array<{ message?: string }>;
      } | null;

      if (!res.ok) {
        failed += chunk.length;
        const msg = json?.errors?.[0]?.message || `Expo Push HTTP ${res.status}`;
        errors.push(msg);
        continue;
      }

      const tickets = json && Array.isArray(json.data) ? json.data : [];
      if (tickets.length === 0) {
        delivered += chunk.length;
        continue;
      }

      chunk.forEach((msg, idx) => {
        const ticket = tickets[idx];
        if (!ticket || ticket.status === "ok") {
          delivered += 1;
        } else {
          failed += 1;
          const code = ticket.details?.error;
          if (code === "DeviceNotRegistered") {
            deadTokens.push(msg.to);
          }
          if (ticket.message || code) {
            errors.push(ticket.message || String(code));
          }
        }
      });
    } catch (err: any) {
      failed += chunk.length;
      errors.push(err?.message || "Expo Push request failed");
    } finally {
      clearTimeout(timeout);
    }
  }

  if (deadTokens.length > 0) {
    await User.updateMany(
      { expoPushTokens: { $in: deadTokens } },
      { $pull: { expoPushTokens: { $in: deadTokens } } }
    ).catch(() => {});
  }

  return { delivered, failed, deadTokens, errors };
}

/**
 * Persists an in-app notification for the user and delivers a remote push via Expo Push API
 * when the user has not muted that category or enabled Quiet Hours.
 */
export async function sendPushToUserDetailed(
  params: NotifyUserParams
): Promise<PushDeliveryReport> {
  const title = String(params.title || "").slice(0, 140);
  const body = String(params.body || "").slice(0, 400);

  let user: { expoPushTokens?: string[]; notificationPreferences?: unknown } | null = null;
  try {
    user = (await User.findById(params.userId, {
      expoPushTokens: 1,
      notificationPreferences: 1,
    }).lean()) as { expoPushTokens?: string[]; notificationPreferences?: unknown } | null;
  } catch (err) {
    console.warn("Could not load user for notification:", err);
  }

  const prefs = normalizeNotificationPreferences(user?.notificationPreferences);
  if (!params.ignorePreferences && !isNotificationCategoryEnabled(prefs, params.type)) {
    return {
      stored: false,
      attempted: 0,
      delivered: 0,
      failed: 0,
      skippedReason: "category_disabled",
      errors: [],
    };
  }

  let stored = false;
  try {
    await AppNotification.create({
      userId: params.userId,
      type: params.type,
      title,
      body,
      data: params.data || {},
      read: false,
    });
    stored = true;
  } catch (err) {
    console.warn("Could not store AppNotification:", err);
  }

  if (!params.ignorePreferences) {
    if (!prefs.pushEnabled) {
      return {
        stored,
        attempted: 0,
        delivered: 0,
        failed: 0,
        skippedReason: "push_disabled",
        errors: [],
      };
    }
    if (isWithinQuietHoursIST(prefs)) {
      return {
        stored,
        attempted: 0,
        delivered: 0,
        failed: 0,
        skippedReason: "quiet_hours",
        errors: [],
      };
    }
  }

  const tokens = Array.from(
    new Set((user?.expoPushTokens || []).filter(isValidExpoPushToken).map((t) => t.trim()))
  );
  if (tokens.length === 0) {
    return {
      stored,
      attempted: 0,
      delivered: 0,
      failed: 0,
      skippedReason: "no_push_token",
      errors: [],
    };
  }

  const messages: ExpoMessagePayload[] = tokens.map((to) => ({
    to,
    sound: "default",
    priority: "high",
    title,
    body,
    channelId: channelForType(params.type),
    data: { ...(params.data || {}), type: params.type },
  }));

  const batchResult = await sendExpoPushBatch(messages);
  return {
    stored,
    attempted: messages.length,
    delivered: batchResult.delivered,
    failed: batchResult.failed,
    errors: batchResult.errors,
  };
}

/**
 * Fire-and-forget wrapper used across mutations so notification failures never abort primary flows.
 */
export async function notifyUser(params: NotifyUserParams): Promise<void> {
  try {
    await sendPushToUserDetailed(params);
  } catch (err) {
    console.warn("notifyUser skipped:", err);
  }
}

export async function notifyUsersByIds(
  userIds: string[],
  params: Omit<NotifyUserParams, "userId">
): Promise<{ notifiedUsers: number; pushedDevices: number; delivered: number }> {
  const uniqueIds = Array.from(new Set(userIds.filter(Boolean)));
  if (uniqueIds.length === 0) {
    return { notifiedUsers: 0, pushedDevices: 0, delivered: 0 };
  }

  const users = (await User.find(
    { _id: { $in: uniqueIds } },
    { _id: 1, expoPushTokens: 1, notificationPreferences: 1 }
  ).lean()) as Array<{
    _id: unknown;
    expoPushTokens?: string[];
    notificationPreferences?: unknown;
  }>;

  const title = String(params.title || "").slice(0, 140);
  const body = String(params.body || "").slice(0, 400);
  const docsToInsert: Array<Record<string, unknown>> = [];
  const pushMessages: ExpoMessagePayload[] = [];
  const seenTokens = new Set<string>();
  const channelId = channelForType(params.type);

  for (const user of users) {
    const prefs = normalizeNotificationPreferences(user.notificationPreferences);
    if (!params.ignorePreferences && !isNotificationCategoryEnabled(prefs, params.type)) {
      continue;
    }

    docsToInsert.push({
      userId: user._id,
      type: params.type,
      title,
      body,
      data: params.data || {},
      read: false,
    });

    if (!params.ignorePreferences && (!prefs.pushEnabled || isWithinQuietHoursIST(prefs))) {
      continue;
    }

    const tokens = (user.expoPushTokens || []).filter(isValidExpoPushToken).map((t) => t.trim());
    for (const token of tokens) {
      if (seenTokens.has(token)) continue;
      seenTokens.add(token);
      pushMessages.push({
        to: token,
        sound: "default",
        priority: "high",
        title,
        body,
        channelId,
        data: { ...(params.data || {}), type: params.type },
      });
    }
  }

  if (docsToInsert.length > 0) {
    await AppNotification.insertMany(docsToInsert, { ordered: false }).catch((err) => {
      console.warn("Bulk AppNotification insert partial failure:", err);
    });
  }

  const result = await sendExpoPushBatch(pushMessages);
  return {
    notifiedUsers: docsToInsert.length,
    pushedDevices: pushMessages.length,
    delivered: result.delivered,
  };
}

export async function resolveAuthenticatedUser(request: NextRequest): Promise<{
  _id: unknown;
  id: string;
  email?: string;
  expoPushTokens?: string[];
  notificationPreferences?: unknown;
} | null> {
  const session = await getSessionFromRequest(request);
  if (!session?.email && !session?.id) return null;

  if (session.id && mongoose.Types.ObjectId.isValid(session.id)) {
    const byId = (await User.findById(session.id, {
      _id: 1,
      email: 1,
      expoPushTokens: 1,
      notificationPreferences: 1,
    }).lean()) as {
      _id: unknown;
      email?: string;
      expoPushTokens?: string[];
      notificationPreferences?: unknown;
    } | null;
    if (byId) return { ...byId, id: String(byId._id) };
  }

  if (session.email) {
    const byEmail = (await User.findOne(
      { email: exactEmailMatch(normalizeEmail(session.email)) },
      { _id: 1, email: 1, expoPushTokens: 1, notificationPreferences: 1 }
    ).lean()) as {
      _id: unknown;
      email?: string;
      expoPushTokens?: string[];
      notificationPreferences?: unknown;
    } | null;
    if (byEmail) return { ...byEmail, id: String(byEmail._id) };
  }

  return null;
}

function cityStateMap(): Map<string, string> {
  const map = new Map<string, string>();
  for (const entry of INDIAN_CITIES) {
    map.set(entry.name.trim().toLowerCase(), entry.state);
  }
  return map;
}

const CITY_TO_STATE = cityStateMap();

export async function notifyUsersForEvent(event: {
  _id?: unknown;
  title?: string;
  date?: string | Date;
  location?: string;
  state?: string;
  audience?: string;
  isActive?: boolean;
  createdBy?: unknown;
}): Promise<{ notifiedUsers: number; pushedDevices: number; delivered: number }> {
  if (!event || event.isActive === false) {
    return { notifiedUsers: 0, pushedDevices: 0, delivered: 0 };
  }

  const eventDate = event.date ? new Date(event.date) : null;
  if (eventDate && !Number.isNaN(eventDate.getTime()) && eventDate < new Date()) {
    return { notifiedUsers: 0, pushedDevices: 0, delivered: 0 };
  }

  const query: Record<string, unknown> = {};
  if (String(event.audience || "").toLowerCase() === "yogis") {
    query.role = { $in: ["Yogi", "Volunteer", "Admin", "yogi", "volunteer", "admin"] };
  }
  if (event.createdBy && mongoose.Types.ObjectId.isValid(String(event.createdBy))) {
    query._id = { $ne: event.createdBy };
  }

  const candidates = (await User.find(query, { _id: 1, city: 1 }).lean()) as Array<{
    _id: unknown;
    city?: string;
  }>;

  const targetState = String(event.state || "").trim();
  const isStateScoped = Boolean(targetState && targetState !== ONLINE_STATE && targetState !== "All");

  const matchingUserIds = candidates
    .filter((u) => {
      if (!isStateScoped) return true;
      const rawCity = String(u.city || "").trim().toLowerCase();
      if (!rawCity) return true;
      const primaryCity = rawCity.split(",")[0].trim();
      const userState = CITY_TO_STATE.get(rawCity) || CITY_TO_STATE.get(primaryCity);
      if (!userState) return true;
      return userState.toLowerCase() === targetState.toLowerCase();
    })
    .map((u) => String(u._id));

  const dateLabel =
    eventDate && !Number.isNaN(eventDate.getTime())
      ? eventDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })
      : "";
  const locationLabel = String(event.location || targetState || "").trim();
  const details = [dateLabel, locationLabel].filter(Boolean).join(" • ");

  return notifyUsersByIds(matchingUserIds, {
    type: "event_reminder",
    title: `New Event: ${String(event.title || "Sahaja Yoga Program")}`,
    body: details || "Open Events to view details and register.",
    data: {
      screen: "events",
      ...(event._id ? { eventId: String(event._id) } : {}),
    },
  });
}

export type DailyReminderSlot = "morning" | "evening" | "dailyTalk";

const DAILY_REMINDER_SLOTS: Array<{
  slot: DailyReminderSlot;
  enabledKey: "meditationReminder" | "eveningMeditationReminder" | "dailyTalkReminder";
  timeKey: "meditationReminderTime" | "eveningMeditationReminderTime" | "dailyTalkReminderTime";
  fallbackTime: string;
  tag: string;
  title: string;
  body: string;
}> = [
  {
    slot: "morning",
    enabledKey: "meditationReminder",
    timeKey: "meditationReminderTime",
    fallbackTime: "06:00",
    tag: "meditation-reminder-morning",
    title: "Morning Meditation Reminder",
    body: "Time for morning meditation (4 AM–9 AM). Find quiet silence and raise your Kundalini.",
  },
  {
    slot: "evening",
    enabledKey: "eveningMeditationReminder",
    timeKey: "eveningMeditationReminderTime",
    fallbackTime: "18:00",
    tag: "meditation-reminder-evening",
    title: "Evening Meditation Reminder",
    body: "Time for evening meditation (4 PM–8 PM). Clear the day in peaceful meditation.",
  },
  {
    slot: "dailyTalk",
    enabledKey: "dailyTalkReminder",
    timeKey: "dailyTalkReminderTime",
    fallbackTime: "08:00",
    tag: "daily-talk-reminder",
    title: "Shri Mataji's Talk of the Day",
    body: "Today's talk from Shri Mataji is waiting on your Journey tab.",
  },
];

export function getLocalClockInTimezone(
  now: Date = new Date(),
  timeZone: string = "Asia/Kolkata"
): { dateKey: string; totalMinutes: number; timeZone: string } {
  const safeTz = normalizeTimezone(timeZone) || "Asia/Kolkata";
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: safeTz,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).formatToParts(now);

  const lookup = (type: string) => parts.find((p) => p.type === type)?.value || "00";
  const hour = Number(lookup("hour")) % 24;
  const minute = Number(lookup("minute")) % 60;
  const dateKey = `${lookup("year")}-${lookup("month")}-${lookup("day")}`;
  return { dateKey, totalMinutes: hour * 60 + minute, timeZone: safeTz };
}

function isWithinQuietHoursForMinutes(
  prefs: NotificationPreferences,
  currentMinutes: number
): boolean {
  if (!prefs.quietHoursEnabled) return false;
  const start = toMinutes(normalizeTimeHHMM(prefs.quietHoursStart, "22:00"));
  const end = toMinutes(normalizeTimeHHMM(prefs.quietHoursEnd, "05:00"));
  if (start === end) return false;
  if (start < end) {
    return currentMinutes >= start && currentMinutes < end;
  }
  return currentMinutes >= start || currentMinutes < end;
}

export async function sendDueDailyReminders(
  now: Date = new Date(),
  windowMinutes: number = 30
): Promise<{ checkedUsers: number; sentSlots: number; delivered: number; failed: number }> {
  const users = (await User.find(
    {
      "expoPushTokens.0": { $exists: true },
      "notificationPreferences.pushEnabled": { $ne: false },
    },
    {
      _id: 1,
      expoPushTokens: 1,
      notificationPreferences: 1,
      lastDailyReminderSent: 1,
    }
  ).lean()) as Array<{
    _id: unknown;
    expoPushTokens?: string[];
    notificationPreferences?: unknown;
    lastDailyReminderSent?: Record<string, string>;
  }>;

  const pushMessages: ExpoMessagePayload[] = [];
  const notifDocs: Array<Record<string, unknown>> = [];
  let sentSlots = 0;

  for (const user of users) {
    const prefs = normalizeNotificationPreferences(user.notificationPreferences);
    if (!prefs.pushEnabled) continue;

    const tokens = Array.from(
      new Set((user.expoPushTokens || []).filter(isValidExpoPushToken).map((t) => t.trim()))
    );
    if (tokens.length === 0) continue;

    const { dateKey, totalMinutes } = getLocalClockInTimezone(now, prefs.timezone || "Asia/Kolkata");
    if (isWithinQuietHoursForMinutes(prefs, totalMinutes)) continue;

    for (const def of DAILY_REMINDER_SLOTS) {
      if (!prefs[def.enabledKey]) continue;
      const targetMinutes = toMinutes(normalizeTimeHHMM(prefs[def.timeKey], def.fallbackTime));
      if (totalMinutes < targetMinutes || totalMinutes >= targetMinutes + windowMinutes) {
        continue;
      }
      if (user.lastDailyReminderSent?.[def.slot] === dateKey) {
        continue;
      }

      const claimed = await User.findOneAndUpdate(
        {
          _id: user._id,
          [`lastDailyReminderSent.${def.slot}`]: { $ne: dateKey },
        },
        {
          $set: { [`lastDailyReminderSent.${def.slot}`]: dateKey },
        },
        { new: false, projection: { _id: 1 } }
      );
      if (!claimed) continue;

      sentSlots += 1;
      const payloadData = {
        screen: "journey",
        slot: def.slot,
        tag: def.tag,
        reminderDate: dateKey,
        type: "streak_milestone",
      };
      notifDocs.push({
        userId: user._id,
        type: "streak_milestone",
        title: def.title,
        body: def.body,
        data: payloadData,
        read: false,
      });
      for (const token of tokens) {
        pushMessages.push({
          to: token,
          sound: "default",
          priority: "high",
          title: def.title,
          body: def.body,
          channelId: "meditation",
          data: payloadData,
        });
      }
    }
  }

  if (notifDocs.length > 0) {
    await AppNotification.insertMany(notifDocs, { ordered: false }).catch(() => {});
  }

  const batchResult = await sendExpoPushBatch(pushMessages);
  return {
    checkedUsers: users.length,
    sentSlots,
    delivered: batchResult.delivered,
    failed: batchResult.failed,
  };
}
