import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';

let mockSession: { id: string; email: string; name?: string; role: string } | null = null;

vi.mock('@/lib/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth');
  return { ...actual, getSessionFromRequest: vi.fn(async () => mockSession) };
});

let mongoServer: MongoMemoryServer;
let User: any;
let Seeker: any;

beforeAll(async () => {
  process.env.NEXTAUTH_SECRET = 'test-secret';
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URL = uri;
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  await mongoose.connect(uri);
  ({ User } = await import('@/models/User'));
  ({ Seeker } = await import('@/models/Seeker'));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  mockSession = null;
  await Promise.all([User.deleteMany({}), Seeker.deleteMany({})]);
});

const json = (url: string, method: string, body: unknown) =>
  new NextRequest(url, { method, body: JSON.stringify(body), headers: { 'Content-Type': 'application/json' } });

describe('app sign-up details', () => {
  it('stores city, language and experience given at sign-up', async () => {
    const { POST } = await import('@/app/api/auth/mobile-register/route');
    const res = await POST(
      json('http://localhost/api/auth/mobile-register', 'POST', {
        name: 'New Yogi', email: 'New@Test.dev', password: 'secret12', password_confirmation: 'secret12',
        city: 'Hyderabad', language: 'Telugu', meditationExperienceLevel: '1 to 5 years',
      }),
    );
    expect(res.status).toBe(200);
    const user = await User.findOne({ email: 'new@test.dev' }).lean();
    expect(user).toMatchObject({ city: 'Hyderabad', language: 'Telugu', meditationExperienceLevel: '1 to 5 years', role: 'User' });
  });

  it('still lets people sign up without the optional details', async () => {
    const { POST } = await import('@/app/api/auth/mobile-register/route');
    const res = await POST(
      json('http://localhost/api/auth/mobile-register', 'POST', {
        name: 'Plain', email: 'plain@test.dev', password: 'secret12', password_confirmation: 'secret12',
      }),
    );
    expect(res.status).toBe(200);
  });
});

describe('profile update (/api/me)', () => {
  it('never returns the password hash, and keeps details the caller did not send', async () => {
    const user = await User.create({ name: 'Asha', email: 'a@test.dev', password: 'HASH', role: 'User', language: 'Telugu' });
    mockSession = { id: String(user._id), email: 'a@test.dev', role: 'User' };
    const { PATCH } = await import('@/app/api/me/route');
    const res = await PATCH(json('http://localhost/api/me', 'PATCH', { name: 'Asha', city: 'Warangal' }));
    const body = await res.json();
    expect(res.status).toBe(200);
    expect(body.data.password).toBeUndefined();
    expect(body.data).toMatchObject({ city: 'Warangal', language: 'Telugu' });
  });

  it('allows any age to apply for Yuva while requiring Admin approval or Peer Vouch for isYuvaShakti access', async () => {
    const now = new Date();
    const y20 = `${now.getUTCFullYear() - 20}-01-15`;
    const y35 = `${now.getUTCFullYear() - 35}-01-15`;
    const y12 = `${now.getUTCFullYear() - 12}-01-01`;
    const y28 = `${now.getUTCFullYear() - 28}-01-01`;
    const y11 = `${now.getUTCFullYear() - 11}-12-31`;
    const y29 = `${now.getUTCFullYear() - 29}-01-01`;

    const { isYuvaAge } = await import('@/lib/yuva');
    expect(isYuvaAge(y12, now)).toBe(true);
    expect(isYuvaAge(y28, now)).toBe(true);
    expect(isYuvaAge(y11, now)).toBe(true);
    expect(isYuvaAge(y29, now)).toBe(true);

    const { POST: mobileRegister } = await import('@/app/api/auth/mobile-register/route');
    const regRes = await mobileRegister(
      json('http://localhost/api/auth/mobile-register', 'POST', {
        name: 'Yuva Register',
        email: 'yuva20@test.dev',
        password: 'password123',
        password_confirmation: 'password123',
        city: 'Hyderabad',
        dateOfBirth: y20,
      }),
    );
    expect(regRes.status).toBe(200);
    const regBody = await regRes.json();
    expect(regBody.user.isYuvaByAge).toBe(true);
    expect(regBody.user.isYuvaShakti).toBe(false);
    expect(regBody.user.dateOfBirth).toBe(y20);

    const { PATCH, GET } = await import('@/app/api/me/route');
    mockSession = { id: regBody.user.id, email: 'yuva20@test.dev', role: 'User' };
    // Switching DOB to age 35 keeps form eligibility (no age limit) without granting Mentorship access
    const patchOlder = await PATCH(json('http://localhost/api/me', 'PATCH', {
      name: 'Yuva Register',
      city: 'Hyderabad',
      dateOfBirth: y35,
    }));
    const olderBody = await patchOlder.json();
    expect(patchOlder.status).toBe(200);
    expect(olderBody.data.isYuvaShakti).toBe(false);
    expect(olderBody.data.isYuvaByAge).toBe(true);

    // Invalid DOB rejected cleanly
    const badDob = await PATCH(json('http://localhost/api/me', 'PATCH', {
      name: 'Yuva Register',
      city: 'Hyderabad',
      dateOfBirth: '99/99/2020',
    }));
    expect(badDob.status).toBe(400);

    // Switching DOB back into 12-28 restores form eligibility (still requires approval/vouch for Mentorship access)
    const patchBack = await PATCH(json('http://localhost/api/me', 'PATCH', {
      name: 'Yuva Register',
      city: 'Hyderabad',
      dateOfBirth: y12,
    }));
    const backBody = await patchBack.json();
    expect(backBody.data.isYuvaByAge).toBe(true);
    expect(backBody.data.isYuvaShakti).toBe(false);

    const getRes = await GET(new NextRequest('http://localhost/api/me'));
    const getBody = await getRes.json();
    expect(getBody.data.dateOfBirth).toBe(y12);
    expect(getBody.data.isYuvaByAge).toBe(true);
    expect(getBody.data.isYuvaShakti).toBe(false);
  });
});

describe('adding seekers', () => {
  const seekers = [{ name: 'Seeker One', city: 'Hyderabad', phone: '9000000001' }];

  for (const role of ['User', 'Yogi', 'Volunteer']) {
    it(`is allowed for a signed-in ${role}`, async () => {
      const user = await User.create({ name: role, email: `${role.toLowerCase()}@test.dev`, password: 'x', role });
      mockSession = { id: String(user._id), email: user.email, role };
      const { POST } = await import('@/app/api/auth/add-seeker/route');
      const res = await POST(json('http://localhost/api/auth/add-seeker', 'POST', seekers));
      expect(res.status).toBe(201);
      expect(await Seeker.countDocuments()).toBe(1);
    });
  }

  it('is refused for guests', async () => {
    const { POST } = await import('@/app/api/auth/add-seeker/route');
    const res = await POST(json('http://localhost/api/auth/add-seeker', 'POST', seekers));
    expect(res.status).toBe(401);
  });
});

describe('sheet scanning (/api/ocr)', () => {
  it('refuses guests, so strangers cannot spend the AI quota', async () => {
    const { POST } = await import('@/app/api/ocr/route');
    const res = await POST(json('http://localhost/api/ocr', 'POST', { image: 'data:image/jpeg;base64,AAAA' }));
    expect(res.status).toBe(401);
  });

  it('refuses files too large for the server with a clear message', async () => {
    mockSession = { id: '000000000000000000000001', email: 'u@test.dev', role: 'User' };
    const { POST } = await import('@/app/api/ocr/route');
    const res = await POST(json('http://localhost/api/ocr', 'POST', { image: 'data:image/jpeg;base64,' + 'A'.repeat(4_500_000) }));
    expect(res.status).toBe(413);
  });

  it('extracts seekers cleanly from Android multiline-wrapped base64 data URIs', async () => {
    mockSession = { id: '000000000000000000000001', email: 'u@test.dev', role: 'User' };
    const prevKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    let sentInlineData = '';
    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (_url, init) => {
      const body = JSON.parse(String(init?.body || '{}'));
      sentInlineData = body?.contents?.[0]?.parts?.[1]?.inlineData?.data || '';
      expect(body?.generationConfig?.responseMimeType).toBe('application/json');
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: JSON.stringify([
                      { name: 'Ramesh Reddy', phone: '+91 98765 43210', city: 'Hyderabad', preferredLanguage: 'Telugu' },
                    ]),
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    try {
      const { POST } = await import('@/app/api/ocr/route');
      const res = await POST(
        json('http://localhost/api/ocr', 'POST', {
          image: 'data:image/jpeg;base64,AAAA\nBBBB\r\nCCCC',
          fileType: 'image',
        })
      );
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(sentInlineData).toBe('AAAABBBBCCCC');
      expect(data.data).toHaveLength(1);
      expect(data.data[0].name).toBe('Ramesh Reddy');
      expect(data.data[0].phone).toBe('9876543210');
    } finally {
      fetchSpy.mockRestore();
      if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prevKey;
    }
  });

  it('escalates to gemini-pro-latest when Flash returns empty and recovers truncated JSON rows', async () => {
    mockSession = { id: '000000000000000000000001', email: 'u@test.dev', role: 'User' };
    const prevKey = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = 'test-gemini-key';
    const calledUrls: string[] = [];

    const fetchSpy = vi.spyOn(globalThis, 'fetch').mockImplementation(async (url) => {
      const urlStr = String(url);
      calledUrls.push(urlStr);
      if (urlStr.includes('gemini-3.8-flash')) {
        return new Response(
          JSON.stringify({ candidates: [{ content: { parts: [{ text: '[]' }] } }] }),
          { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
      }
      return new Response(
        JSON.stringify({
          candidates: [
            {
              content: {
                parts: [
                  {
                    text: '[{"name":"Lakshmi Devi","phone":"9988776655","city":"Warangal"},{"name":"Half Cut',
                  },
                ],
              },
            },
          ],
        }),
        { status: 200, headers: { 'Content-Type': 'application/json' } }
      );
    });

    try {
      const { POST } = await import('@/app/api/ocr/route');
      const res = await POST(json('http://localhost/api/ocr', 'POST', { image: 'data:image/jpeg;base64,AAAA', fileType: 'image' }));
      const data = await res.json();
      expect(res.status).toBe(200);
      expect(calledUrls.some((u) => u.includes('gemini-pro-latest'))).toBe(true);
      expect(data.data).toHaveLength(1);
      expect(data.data[0].name).toBe('Lakshmi Devi');
      expect(data.data[0].phone).toBe('9988776655');
    } finally {
      fetchSpy.mockRestore();
      if (prevKey === undefined) delete process.env.GEMINI_API_KEY;
      else process.env.GEMINI_API_KEY = prevKey;
    }
  });
});
