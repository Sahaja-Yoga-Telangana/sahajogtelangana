import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import { NextRequest } from 'next/server';
import * as XLSX from 'xlsx';
import { User } from '@/models/User';
import { Event } from '@/models/Event';
import { EventRequest } from '@/models/EventRequest';
import { EventRegistration } from '@/models/EventRegistration';
import { Seeker } from '@/models/Seeker';
import { VolunteerProfile } from '@/models/VolunteerProfile';
import { YUVA_APPLICATION_QUESTIONS } from '@/data/yuva-application';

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
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  mockSession = null;
  mockAdminSession = null;
  const cols = mongoose.connection.collections;
  await Promise.all(Object.values(cols).map((col) => col.deleteMany({})));
});

describe('Yuva gating, open-ended applications, peer vouches, event seekers & Excel export', () => {
  it('blocks non-Yuva users/volunteers (403) and grants independent isYuvaShakti via full application or peer vouch', async () => {
    const nowYear = new Date().getUTCFullYear();
    const dummyVolunteer = await User.create({
      name: 'Vikram Volunteer',
      email: 'vikram@example.com',
      role: 'Volunteer',
      city: 'Hyderabad',
      dateOfBirth: new Date(`${nowYear - 22}-05-10T00:00:00Z`),
      isYuvaShakti: false,
    });
    const peerUser = await User.create({
      name: 'Neha Seeker',
      email: 'neha@example.com',
      role: 'User',
      city: 'Pune',
      dateOfBirth: new Date(`${nowYear - 21}-08-15T00:00:00Z`),
      isYuvaShakti: false,
    });
    const olderUser = await User.create({
      name: 'Ramesh Elder',
      email: 'ramesh@example.com',
      role: 'User',
      city: 'Hyderabad',
      dateOfBirth: new Date(`${nowYear - 35}-03-20T00:00:00Z`),
      isYuvaShakti: false,
    });
    const adminUser = await User.create({
      name: 'Admin Coordinator',
      email: 'admin@example.com',
      role: 'Admin',
      city: 'Hyderabad',
      isYuvaShakti: false,
    });

    const { GET: getProfile } = await import('@/app/api/yuva-profile/route');
    const { GET: getDir } = await import('@/app/api/yuva-shakti/route');
    const { POST: submitApp } = await import('@/app/api/yuva-applications/route');
    const { PATCH: reviewApp } = await import('@/app/api/auth/admin/yuva-applications/route');
    const { POST: createInvite } = await import('@/app/api/yuva-invites/route');
    const { POST: redeemInvite } = await import('@/app/api/yuva-invites/[token]/route');

    // Admins always have Yuva/Mentorship access regardless of age or isYuvaShakti flag
    mockSession = { id: String(adminUser._id), email: 'admin@example.com', role: 'Admin' };
    expect((await getProfile(new NextRequest('http://localhost:3000/api/yuva-profile'))).status).toBe(200);

    // Any age user (even >28) can apply with full thoughtful answers -> stays Pending until Admin approval
    mockSession = { id: String(olderUser._id), email: 'ramesh@example.com', role: 'User' };
    const partialElderRes = await submitApp(
      new NextRequest('http://localhost:3000/api/yuva-applications', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Ramesh Elder',
          city: 'Hyderabad',
          answers: {},
        }),
      })
    );
    expect(partialElderRes.status).toBe(400);

    // Age 12-28 user without approval/vouch still cannot access Yuva profile or directory yet
    mockSession = { id: String(dummyVolunteer._id), email: 'vikram@example.com', role: 'Volunteer' };
    expect((await getProfile(new NextRequest('http://localhost:3000/api/yuva-profile'))).status).toBe(403);
    expect((await getDir(new NextRequest('http://localhost:3000/api/yuva-shakti?searchOnly=1&q=Tabla'))).status).toBe(403);

    // Partial/short answers rejected (400)
    const partialRes = await submitApp(
      new NextRequest('http://localhost:3000/api/yuva-applications', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Vikram Volunteer',
          city: 'Hyderabad',
          answers: { [YUVA_APPLICATION_QUESTIONS[0].id]: 'Too short' },
        }),
      })
    );
    expect(partialRes.status).toBe(400);

    // Full thoughtful answers accepted -> stays Pending until Admin approves (or Peer Vouch used)
    const fullAnswers: Record<string, string> = {};
    for (const q of YUVA_APPLICATION_QUESTIONS) {
      fullAnswers[q.id] = 'Participating in weekly programs, supporting arrangements and learning Sahaja Yoga daily.';
    }
    const submitRes = await submitApp(
      new NextRequest('http://localhost:3000/api/yuva-applications', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Vikram Volunteer',
          city: 'Hyderabad',
          center: 'Madhapur Center',
          whatsappNumber: '+91 9876543211',
          answers: fullAnswers,
        }),
      })
    );
    expect(submitRes.status).toBe(201);
    const submitBody = await submitRes.json();
    expect(submitBody.application.status).toBe('Pending');
    const appId = submitBody.application.id;
    expect((await getProfile(new NextRequest('http://localhost:3000/api/yuva-profile'))).status).toBe(403);

    // Admin approves application -> grants isYuvaShakti independently
    mockAdminSession = { user: { id: 'admin1', email: 'admin@example.com', role: 'Admin' } };
    const approveRes = await reviewApp(
      new NextRequest('http://localhost:3000/api/auth/admin/yuva-applications', {
        method: 'PATCH',
        body: JSON.stringify({ applicationId: appId, action: 'approve' }),
      })
    );
    expect(approveRes.status).toBe(200);

    // Vikram can now access Yuva profile & create a vouch code for Neha
    expect((await getProfile(new NextRequest('http://localhost:3000/api/yuva-profile'))).status).toBe(200);
    const inviteRes = await createInvite(
      new NextRequest('http://localhost:3000/api/yuva-invites', { method: 'POST' })
    );
    expect(inviteRes.status).toBe(201);
    const { vouchCode } = await inviteRes.json();

    // Neha redeems vouch code -> gets isYuvaShakti=true while role stays 'User' (NOT Volunteer!)
    mockSession = { id: String(peerUser._id), email: 'neha@example.com', role: 'User' };
    const redeemRes = await redeemInvite(
      new NextRequest(`http://localhost:3000/api/yuva-invites/${vouchCode}`, { method: 'POST' }),
      { params: { token: vouchCode } }
    );
    expect(redeemRes.status).toBe(200);

    const updatedNeha = (await User.findById(peerUser._id).lean()) as any;
    expect(updatedNeha.isYuvaShakti).toBe(true);
    expect(updatedNeha.role).toBe('User');
  });

  it('claims event-specific seekers and lets event requester download Excel export of seekers + registrations', async () => {
    const volUser = await User.create({
      name: 'Priya Volunteer',
      email: 'priya.vol@example.com',
      role: 'Volunteer',
      city: 'Hyderabad',
    });
    await VolunteerProfile.create({
      name: 'Priya Volunteer',
      email: 'priya.vol@example.com',
      phone: '9000000001',
      city: 'Hyderabad',
      gender: 'Female',
      roles: ['Follow-up'],
      isActive: true,
    });

    const requester = await User.create({
      name: 'Suresh Organizer',
      email: 'suresh.org@gmail.com',
      role: 'User',
      city: 'Hyderabad',
    });
    const stranger = await User.create({
      name: 'Other User',
      email: 'stranger@example.com',
      role: 'User',
      city: 'Hyderabad',
    });

    const event = await Event.create({
      title: 'Hyderabad Public Program',
      description: 'Citywide realization evening',
      eventType: 'public_program',
      date: new Date('2026-12-20T17:00:00Z'),
      time: '6:00 PM',
      location: 'Ravindra Bharathi, Hyderabad',
      state: 'Telangana',
      audience: 'seekers',
    });

    await EventRequest.create({
      name: 'Suresh Organizer',
      email: 'suresh.org@gmail.com',
      eventName: 'Hyderabad Public Program',
      description: 'Citywide realization evening',
      proposedStartDate: new Date('2026-12-20T17:00:00Z'),
      time: '6:00 PM',
      location: 'Ravindra Bharathi, Hyderabad',
      status: 'Approved',
      approvedEventId: event._id,
    });

    await EventRegistration.create({
      eventId: String(event._id),
      eventTitle: event.title,
      name: 'Anil Kumar',
      email: 'anil@example.com',
      city: 'Hyderabad',
      state: 'Telangana',
      age: 26,
      amountPaid: 0,
    });

    await Seeker.create([
      { name: 'Seeker Hyd 1', phone: '9000000011', city: 'Hyderabad', addedBy: 'suresh.org@gmail.com', eventInterest: 'Hyderabad Public Program' },
      { name: 'Seeker Hyd 2', phone: '9000000012', city: 'Hyderabad', addedBy: 'suresh.org@gmail.com', eventInterest: 'Hyderabad Public Program' },
      { name: 'Seeker Other Event', phone: '9000000013', city: 'Hyderabad', addedBy: 'other@example.com', eventInterest: 'Warangal Music Workshop' },
    ]);

    // Volunteer fetches seekers ONLY for Hyderabad Public Program
    const { GET: getFollowups, POST: claimFollowups } = await import('@/app/api/yogi-seeker-followups/route');
    mockSession = { id: String(volUser._id), email: 'priya.vol@example.com', role: 'Volunteer' };

    const listBefore = await (await getFollowups()).json();
    expect(listBefore.availableEvents.map((e: any) => e.eventInterest)).toContain('Hyderabad Public Program');

    const claimRes = await claimFollowups(
      new NextRequest('http://localhost:3000/api/yogi-seeker-followups', {
        method: 'POST',
        body: JSON.stringify({ eventInterest: 'Hyderabad Public Program', count: 4 }),
      })
    );
    const claimJson = await claimRes.json();
    expect(claimRes.status).toBe(200);
    expect(claimJson.claimed).toBe(2);
    expect(claimJson.data.every((s: any) => s.eventInterest === 'Hyderabad Public Program')).toBe(true);

    // Event export check: stranger blocked (403), requester allowed (200 .xlsx)
    const { GET: exportEvent } = await import('@/app/api/events/[id]/export/route');
    mockSession = { id: String(stranger._id), email: 'stranger@example.com', role: 'User' };
    const forbiddenExport = await exportEvent(
      new NextRequest(`http://localhost:3000/api/events/${event._id}/export`),
      { params: { id: String(event._id) } }
    );
    expect(forbiddenExport.status).toBe(403);

    mockSession = { id: String(requester._id), email: 'suresh.org@gmail.com', role: 'User' };
    const okExport = await exportEvent(
      new NextRequest(`http://localhost:3000/api/events/${event._id}/export`),
      { params: { id: String(event._id) } }
    );
    expect(okExport.status).toBe(200);
    expect(okExport.headers.get('content-type')).toContain('spreadsheetml.sheet');

    const buf = Buffer.from(await okExport.arrayBuffer());
    const wb = XLSX.read(buf, { type: 'buffer' });
    expect(wb.SheetNames).toEqual(['Registrations', 'Seekers']);
    const regs = XLSX.utils.sheet_to_json(wb.Sheets.Registrations) as any[];
    const seekers = XLSX.utils.sheet_to_json(wb.Sheets.Seekers) as any[];
    expect(regs.some((r) => r.Name === 'Anil Kumar')).toBe(true);
    expect(seekers.some((s) => s.Name === 'Seeker Hyd 1')).toBe(true);
    expect(seekers.some((s) => s.Name === 'Seeker Other Event')).toBe(false);
  });

  it('assigns nearest region seekers (e.g. Nashik before Pune before 35 older Hyderabad seekers)', async () => {
    const nashikVol = await User.create({
      name: 'Rohit Nashik',
      email: 'rohit.nashik@example.com',
      password: 'x',
      role: 'Volunteer',
      city: 'Nashik',
      language: 'Hindi',
    });

    const oldDate = new Date('2026-01-01T00:00:00Z');
    const newerDate = new Date('2026-06-01T00:00:00Z');
    const olderHydSeekers = Array.from({ length: 35 }, (_, i) => ({
      name: `Hyd Seeker ${i + 1}`,
      phone: `90001000${String(i + 1).padStart(2, '0')}`,
      city: 'Hyderabad',
      preferredLanguage: 'Hindi',
      addedBy: 'seed@example.com',
      addedAt: new Date(oldDate.getTime() + i * 1000),
    }));
    await Seeker.create([
      ...olderHydSeekers,
      { name: 'Pune Seeker 1', phone: '9000200001', city: 'Pune', preferredLanguage: 'Hindi', addedBy: 'seed@example.com', addedAt: newerDate },
      { name: 'Nashik Seeker 1', phone: '9000300001', city: 'Nashik', preferredLanguage: 'Hindi', addedBy: 'seed@example.com', addedAt: new Date(newerDate.getTime() + 5000), eventInterest: 'Nashik Public Program' },
      { name: 'Nashik Seeker 2', phone: '9000300002', city: 'Nashik', preferredLanguage: 'Hindi', addedBy: 'seed@example.com', addedAt: new Date(newerDate.getTime() + 6000), eventInterest: 'Nashik Public Program' },
    ]);

    const { POST: claimFollowups } = await import('@/app/api/yogi-seeker-followups/route');
    mockSession = { id: String(nashikVol._id), email: 'rohit.nashik@example.com', role: 'Volunteer' };

    const res = await claimFollowups(
      new NextRequest('http://localhost:3000/api/yogi-seeker-followups', {
        method: 'POST',
        body: JSON.stringify({ count: 4 }),
      })
    );
    const json = await res.json();
    expect(res.status).toBe(200);
    expect(json.claimed).toBe(4);
    expect(json.count).toBe(4);

    const cities = json.data.map((s: any) => s.city);
    expect(cities.filter((c: string) => c === 'Nashik')).toHaveLength(2);
    expect(cities.filter((c: string) => c === 'Pune')).toHaveLength(1);
    expect(cities.filter((c: string) => c === 'Hyderabad')).toHaveLength(1);

    // Block fetching another batch (even with eventInterest) while active batch is incomplete
    const blockedRes = await claimFollowups(
      new NextRequest('http://localhost:3000/api/yogi-seeker-followups', {
        method: 'POST',
        body: JSON.stringify({ eventInterest: 'Nashik Public Program', count: 4 }),
      })
    );
    const blockedJson = await blockedRes.json();
    expect(blockedRes.status).toBe(200);
    expect(blockedJson.claimed).toBe(0);
    expect(blockedJson.message).toContain('complete your current seeker batch');
  });
});
