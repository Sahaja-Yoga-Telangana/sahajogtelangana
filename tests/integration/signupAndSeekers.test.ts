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
});
