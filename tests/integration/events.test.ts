import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';

// Who is "signed in" for the next request. null = guest.
let currentEmail: string | null = null;

vi.mock('@/lib/auth', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/auth')>();
  return {
    ...actual,
    getRequiredSession: vi.fn(async () =>
      currentEmail
        ? { user: { id: null, email: currentEmail, name: currentEmail, role: 'User' }, expires: '' }
        : null
    ),
  };
});

let mongoServer: MongoMemoryServer;
let User: any;
let Event: any;
let EventRegistration: any;
const ids: Record<string, string> = {};

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URL = uri;
  if (mongoose.connection.readyState !== 0) await mongoose.disconnect();
  await mongoose.connect(uri);
  ({ User } = await import('@/models/User'));
  ({ Event } = await import('@/models/Event'));
  ({ EventRegistration } = await import('@/models/EventRegistration'));
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

const future = (days: number) => new Date(Date.now() + days * 24 * 60 * 60 * 1000);

beforeEach(async () => {
  currentEmail = null;
  await Promise.all([User.deleteMany({}), Event.deleteMany({}), EventRegistration.deleteMany({})]);

  for (const role of ['Admin', 'Volunteer', 'Yogi', 'User']) {
    const user = await User.create({
      name: role,
      email: `${role.toLowerCase()}@test.dev`,
      password: 'x',
      role,
    });
    ids[role] = String(user._id);
  }
  const otherVolunteer = await User.create({ name: 'Other', email: 'other@test.dev', password: 'x', role: 'Volunteer' });
  ids.OtherVolunteer = String(otherVolunteer._id);

  const base = { description: 'd', time: '6 PM', location: 'Somewhere', date: future(5), isActive: true };
  // Legacy events: no state/audience stored.
  await Event.collection.insertMany([
    { ...base, title: 'Legacy public program', eventType: 'public_program' },
    { ...base, title: 'Legacy puja', eventType: 'puja' },
  ]);
  await Event.create([
    { ...base, title: 'Kerala seekers', eventType: 'public_program', state: 'Kerala', audience: 'seekers', createdBy: ids.Volunteer },
    { ...base, title: 'Telangana yogis', eventType: 'havan', state: 'Telangana', audience: 'yogis', priceBelow12: 0, price12To24: 0, price25AndAbove: 0 },
    { ...base, title: 'Online seekers', eventType: 'public_program', state: 'Online', audience: 'seekers' },
    { ...base, title: 'Telangana open puja', eventType: 'puja', state: 'Telangana', audience: 'seekers', priceBelow12: 0, price12To24: 0, price25AndAbove: 0 },
  ]);
});

async function listEvents(query = '') {
  const { GET } = await import('@/app/api/events/route');
  const res = await GET(new NextRequest(`http://localhost/api/events?limit=50${query}`));
  const json = await res.json();
  return { status: res.status, titles: (json.data || []).map((e: any) => e.title).sort(), data: json.data };
}

describe('GET /api/events audience', () => {
  it('guests only see events open to seekers', async () => {
    const { titles } = await listEvents();
    expect(titles).toEqual(['Kerala seekers', 'Legacy public program', 'Online seekers', 'Telangana open puja']);
  });

  it('signed-in seekers (role User) also only see seeker events', async () => {
    currentEmail = 'user@test.dev';
    const { titles } = await listEvents();
    expect(titles).not.toContain('Telangana yogis');
    expect(titles).not.toContain('Legacy puja');
  });

  it('Sahaja Yogis see every event', async () => {
    currentEmail = 'yogi@test.dev';
    const { titles } = await listEvents();
    expect(titles).toHaveLength(6);
  });

  it('returns resolved state and audience for legacy events', async () => {
    currentEmail = 'yogi@test.dev';
    const { data } = await listEvents();
    const legacyPuja = data.find((e: any) => e.title === 'Legacy puja');
    expect(legacyPuja.state).toBe('Telangana');
    expect(legacyPuja.audience).toBe('yogis');
  });
});

describe('GET /api/events state filter', () => {
  it('Telangana includes legacy events and online events, not other states', async () => {
    currentEmail = 'yogi@test.dev';
    const { titles } = await listEvents('&state=Telangana');
    expect(titles).toEqual(['Legacy public program', 'Legacy puja', 'Online seekers', 'Telangana open puja', 'Telangana yogis']);
  });

  it('another state shows its events plus online events', async () => {
    const { titles } = await listEvents('&state=Kerala');
    expect(titles).toEqual(['Kerala seekers', 'Online seekers']);
  });

  it('mine=true lists only the volunteer’s own events, and is refused for Yogis', async () => {
    currentEmail = 'volunteer@test.dev';
    const own = await listEvents('&mine=true&includePast=true&includeInactive=true');
    expect(own.titles).toEqual(['Kerala seekers']);

    currentEmail = 'yogi@test.dev';
    const refused = await listEvents('&mine=true');
    expect(refused.status).toBe(403);
  });
});

describe('creating and managing events', () => {
  const payload = {
    title: 'New', description: 'd', time: '7 PM', location: 'Pune',
    date: future(3).toISOString(), eventType: 'public_program', state: 'Maharashtra', audience: 'seekers',
  };

  async function post(body: any) {
    const { POST } = await import('@/app/api/events/route');
    const res = await POST(new NextRequest('http://localhost/api/events', { method: 'POST', body: JSON.stringify(body) }));
    return { status: res.status, json: await res.json() };
  }

  it('volunteers can create events and become the owner', async () => {
    currentEmail = 'volunteer@test.dev';
    const { status, json } = await post({ ...payload, createdBy: ids.Admin });
    expect(status).toBe(201);
    expect(String(json.data.createdBy)).toBe(ids.Volunteer);
    expect(json.data.state).toBe('Maharashtra');
  });

  it('Yogis, seekers and guests cannot create events', async () => {
    for (const email of ['yogi@test.dev', 'user@test.dev', null]) {
      currentEmail = email;
      expect((await post(payload)).status).toBe(403);
    }
  });

  it('rejects an unknown state', async () => {
    currentEmail = 'admin@test.dev';
    expect((await post({ ...payload, state: 'Atlantis' })).status).toBe(400);
  });

  it('defaults to Telangana and to the event type’s audience', async () => {
    currentEmail = 'admin@test.dev';
    const { json } = await post({ ...payload, eventType: 'puja', state: undefined, audience: undefined });
    expect(json.data.state).toBe('Telangana');
    expect(json.data.audience).toBe('yogis');
  });

  it('volunteers can edit/delete only their own events; admins any', async () => {
    const { PUT, DELETE } = await import('@/app/api/events/[id]/route');
    const kerala = await Event.findOne({ title: 'Kerala seekers' });
    const put = (id: string) =>
      PUT(new NextRequest(`http://localhost/api/events/${id}`, { method: 'PUT', body: JSON.stringify({ title: 'Edited' }) }), { params: { id } });

    currentEmail = 'other@test.dev';
    expect((await put(String(kerala._id))).status).toBe(403);
    expect((await DELETE(new NextRequest('http://localhost'), { params: { id: String(kerala._id) } })).status).toBe(403);

    currentEmail = 'volunteer@test.dev';
    expect((await put(String(kerala._id))).status).toBe(200);

    currentEmail = 'admin@test.dev';
    const telangana = await Event.findOne({ title: 'Telangana yogis' });
    expect((await put(String(telangana._id))).status).toBe(200);
    expect((await DELETE(new NextRequest('http://localhost'), { params: { id: String(telangana._id) } })).status).toBe(200);
  });
});

describe('GET /api/events/[id] and registration for yogi-only events', () => {
  async function getOne(title: string) {
    const { GET } = await import('@/app/api/events/[id]/route');
    const event = await Event.findOne({ title });
    return GET(new NextRequest('http://localhost'), { params: { id: String(event._id) } });
  }

  async function register(title: string) {
    const { POST } = await import('@/app/api/event-registrations/route');
    const event = await Event.findOne({ title });
    return POST(new NextRequest('http://localhost/api/event-registrations', {
      method: 'POST',
      body: JSON.stringify({
        eventId: String(event._id), eventTitle: title, name: 'A', state: 'Telangana', city: 'Hyderabad', age: 30, email: 'a@b.co',
      }),
    }));
  }

  it('hides yogi-only events from guests and explains to signed-in seekers', async () => {
    expect((await getOne('Telangana yogis')).status).toBe(404);
    currentEmail = 'user@test.dev';
    expect((await getOne('Telangana yogis')).status).toBe(403);
    currentEmail = 'yogi@test.dev';
    expect((await getOne('Telangana yogis')).status).toBe(200);
  });

  it('guests can still register for seeker events without logging in', async () => {
    const res = await register('Telangana open puja');
    expect(res.status).toBe(201);
  });

  it('seekers cannot register for yogi-only events; Sahaja Yogis can', async () => {
    expect((await register('Telangana yogis')).status).toBe(403);
    currentEmail = 'user@test.dev';
    expect((await register('Telangana yogis')).status).toBe(403);
    currentEmail = 'yogi@test.dev';
    expect((await register('Telangana yogis')).status).toBe(201);
  });
});
