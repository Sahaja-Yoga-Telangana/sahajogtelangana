import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";

vi.mock("@/config/mail", () => ({
  sendAdminNotification: vi.fn(async () => "mock-msg-id"),
}));

let mongoServer: MongoMemoryServer;
let DeletionRequest: any;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URL = uri;
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  await mongoose.connect(uri);
  ({ DeletionRequest } = await import("@/models/DeletionRequest"));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  await DeletionRequest.deleteMany({});
});

describe("Google Play Account & Data Deletion compliance", () => {
  it("robots rules allow /delete-account, /delete-data, and /privacy-policy", async () => {
    const robots = (await import("@/app/robots")).default;
    const output = robots();
    const rules = Array.isArray(output.rules) ? output.rules : [output.rules];
    for (const rule of rules) {
      const disallow = Array.isArray(rule.disallow)
        ? rule.disallow
        : rule.disallow
        ? [rule.disallow]
        : [];
      expect(disallow).not.toContain("/delete-account");
      expect(disallow).not.toContain("/delete-data");
      expect(disallow).not.toContain("/privacy-policy");
    }
  });

  it("delete-account and delete-data metadata & view reference Sadhak and Pranav Vallabhaneni", async () => {
    const { metadata: accountMeta } = await import("@/app/delete-account/page");
    const { metadata: dataMeta } = await import("@/app/delete-data/page");

    for (const meta of [accountMeta, dataMeta]) {
      expect(String(meta.title)).toContain("Sadhak");
      expect(String(meta.title)).toContain("Pranav Vallabhaneni");
      expect(String(meta.description)).toContain("org.sahajayoga.telangana");
    }

    const viewSrc = fs.readFileSync(
      path.join(process.cwd(), "src/components/AccountDataDeletionView.tsx"),
      "utf8"
    );
    expect(viewSrc).toContain("Sadhak");
    expect(viewSrc).toContain("Pranav Vallabhaneni");
    expect(viewSrc).toContain("Sahaja Yoga Telangana Trust");
    expect(viewSrc).toContain("org.sahajayoga.telangana");
  });

  it("POST /api/delete-account validates input and stores account and partial data deletion requests", async () => {
    const { POST } = await import("@/app/api/delete-account/route");

    const invalidRes = await POST(
      new NextRequest("http://localhost:3000/api/delete-account", {
        method: "POST",
        body: JSON.stringify({ requestType: "data", name: "Test Yogi", contact: "test@example.com", dataCategories: [] }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(invalidRes.status).toBe(400);

    const accountRes = await POST(
      new NextRequest("http://localhost:3000/api/delete-account", {
        method: "POST",
        body: JSON.stringify({
          requestType: "account",
          name: "Test Yogi",
          contact: "+919876543210",
          reason: "Testing deletion request flow",
        }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(accountRes.status).toBe(201);
    const accountJson = await accountRes.json();
    expect(accountJson.ok).toBe(true);
    expect(accountJson.ticketId).toMatch(/^DEL-/);

    const dataRes = await POST(
      new NextRequest("http://localhost:3000/api/delete-account", {
        method: "POST",
        body: JSON.stringify({
          requestType: "data",
          name: "Partial Yogi",
          contact: "partial@example.com",
          dataCategories: ["Event Registrations & Attendance Records"],
        }),
        headers: { "content-type": "application/json" },
      })
    );
    expect(dataRes.status).toBe(201);

    const stored = await DeletionRequest.find().lean();
    expect(stored).toHaveLength(2);
  });
});
