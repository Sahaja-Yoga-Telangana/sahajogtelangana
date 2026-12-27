import { describe, it, expect, vi, beforeEach } from "vitest";
import {
  getLocalClockInTimezone,
  normalizeNotificationPreferences,
  sendDueDailyReminders,
  DEFAULT_NOTIFICATION_PREFERENCES,
} from "@/lib/pushNotifications";
import { User } from "@/models/User";
import { AppNotification } from "@/models/AppNotification";

describe("Daily meditation reminder push scheduler", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("preserves valid IANA timezones and drops invalid ones in normalizeNotificationPreferences", () => {
    expect(
      normalizeNotificationPreferences({ timezone: "America/New_York" }).timezone
    ).toBe("America/New_York");
    expect(
      normalizeNotificationPreferences({ timezone: "Invalid/Zone_Name" }).timezone
    ).toBeUndefined();
  });

  it("computes local dateKey and minutes in the requested timezone", () => {
    // 2026-12-27T00:30:00Z = 06:00 AM IST on 2026-12-27
    const utcMorningIst = new Date("2026-12-27T00:30:00Z");
    const ist = getLocalClockInTimezone(utcMorningIst, "Asia/Kolkata");
    expect(ist.dateKey).toBe("2026-12-27");
    expect(ist.totalMinutes).toBe(6 * 60);
  });

  it("dispatches due morning reminders once per day with matching Android notification tag and high priority", async () => {
    // 06:08 IST on 2026-12-27
    const now = new Date("2026-12-27T00:38:00Z");

    const findMock = vi.spyOn(User, "find").mockReturnValue({
      lean: async () => [
        {
          _id: "user-1",
          expoPushTokens: ["ExponentPushToken[abc123]"],
          notificationPreferences: {
            ...DEFAULT_NOTIFICATION_PREFERENCES,
            meditationReminder: true,
            meditationReminderTime: "06:00",
            eveningMeditationReminder: true,
            eveningMeditationReminderTime: "18:00",
            timezone: "Asia/Kolkata",
          },
          lastDailyReminderSent: {},
        },
        {
          _id: "user-already-sent",
          expoPushTokens: ["ExponentPushToken[xyz789]"],
          notificationPreferences: {
            ...DEFAULT_NOTIFICATION_PREFERENCES,
            meditationReminder: true,
            meditationReminderTime: "06:00",
            timezone: "Asia/Kolkata",
          },
          lastDailyReminderSent: { morning: "2026-12-27" },
        },
      ],
    } as any);

    const claimMock = vi
      .spyOn(User, "findOneAndUpdate")
      .mockResolvedValue({ _id: "user-1" } as any);
    const insertManyMock = vi
      .spyOn(AppNotification, "insertMany")
      .mockResolvedValue([] as any);

    const fetchSpy = vi
      .spyOn(globalThis, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ data: [{ status: "ok" }] }), { status: 200 })
      );

    const summary = await sendDueDailyReminders(now, 30);

    expect(findMock).toHaveBeenCalledTimes(1);
    expect(claimMock).toHaveBeenCalledTimes(1);
    expect(insertManyMock).toHaveBeenCalledTimes(1);
    expect(summary).toEqual({
      checkedUsers: 2,
      sentSlots: 1,
      delivered: 1,
      failed: 0,
    });

    const sentPayload = JSON.parse(String(fetchSpy.mock.calls[0]?.[1]?.body));
    expect(sentPayload).toEqual([
      expect.objectContaining({
        to: "ExponentPushToken[abc123]",
        priority: "high",
        channelId: "meditation",
        title: "Morning Meditation Reminder",
        data: expect.objectContaining({
          slot: "morning",
          tag: "meditation-reminder-morning",
          reminderDate: "2026-12-27",
        }),
      }),
    ]);
  });
});
