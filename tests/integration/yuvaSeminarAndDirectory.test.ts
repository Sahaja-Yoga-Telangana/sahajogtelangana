import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { NextRequest } from 'next/server';
import { User } from '@/models/User';
import { VolunteerProfile } from '@/models/VolunteerProfile';
import { YuvaApplication } from '@/models/YuvaApplication';
import { YuvaProfile } from '@/models/YuvaProfile';

vi.mock('@/database/mongo.config', () => ({
  connect: vi.fn(async () => mongoose.connection),
}));

vi.mock('@/config/mail', () => ({
  sendAdminNotification: vi.fn(async () => true),
}));

let mockSession: any = null;
let mockAdminSession: any = null;

vi.mock('@/lib/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth');
  return {
    ...actual,
    getSessionFromRequest: vi.fn(async () => mockSession),
    requireAdminSession: vi.fn(async () => mockAdminSession),
    getRequiredSession: vi.fn(async () => (mockSession ? { user: mockSession } : mockAdminSession)),
  };
});

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  process.env.NEXTAUTH_SECRET = process.env.NEXTAUTH_SECRET || 'test-secret-for-vitest';
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  vi.useRealTimers();
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  vi.useRealTimers();
  mockSession = null;
  mockAdminSession = null;
  const cols = mongoose.connection.collections;
  await Promise.all(Object.values(cols).map((col) => col.deleteMany({})));
});

describe('Yuva Seminar form + Volunteer/Yuva Shakti auto-onboarding + Yuva Connect search', () => {
  it('grants Volunteer + Yuva Shakti on /api/yuva-seminar, lets user finish Create Account, and appears in Yuva Connect', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2027-01-02T10:30:00.000+05:30'));

    const { POST: submitSeminar, GET: getSeminarStatus } = await import('@/app/api/yuva-seminar/route');
    const { POST: mobileRegister } = await import('@/app/api/auth/mobile-register/route');
    const { GET: searchDirectory } = await import('@/app/api/yuva-shakti/route');
    const { POST: createRequest, GET: listRequests } = await import('@/app/api/mentorship-requests/route');

    const statusRes = await getSeminarStatus();
    expect(statusRes.status).toBe(200);
    const statusJson = await statusRes.json();
    expect(statusJson.windowActive).toBe(true);

    const seminarRes = await submitSeminar(
      new NextRequest('http://localhost:3000/api/yuva-seminar', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Ananya Deshmukh',
          email: 'Ananya.Seminar@example.com',
          phone: '+91 98765 11223',
          city: 'Hyderabad',
          center: 'Madhapur Center',
          dateOfBirth: '2001-06-15',
          interests: 'Tabla, BTech Software Engineering, Event Support',
        }),
      })
    );
    expect(seminarRes.status).toBe(201);
    const seminarJson = await seminarRes.json();
    expect(seminarJson.autoApproved).toBe(true);

    const createdUser = (await User.findOne({ email: 'ananya.seminar@example.com' }).lean()) as any;
    expect(createdUser).toBeTruthy();
    expect(createdUser.role).toBe('Volunteer');
    expect(createdUser.isYuvaShakti).toBe(true);
    expect(createdUser.seminarPreRegistered).toBe(true);

    const volunteerProf = (await VolunteerProfile.findOne({ email: 'ananya.seminar@example.com' }).lean()) as any;
    expect(volunteerProf).toBeTruthy();
    expect(volunteerProf.isActive).toBe(true);
    expect(volunteerProf.roles).toEqual(expect.arrayContaining(['Follow-up', 'Events', 'Music', 'Digital Support']));

    const yuvaProf = (await YuvaProfile.findOne({ userId: createdUser._id }).lean()) as any;
    expect(yuvaProf).toBeTruthy();
    expect(yuvaProf.isPublic).toBe(true);
    expect(yuvaProf.skills).toEqual(expect.arrayContaining(['Tabla', 'Tech / IT', 'Event Support']));

    const yuvaApp = (await YuvaApplication.findOne({ userId: createdUser._id }).lean()) as any;
    expect(yuvaApp?.status).toBe('Approved');

    // Now simulate Ananya installing the app and tapping Create Account (mobile-register) with the same email
    const regRes = await mobileRegister(
      new NextRequest('http://localhost:3000/api/auth/mobile-register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Ananya Deshmukh',
          email: 'ananya.seminar@example.com',
          password: 'Password123',
          password_confirmation: 'Password123',
          city: 'Hyderabad',
          language: 'Telugu, English',
          meditationExperienceLevel: 'Regular (1-3 years)',
        }),
      })
    );
    expect(regRes.status).toBe(200);
    const regJson = await regRes.json();
    expect(regJson.success).toBe(true);
    expect(regJson.token).toBeTruthy();
    expect(regJson.user.role).toBe('Volunteer');
    expect(regJson.user.isYuvaShakti).toBe(true);

    // Second registration attempt with the same email must now fail with 409
    const dupRegRes = await mobileRegister(
      new NextRequest('http://localhost:3000/api/auth/mobile-register', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Ananya Deshmukh',
          email: 'ananya.seminar@example.com',
          password: 'Password123',
          password_confirmation: 'Password123',
          city: 'Hyderabad',
        }),
      })
    );
    expect(dupRegRes.status).toBe(409);

    // Also simulate Admin-enabled Yuvas (Pranav & Vedant) without prior YuvaProfile docs
    const requester = await User.create({
      name: 'Manish Yogi',
      email: 'manish@example.com',
      role: 'Admin',
      city: 'Raipur',
      isYuvaShakti: true,
    });
    const pranav = await User.create({
      name: 'Pranav Vallabhaneni',
      email: 'pranav@example.com',
      role: 'User',
      city: 'Hyderabad',
      language: 'Telugu, English',
      isYuvaShakti: true,
    });

    mockSession = { id: String(requester._id), email: requester.email, name: requester.name, role: 'Admin', isYuvaShakti: true };

    const pranavSearchRes = await searchDirectory(
      new NextRequest('http://localhost:3000/api/yuva-shakti?searchOnly=1&q=Pranav')
    );
    expect(pranavSearchRes.status).toBe(200);
    const pranavSearchJson = await pranavSearchRes.json();
    expect(pranavSearchJson.items.length).toBe(1);
    expect(pranavSearchJson.items[0].fullName).toBe('Pranav Vallabhaneni');
    expect(pranavSearchJson.items[0].username).toBeTruthy();

    // Verify Ananya also appears in Yuva Connect search and can receive a guidance request
    const ananyaSearchRes = await searchDirectory(
      new NextRequest('http://localhost:3000/api/yuva-shakti?searchOnly=1&q=Ananya')
    );
    expect(ananyaSearchRes.status).toBe(200);
    const ananyaSearchJson = await ananyaSearchRes.json();
    expect(ananyaSearchJson.items[0].fullName).toBe('Ananya Deshmukh');

    const reqRes = await createRequest(
      new NextRequest('http://localhost:3000/api/mentorship-requests', {
        method: 'POST',
        body: JSON.stringify({
          mentorUsername: pranavSearchJson.items[0].username,
          topic: 'Tabla & Youth Outreach',
          message: 'Looking forward to connecting.',
        }),
      })
    );
    expect(reqRes.status).toBe(201);

    // Check Pranav's incoming requests list returns requester's full counterpart fields
    mockSession = { id: String(pranav._id), email: pranav.email, name: pranav.name, role: 'User', isYuvaShakti: true };
    const listRes = await listRequests(new NextRequest('http://localhost:3000/api/mentorship-requests'));
    expect(listRes.status).toBe(200);
    const listJson = await listRes.json();
    expect(listJson.incoming).toHaveLength(1);
    expect(listJson.incoming[0].counterpart.fullName).toBe('Manish Yogi');
    expect(listJson.incoming[0].counterpart.city).toBe('Raipur');
  });

  it('syncs Admin users with isYuvaShakti=false into Yuva Connect search because Admin grants Yuva access', async () => {
    const { GET: searchDirectory } = await import('@/app/api/yuva-shakti/route');
    const adminYuva = await User.create({
      name: 'Pranav Admin',
      email: 'arceus.test@example.com',
      role: 'Admin',
      city: 'Hyderabad',
      language: 'English',
      isYuvaShakti: false,
    });

    mockSession = { id: String(adminYuva._id), email: adminYuva.email, name: adminYuva.name, role: 'Admin', isYuvaShakti: false };
    const res = await searchDirectory(
      new NextRequest('http://localhost:3000/api/yuva-shakti?searchOnly=1&q=Pranav')
    );
    expect(res.status).toBe(200);
    const json = await res.json();
    expect(json.items).toHaveLength(1);
    expect(json.items[0].fullName).toBe('Pranav Admin');
    expect(json.items[0].username).toBeTruthy();
  });
});
