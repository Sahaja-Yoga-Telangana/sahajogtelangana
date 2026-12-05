import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';

// The Authorization header of the "current request".
let authHeader: string | null = null;

vi.mock('next/headers', () => ({
  headers: () => new Headers(authHeader ? { authorization: authHeader } : {}),
  cookies: () => ({ get: () => undefined, getAll: () => [] }),
}));
// No browser cookie session in these tests; only the app's Bearer token.
vi.mock('next-auth', async (importOriginal) => ({
  ...(await importOriginal<typeof import('next-auth')>()),
  getServerSession: vi.fn(async () => null),
}));

let mongoServer: MongoMemoryServer;
let User: any;
let Contact: any;
let signMobileToken: typeof import('@/lib/auth').signMobileToken;

beforeAll(async () => {
  process.env.NEXTAUTH_SECRET = 'test-secret';
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URL = uri;
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  await mongoose.connect(uri);
  ({ User } = await import('@/models/User'));
  ({ Contact } = await import('@/models/Contact'));
  ({ signMobileToken } = await import('@/lib/auth'));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

let admin: any;

beforeEach(async () => {
  authHeader = null;
  await Promise.all([User.deleteMany({}), Contact.deleteMany({})]);
  admin = await User.create({ name: 'Admin', email: 'admin@test.dev', password: 'x', role: 'Admin' });
  await Contact.create({ name: 'Seeker', email: 's@test.dev', phoneNumber: '9999999999', message: 'Please call me back soon' });
});

const asApp = (user: any, role = user.role) => {
  authHeader = `Bearer ${signMobileToken({ id: String(user._id), email: user.email, name: user.name, role })}`;
};

async function getMessages() {
  const { GET } = await import('@/app/api/auth/admin/messages/route');
  return GET(new NextRequest('http://localhost/api/auth/admin/messages'));
}

describe('admin routes with the app sign-in token', () => {
  it('lets an admin read contact messages from the app (this route used to accept browser sign-in only)', async () => {
    asApp(admin);
    const res = await getMessages();
    expect(res.status).toBe(200);
    expect(await res.json()).toHaveLength(1);
  });

  it('refuses guests', async () => {
    expect((await getMessages()).status).toBe(403);
  });

  it('refuses a demoted admin whose token still says Admin', async () => {
    asApp(admin, 'Admin');
    await User.updateOne({ _id: admin._id }, { $set: { role: 'User' } });
    expect((await getMessages()).status).toBe(403);
  });

  it('accepts a newly promoted admin whose token still says User', async () => {
    const user = await User.create({ name: 'New', email: 'new@test.dev', password: 'x', role: 'Admin' });
    asApp(user, 'User');
    expect((await getMessages()).status).toBe(200);
  });

  it('refuses a token signed with the wrong secret', async () => {
    const jwt = (await import('jsonwebtoken')).default;
    authHeader = `Bearer ${jwt.sign({ id: String(admin._id), email: admin.email, role: 'Admin' }, 'supersecret')}`;
    expect((await getMessages()).status).toBe(403);
  });
});

describe('admin analytics endpoint', () => {
  it('returns the shared numbers to admins only', async () => {
    const { GET } = await import('@/app/api/auth/admin/analytics/route');
    expect((await GET()).status).toBe(403);
    asApp(admin);
    const res = await GET();
    expect(res.status).toBe(200);
    const { data } = await res.json();
    expect(data).toMatchObject({ totalSeekers: 0, conversionRate: 0 });
  });
});
