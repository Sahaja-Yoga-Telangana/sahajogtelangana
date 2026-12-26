import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { NextRequest } from "next/server";

let mockSession: { id: string; email: string; name?: string; role: string } | null = null;

vi.mock("@/lib/auth", async () => {
  const actual = await vi.importActual<typeof import("@/lib/auth")>("@/lib/auth");
  return {
    ...actual,
    getSessionFromRequest: vi.fn(async () => mockSession),
    getRequiredSession: vi.fn(async () => (mockSession ? { user: mockSession } : null)),
  };
});

let mongoServer: MongoMemoryServer;
let User: any;
let VolunteerProfile: any;
let Seeker: any;

beforeAll(async () => {
  process.env.NEXTAUTH_SECRET = "test-secret";
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URL = uri;
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  await mongoose.connect(uri);
  ({ User } = await import("@/models/User"));
  ({ VolunteerProfile } = await import("@/models/VolunteerProfile"));
  ({ Seeker } = await import("@/models/Seeker"));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  mockSession = null;
  await Promise.all([
    User.deleteMany({}),
    VolunteerProfile.deleteMany({}),
    Seeker.deleteMany({}),
  ]);
});

const json = (url: string, method: string, body?: unknown) =>
  new NextRequest(url, {
    method,
    ...(body ? { body: JSON.stringify(body), headers: { "Content-Type": "application/json" } } : {}),
  });

describe("Seeker release & 7-day auto-deassignment", () => {
  it("releases a seeker back to the pool without changing status and avoids re-assigning to the same volunteer", async () => {
    const volA = await User.create({
      name: "Ananya",
      email: "ananya@test.dev",
      password: "x",
      role: "Volunteer",
      city: "Hyderabad",
      language: "English",
    });
    const volB = await User.create({
      name: "Bhavana",
      email: "bhavana@test.dev",
      password: "x",
      role: "Volunteer",
      city: "Hyderabad",
      language: "English",
    });

    await VolunteerProfile.create([
      {
        name: "Ananya",
        email: "ananya@test.dev",
        phone: "9999999991",
        city: "Hyderabad",
        state: "Telangana",
        language: "English",
        gender: "Female",
        status: "Approved",
        isActive: true,
        roles: ["Follow-up"],
      },
      {
        name: "Bhavana",
        email: "bhavana@test.dev",
        phone: "9999999992",
        city: "Hyderabad",
        state: "Telangana",
        language: "English",
        gender: "Female",
        status: "Approved",
        isActive: true,
        roles: ["Follow-up"],
      },
    ]);

    const seeker = await Seeker.create({
      name: "Ravi Kumar",
      phone: "9876543210",
      city: "Hyderabad",
      addedBy: "Admin",
      preferredLanguage: "English",
      followUpStatus: "Practicing Weekly",
      gender: "Male",
    });

    const { POST, PATCH } = await import("@/app/api/yogi-seeker-followups/route");

    // 1. Ananya claims batch -> gets assignedAt timestamp
    mockSession = { id: String(volA._id), email: volA.email, name: volA.name, role: "Volunteer" };
    const claimRes = await POST(json("http://localhost/api/yogi-seeker-followups", "POST", {}));
    const claimJson = await claimRes.json();
    expect(claimRes.status).toBe(200);
    expect(claimJson.claimed).toBe(1);
    expect(claimJson.data[0].assignedAt).toBeTruthy();

    // 2. Ananya releases seeker -> unassigned, preserves status, records declinedByVolunteers
    const relRes = await PATCH(
      json("http://localhost/api/yogi-seeker-followups", "PATCH", {
        seekerId: String(seeker._id),
        action: "release",
        releaseReason: "Prefer same-gender follow-up",
      })
    );
    const relJson = await relRes.json();
    expect(relRes.status).toBe(200);
    expect(relJson.released).toBe(true);

    const refreshed = await Seeker.findById(seeker._id).lean();
    expect(refreshed.assignedVolunteer).toBe("");
    expect(refreshed.assignedAt).toBeUndefined();
    expect(refreshed.followUpStatus).toBe("Practicing Weekly");
    expect(refreshed.volunteerFollowUpCompletedAt).toBeUndefined();
    expect(refreshed.declinedByVolunteers).toContain("Ananya");
    expect(refreshed.releaseReason).toBe("Prefer same-gender follow-up");

    // 3. Ananya tries claiming again -> does NOT get the seeker she just released
    const reClaimA = await POST(json("http://localhost/api/yogi-seeker-followups", "POST", {}));
    const reClaimAJson = await reClaimA.json();
    expect(reClaimAJson.claimed).toBe(0);

    // 4. Bhavana claims -> receives the released seeker!
    mockSession = { id: String(volB._id), email: volB.email, name: volB.name, role: "Volunteer" };
    const claimB = await POST(json("http://localhost/api/yogi-seeker-followups", "POST", {}));
    const claimBJson = await claimB.json();
    expect(claimBJson.claimed).toBe(1);
    expect(String(claimBJson.data[0]._id)).toBe(String(seeker._id));
  });

  it("automatically de-assigns seekers assigned for 7+ days with no update, while keeping fresh or contacted ones", async () => {
    const vol = await User.create({
      name: "Meera",
      email: "meera@test.dev",
      password: "x",
      role: "Volunteer",
      city: "Hyderabad",
      language: "English",
    });

    await VolunteerProfile.create({
      name: "Meera",
      email: "meera@test.dev",
      phone: "9999999993",
      city: "Hyderabad",
      state: "Telangana",
      language: "English",
      gender: "Female",
      status: "Approved",
      isActive: true,
      roles: ["Follow-up"],
    });

    const now = Date.now();
    const eightDaysAgo = new Date(now - 8 * 24 * 60 * 60 * 1000);
    const fiveDaysAgo = new Date(now - 5 * 24 * 60 * 60 * 1000);
    const twoDaysAgo = new Date(now - 2 * 24 * 60 * 60 * 1000);

    const staleSeeker = await Seeker.create({
      name: "Stale Seeker",
      phone: "9000000001",
      city: "Hyderabad",
      addedBy: "Admin",
      assignedVolunteer: "Meera",
      assignedAt: eightDaysAgo,
      addedAt: eightDaysAgo,
    });

    const freshSeeker = await Seeker.create({
      name: "Fresh Seeker",
      phone: "9000000002",
      city: "Hyderabad",
      addedBy: "Admin",
      assignedVolunteer: "Meera",
      assignedAt: fiveDaysAgo,
      addedAt: fiveDaysAgo,
    });

    const recentlyContactedOldAssign = await Seeker.create({
      name: "Contacted Seeker",
      phone: "9000000003",
      city: "Hyderabad",
      addedBy: "Admin",
      assignedVolunteer: "Meera",
      assignedAt: eightDaysAgo,
      lastContactDate: twoDaysAgo,
      addedAt: eightDaysAgo,
    });

    const { GET } = await import("@/app/api/yogi-seeker-followups/route");
    mockSession = { id: String(vol._id), email: vol.email, name: vol.name, role: "Volunteer" };

    const res = await GET();
    const payload = await res.json();
    expect(res.status).toBe(200);

    const activeIds = (payload.data || []).map((s: any) => String(s._id));
    expect(activeIds).not.toContain(String(staleSeeker._id));
    expect(activeIds).toContain(String(freshSeeker._id));
    expect(activeIds).toContain(String(recentlyContactedOldAssign._id));

    const staleReloaded = await Seeker.findById(staleSeeker._id).lean();
    expect(staleReloaded.assignedVolunteer).toBe("");
    expect(staleReloaded.assignedAt).toBeUndefined();
  });
});
