import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from "vitest";
import { MongoMemoryServer } from "mongodb-memory-server";
import mongoose from "mongoose";
import { NextRequest } from "next/server";
import fs from "fs";
import path from "path";

let authHeader: string | null = null;

vi.mock("next/headers", () => ({
  headers: () => new Headers(authHeader ? { authorization: authHeader } : {}),
  cookies: () => ({ get: () => undefined, getAll: () => [] }),
}));

vi.mock("next-auth", async (importOriginal) => ({
  ...(await importOriginal<typeof import("next-auth")>()),
  getServerSession: vi.fn(async () => null),
}));

let mongoServer: MongoMemoryServer;
let User: any;
let Resource: any;
let Bhajan: any;
let signMobileToken: typeof import("@/lib/auth").signMobileToken;

beforeAll(async () => {
  process.env.NEXTAUTH_SECRET = "test-secret";
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URL = uri;
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  await mongoose.connect(uri);
  ({ User } = await import("@/models/User"));
  ({ Resource } = await import("@/models/Resource"));
  ({ Bhajan } = await import("@/models/Bhajan"));
  ({ signMobileToken } = await import("@/lib/auth"));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  authHeader = null;
  await Promise.all([User.deleteMany({}), Resource.deleteMany({}), Bhajan.deleteMany({})]);
});

describe("Resources & Bhajans API", () => {
  it("excludes sensitive/design files from resources-seed.json and preserves Drive links", () => {
    const seedPath = path.join(process.cwd(), "src/data/resources-seed.json");
    const items = JSON.parse(fs.readFileSync(seedPath, "utf8"));
    expect(items.length).toBeGreaterThan(100);
    const names = items.map((i: any) => i.title.toLowerCase());
    expect(names.some((n: string) => n.includes("duilio passport"))).toBe(false);
    expect(names.some((n: string) => n.includes("document from jo"))).toBe(false);
    expect(items.some((i: any) => /\.(cdr|psd|ttf|crdownload|txt)$/i.test(i.title))).toBe(false);
  });

  it("auto-seeds and searches resources via GET /api/resources", async () => {
    const { GET } = await import("@/app/api/resources/route");
    const allRes = await GET(new NextRequest("http://localhost/api/resources"));
    expect(allRes.status).toBe(200);
    const allJson = await allRes.json();
    expect(allJson.totalCount).toBeGreaterThan(100);
    expect(allJson.data.length).toBeGreaterThanOrEqual(8);

    const searchRes = await GET(new NextRequest("http://localhost/api/resources?q=foot%20soak"));
    const searchJson = await searchRes.json();
    expect(searchJson.totalCount).toBeGreaterThanOrEqual(1);
    const allMatchedItems = searchJson.data.flatMap((c: any) => c.items);
    expect(allMatchedItems.some((i: any) => /foot soak/i.test(i.title))).toBe(true);
  });

  it("allows Admins to add and soft-delete resources, while refusing non-admins", async () => {
    const admin = await User.create({ name: "Admin", email: "admin@test.dev", password: "x", role: "Admin" });
    const yogi = await User.create({ name: "Yogi", email: "yogi@test.dev", password: "x", role: "Yogi" });

    const { POST, DELETE } = await import("@/app/api/auth/admin/resources/route");

    authHeader = `Bearer ${signMobileToken({ id: String(yogi._id), email: yogi.email, name: yogi.name, role: "Yogi" })}`;
    const forbidden = await POST(
      new NextRequest("http://localhost/api/auth/admin/resources", {
        method: "POST",
        body: JSON.stringify({ title: "Unauthorized doc", url: "https://example.com/a.pdf", category: "books-works" }),
      })
    );
    expect(forbidden.status).toBe(403);

    authHeader = `Bearer ${signMobileToken({ id: String(admin._id), email: admin.email, name: admin.name, role: "Admin" })}`;
    const createdRes = await POST(
      new NextRequest("http://localhost/api/auth/admin/resources", {
        method: "POST",
        body: JSON.stringify({
          title: "Custom Sahaja Booklet",
          description: "Telangana handout",
          url: "https://drive.google.com/file/d/custom12345/view",
          category: "introduction-seekers",
          type: "pdf",
          language: "English",
        }),
      })
    );
    expect(createdRes.status).toBe(201);
    const createdJson = await createdRes.json();
    expect(createdJson.item.title).toBe("Custom Sahaja Booklet");

    const delRes = await DELETE(
      new NextRequest(`http://localhost/api/auth/admin/resources?id=${createdJson.item.id}`, {
        method: "DELETE",
      })
    );
    expect(delRes.status).toBe(200);
    const found = await Resource.findById(createdJson.item.id).lean();
    expect(found.isActive).toBe(false);
  });

  it("serves bhajan list, transliterated search, and full detail + related book versions", async () => {
    const { GET: listBhajans } = await import("@/app/api/bhajans/route");
    const { GET: getBhajanDetail } = await import("@/app/api/bhajans/[id]/route");

    const listRes = await listBhajans(new NextRequest("http://localhost/api/bhajans?book=nm&limit=10"));
    expect(listRes.status).toBe(200);
    const listJson = await listRes.json();
    expect(listJson.books.length).toBe(6);
    expect(listJson.items.length).toBe(10);
    expect(listJson.total).toBe(271);

    // Custom added bhajan is searchable in Devanagari & transliterated Latin and listed in More Bhajans
    const sohneRes = await listBhajans(new NextRequest("http://localhost/api/bhajans?q=sohne%20lagde&limit=10"));
    const sohneJson = await sohneRes.json();
    expect(sohneJson.items.length).toBeGreaterThanOrEqual(1);
    expect(sohneJson.items[0].songKey).toBe("extra-0");
    expect(sohneJson.items[0].title).toContain("सोहणे लगदे");

    const scRes = await listBhajans(new NextRequest("http://localhost/api/bhajans?book=sc&limit=10"));
    expect(scRes.status).toBe(200);
    const scJson = await scRes.json();
    expect(scJson.total).toBe(346);
    expect(scJson.items[0].hasLyrics).toBe(true);

    // Search using transliterated Latin query matching Devanagari bhajan
    const searchRes = await listBhajans(new NextRequest("http://localhost/api/bhajans?q=pranams&limit=10"));
    const searchJson = await searchRes.json();
    expect(searchJson.items.length).toBeGreaterThanOrEqual(1);
    expect(searchJson.items[0].title.toLowerCase()).toContain("pranam");

    // Partial first-word search ("Awa", "Awaaz", "Awaaz Uthayenge") ranks title matches at the very top
    for (const q of ["Awa", "Awaaz", "Awaaz Uthayenge"]) {
      const awaRes = await listBhajans(new NextRequest(`http://localhost/api/bhajans?q=${encodeURIComponent(q)}&limit=10`));
      const awaJson = await awaRes.json();
      expect(awaJson.items.length).toBeGreaterThanOrEqual(1);
      const topKeys = awaJson.items.slice(0, 6).map((i: any) => i.songKey);
      expect(topKeys).toContain("nm-52");
      expect(topKeys).toContain("sc-148");
    }

    const awaazExactRes = await listBhajans(new NextRequest("http://localhost/api/bhajans?q=Awaaz&limit=10"));
    const awaazExactJson = await awaazExactRes.json();
    expect(awaazExactJson.items[0].songKey).toBe("nm-52");
    expect(awaazExactJson.total).toBeLessThan(60);

    // Multi-word transliterated search ("Tumhi ho", "Hamko") puts title matches at the very top without 700 unrelated songs
    const hamkoRes = await listBhajans(new NextRequest("http://localhost/api/bhajans?q=Hamko&limit=10"));
    const hamkoJson = await hamkoRes.json();
    expect(hamkoJson.items[0].title).toMatch(/हमको|Hamko/i);

    const sabkoRes = await listBhajans(new NextRequest("http://localhost/api/bhajans?q=Sabko&limit=10"));
    const sabkoJson = await sabkoRes.json();
    expect(sabkoJson.items[0].title).toMatch(/सबको|Sabko/i);

    const firstKey = listJson.items[0].songKey;
    const detailRes = await getBhajanDetail(
      new NextRequest(`http://localhost/api/bhajans/${firstKey}`),
      { params: { id: firstKey } }
    );
    expect(detailRes.status).toBe(200);
    const detailJson = await detailRes.json();
    expect(detailJson.bhajan.songKey).toBe(firstKey);
    expect(detailJson.bhajan.lyrics.length).toBeGreaterThan(20);
    expect(Array.isArray(detailJson.relatedVersions)).toBe(true);

    // mode=index serves full catalog + lyrics in one cacheable response for instant mobile search
    const indexRes = await listBhajans(new NextRequest("http://localhost/api/bhajans?mode=index"));
    expect(indexRes.status).toBe(200);
    expect(indexRes.headers.get("Cache-Control")).toContain("s-maxage=86400");
    const indexJson = await indexRes.json();
    expect(indexJson.total).toBeGreaterThan(1700);
    expect(indexJson.items.length).toBe(indexJson.total);
    expect(typeof indexJson.items[0].lyrics).toBe("string");
  }, 20000);
});
