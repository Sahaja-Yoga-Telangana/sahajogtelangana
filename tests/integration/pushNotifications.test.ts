import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { NextRequest } from "next/server";
import { User } from "@/models/User";
import { AppNotification } from "@/models/AppNotification";
import { YuvaApplication } from "@/models/YuvaApplication";
import { Event } from "@/models/Event";

let mockSession: { id: string; email: string; name?: string; role: string } | null = null;
let mockAdminSession: any = null;

vi.mock("@/lib/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return {
    ...actual,
    getSessionFromRequest: vi.fn(async () => mockSession),
    requireAdminSession: vi.fn(async () => mockAdminSession),
  };
});

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URL = uri;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  mockSession = null;
  mockAdminSession = null;
  vi.restoreAllMocks();
  await Promise.all([
    User.deleteMany({}),
    AppNotification.deleteMany({}),
    YuvaApplication.deleteMany({}),
    Event.deleteMany({}),
  ]);
});

describe("Push Notifications, Preferences & Admin Broadcasts", () => {
  it("registers and deletes Expo push tokens cleanly", async () => {
    const user = await User.create({
      name: "Seeker Push",
      email: "pushuser@example.com",
      password: "Password1!",
      role: "User",
    });
    mockSession = { id: String(user._id), email: user.email, role: "User" };

    const { POST, DELETE } = await import("@/app/api/notifications/push-token/route");
    const token = "ExponentPushToken[abc123token]";

    const badRes = await POST(
      new NextRequest("http://localhost:3000/api/notifications/push-token", {
        method: "POST",
        body: JSON.stringify({ token: "not-a-token" }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(badRes.status).toBe(400);

    const addRes = await POST(
      new NextRequest("http://localhost:3000/api/notifications/push-token", {
        method: "POST",
        body: JSON.stringify({ token }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(addRes.status).toBe(200);

    let updated = (await User.findById(user._id).lean()) as any;
    expect(updated.expoPushTokens).toEqual([token]);

    const delRes = await DELETE(
      new NextRequest("http://localhost:3000/api/notifications/push-token", {
        method: "DELETE",
        body: JSON.stringify({ token }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(delRes.status).toBe(200);

    updated = (await User.findById(user._id).lean()) as any;
    expect(updated.expoPushTokens).toEqual([]);
  });

  it("reads, normalizes, and saves notification preferences via GET/PUT /api/notifications/preferences", async () => {
    const user = await User.create({
      name: "Pref Yogi",
      email: "prefs@example.com",
      password: "Password1!",
      role: "Yogi",
    });
    mockSession = { id: String(user._id), email: user.email, role: "Yogi" };

    const { GET, PUT } = await import("@/app/api/notifications/preferences/route");

    const initialRes = await GET(
      new NextRequest("http://localhost:3000/api/notifications/preferences")
    );
    expect(initialRes.status).toBe(200);
    const initialJson = await initialRes.json();
    expect(initialJson.preferences.pushEnabled).toBe(true);
    expect(initialJson.preferences.meditationReminderTime).toBe("06:00");
    expect(initialJson.preferences.eveningMeditationReminderTime).toBe("18:00");

    const putRes = await PUT(
      new NextRequest("http://localhost:3000/api/notifications/preferences", {
        method: "PUT",
        body: JSON.stringify({
          eventNotifications: false,
          dailyTalkReminder: true,
          dailyTalkReminderTime: "09:15",
          quietHoursEnabled: true,
          quietHoursStart: "22:30",
          quietHoursEnd: "invalid-time",
        }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(putRes.status).toBe(200);
    const putJson = await putRes.json();
    expect(putJson.preferences.eventNotifications).toBe(false);
    expect(putJson.preferences.dailyTalkReminder).toBe(true);
    expect(putJson.preferences.dailyTalkReminderTime).toBe("09:15");
    expect(putJson.preferences.quietHoursEnabled).toBe(true);
    expect(putJson.preferences.quietHoursStart).toBe("22:30");
    expect(putJson.preferences.quietHoursEnd).toBe("05:00");
  });

  it("enforces category toggles, master pause, quiet hours, and prunes DeviceNotRegistered tokens", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(
        JSON.stringify({
          data: [
            { status: "ok", id: "ticket-1" },
            { status: "error", message: "Not registered", details: { error: "DeviceNotRegistered" } },
          ],
        }),
        { status: 200, headers: { "content-type": "application/json" } }
      )
    );

    const { sendPushToUserDetailed } = await import("@/lib/pushNotifications");

    const tokenLive = "ExponentPushToken[live-1]";
    const tokenDead = "ExponentPushToken[dead-2]";
    const user = await User.create({
      name: "Yogi One",
      email: "yogione@example.com",
      password: "Password1!",
      role: "Yogi",
      expoPushTokens: [tokenLive, tokenDead],
      notificationPreferences: {
        pushEnabled: true,
        eventNotifications: false,
        announcementNotifications: true,
        quietHoursEnabled: false,
      },
    });

    // Disabled category should skip storing & sending
    const mutedReport = await sendPushToUserDetailed({
      userId: String(user._id),
      type: "event_reminder",
      title: "Upcoming Event",
      body: "Hyderabad Seminar",
    });
    expect(mutedReport.skippedReason).toBe("category_disabled");
    expect(mutedReport.stored).toBe(false);
    expect(fetchSpy).not.toHaveBeenCalled();

    // Enabled category should store, deliver to live token, and prune dead token
    const okReport = await sendPushToUserDetailed({
      userId: String(user._id),
      type: "announcement",
      title: "Collective Update",
      body: "Welcome to Sahaja Yoga Seminar",
      data: { screen: "notifications" },
    });
    expect(okReport.stored).toBe(true);
    expect(okReport.attempted).toBe(2);
    expect(okReport.delivered).toBe(1);
    expect(okReport.failed).toBe(1);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const refreshed = (await User.findById(user._id).lean()) as any;
    expect(refreshed.expoPushTokens).toEqual([tokenLive]);

    // Master pushEnabled=false saves in-app quietly without remote push
    await User.updateOne(
      { _id: user._id },
      { $set: { "notificationPreferences.pushEnabled": false } }
    );
    const quietReport = await sendPushToUserDetailed({
      userId: String(user._id),
      type: "announcement",
      title: "Quiet In-App Only",
      body: "Saved quietly",
    });
    expect(quietReport.stored).toBe(true);
    expect(quietReport.skippedReason).toBe("push_disabled");
    expect(fetchSpy).toHaveBeenCalledTimes(1);
  });

  it("delivers admin broadcasts, respects opted-out users, and sends approval notifications", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ data: [{ status: "ok" }] }), {
        status: 200,
        headers: { "content-type": "application/json" },
      })
    );

    const admin = await User.create({
      name: "Admin",
      email: "admin@example.com",
      password: "Password1!",
      role: "Admin",
    });
    const yuvaOptIn = await User.create({
      name: "Yuva OptIn",
      email: "yuva1@example.com",
      password: "Password1!",
      role: "Yogi",
      city: "Hyderabad",
      isYuvaShakti: true,
      expoPushTokens: ["ExponentPushToken[yuva-1]"],
    });
    const yuvaMuted = await User.create({
      name: "Yuva Muted",
      email: "yuva2@example.com",
      password: "Password1!",
      role: "Yogi",
      city: "Hyderabad",
      isYuvaShakti: true,
      expoPushTokens: ["ExponentPushToken[yuva-2]"],
      notificationPreferences: { announcementNotifications: false },
    });

    mockAdminSession = { user: { id: String(admin._id), email: admin.email, role: "Admin" } };

    const { GET, POST } = await import("@/app/api/auth/admin/notifications/route");
    const countRes = await GET(
      new NextRequest("http://localhost:3000/api/auth/admin/notifications?audience=yuva&city=Hyderabad")
    );
    const countJson = await countRes.json();
    expect(countJson.totalUsers).toBe(2);
    expect(countJson.pushDevices).toBe(2);

    const sendRes = await POST(
      new NextRequest("http://localhost:3000/api/auth/admin/notifications", {
        method: "POST",
        body: JSON.stringify({
          audience: "yuva",
          city: "Hyderabad",
          title: "Yuva Seminar Update",
          body: "Join tomorrow morning meditation at 6 AM.",
        }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(sendRes.status).toBe(200);
    const sendJson = await sendRes.json();
    expect(sendJson.notifiedUsers).toBe(1);
    expect(sendJson.pushedDevices).toBe(1);
    expect(sendJson.delivered).toBe(1);
    expect(fetchSpy).toHaveBeenCalledTimes(1);

    const optInNotifs = await AppNotification.find({ userId: yuvaOptIn._id }).lean();
    const mutedNotifs = await AppNotification.find({ userId: yuvaMuted._id }).lean();
    expect(optInNotifs.length).toBe(1);
    expect(mutedNotifs.length).toBe(0);

    // Yuva application approval sends account_update notification
    const applicant = await User.create({
      name: "New Yuva",
      email: "applicant@example.com",
      password: "Password1!",
      role: "User",
      expoPushTokens: ["ExponentPushToken[app-1]"],
    });
    const appDoc = await YuvaApplication.create({
      userId: applicant._id,
      name: "New Yuva",
      email: applicant.email,
      whatsappNumber: "+919876543210",
      city: "Hyderabad",
      status: "Pending",
    });

    const { PATCH } = await import("@/app/api/auth/admin/yuva-applications/route");
    const approveRes = await PATCH(
      new NextRequest("http://localhost:3000/api/auth/admin/yuva-applications", {
        method: "PATCH",
        body: JSON.stringify({ applicationId: String(appDoc._id), action: "approve" }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(approveRes.status).toBe(200);

    const applicantNotifs = (await AppNotification.find({ userId: applicant._id }).lean()) as any[];
    expect(applicantNotifs.length).toBe(1);
    expect(applicantNotifs[0].type).toBe("account_update");
    expect(applicantNotifs[0].title).toContain("Yuva Shakti Approved");
  });
});
