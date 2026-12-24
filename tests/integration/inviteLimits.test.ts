import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import mongoose from "mongoose";
import { MongoMemoryServer } from "mongodb-memory-server";
import { NextRequest } from "next/server";
import { User } from "@/models/User";
import { VolunteerInvite } from "@/models/VolunteerInvite";
import { YuvaInvite } from "@/models/YuvaInvite";

vi.mock("@/database/mongo.config", () => ({
  connect: vi.fn(async () => mongoose.connection),
}));

let mockSession: any = null;

vi.mock("@/lib/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return {
    ...actual,
    getSessionFromRequest: vi.fn(async () => mockSession),
  };
});

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  mockSession = null;
  const cols = mongoose.connection.collections;
  await Promise.all(Object.values(cols).map((col) => col.deleteMany({})));
});

describe("daily invite caps (max 2 volunteers and 2 users per day)", () => {
  it("caps volunteer invites at 2 per IST day per issuer and reports dailyRemaining", async () => {
    const vol = await User.create({
      name: "V1",
      email: "v1@example.com",
      role: "Volunteer",
      city: "Hyderabad",
    });
    mockSession = { id: String(vol._id), email: "v1@example.com", role: "Volunteer" };

    const { GET, POST } = await import("@/app/api/volunteer-invites/route");

    const r1 = await POST(new NextRequest("http://localhost:3000/api/volunteer-invites", { method: "POST" }));
    const r2 = await POST(new NextRequest("http://localhost:3000/api/volunteer-invites", { method: "POST" }));
    const r3 = await POST(new NextRequest("http://localhost:3000/api/volunteer-invites", { method: "POST" }));

    expect(r1.status).toBe(201);
    expect(r2.status).toBe(201);
    expect(r3.status).toBe(429);
    const body3 = await r3.json();
    expect(body3.error).toMatch(/at most 2 volunteers per day/i);

    const listRes = await GET(new NextRequest("http://localhost:3000/api/volunteer-invites"));
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    expect(listBody.todayCount).toBe(2);
    expect(listBody.dailyLimit).toBe(2);
    expect(listBody.dailyRemaining).toBe(0);

    // Backdating both invites by 2 days simulates a previous calendar day and allows inviting again today
    await VolunteerInvite.updateMany({}, { $set: { createdAt: new Date(Date.now() - 48 * 3600 * 1000) } });
    const rNextDay = await POST(new NextRequest("http://localhost:3000/api/volunteer-invites", { method: "POST" }));
    expect(rNextDay.status).toBe(201);
  });

  it("caps Yuva user vouch invites at 2 per IST day even for Admins", async () => {
    const admin = await User.create({
      name: "Admin Yuva",
      email: "adminyuva@example.com",
      role: "Admin",
      isYuvaShakti: true,
      city: "Hyderabad",
    });
    mockSession = { id: String(admin._id), email: "adminyuva@example.com", role: "Admin" };

    const { GET, POST } = await import("@/app/api/yuva-invites/route");

    const r1 = await POST(new NextRequest("http://localhost:3000/api/yuva-invites", { method: "POST" }));
    const r2 = await POST(new NextRequest("http://localhost:3000/api/yuva-invites", { method: "POST" }));
    const r3 = await POST(new NextRequest("http://localhost:3000/api/yuva-invites", { method: "POST" }));

    expect(r1.status).toBe(201);
    expect(r2.status).toBe(201);
    expect(r3.status).toBe(429);
    const body3 = await r3.json();
    expect(body3.error).toMatch(/at most 2 users per day/i);

    const listRes = await GET(new NextRequest("http://localhost:3000/api/yuva-invites"));
    expect(listRes.status).toBe(200);
    const listBody = await listRes.json();
    expect(listBody.todayCount).toBe(2);
    expect(listBody.dailyLimit).toBe(2);
    expect(listBody.dailyRemaining).toBe(0);

    // Backdating both invites allows creating again on a fresh day
    await YuvaInvite.updateMany({}, { $set: { createdAt: new Date(Date.now() - 48 * 3600 * 1000) } });
    const rNextDay = await POST(new NextRequest("http://localhost:3000/api/yuva-invites", { method: "POST" }));
    expect(rNextDay.status).toBe(201);
  });
});
