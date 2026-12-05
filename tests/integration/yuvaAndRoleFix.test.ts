import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { User } from '@/models/User';
import { VolunteerRequest } from '@/models/VolunteerRequest';
import { VolunteerProfile } from '@/models/VolunteerProfile';
import { YuvaProfile } from '@/models/YuvaProfile';
import { JourneyRequestLog } from '@/models/JourneyRequestLog';

let mockSession: { id: string; email: string; name?: string; role: string } | null = null;
let mockAdminSession: any = null;

vi.mock('@/lib/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth');
  return {
    ...actual,
    getSessionFromRequest: vi.fn(async () => mockSession),
    requireAdminSession: vi.fn(async () => mockAdminSession),
  };
});

let mongoServer: MongoMemoryServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  process.env.MONGO_URL = uri;
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  await mongoose.connect(uri);
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

beforeEach(async () => {
  mockSession = null;
  mockAdminSession = null;
  await Promise.all([
    User.deleteMany({}),
    VolunteerRequest.deleteMany({}),
    VolunteerProfile.deleteMany({}),
    YuvaProfile.deleteMany({}),
    JourneyRequestLog.deleteMany({}),
  ]);
});

describe('Role-bug fix & email normalization', () => {
  it('normalizes email on register and blocks case-variant duplicates', async () => {
    const { POST } = await import('@/app/api/auth/register/route');

    const req1 = new NextRequest('http://localhost:3000/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Mixed Case',
        email: 'Seeker.One@Example.COM',
        password: 'password123',
        password_confirmation: 'password123',
      }),
    });
    const res1 = await POST(req1);
    const json1 = await res1!.json();
    expect(json1.status).toBe(200);

    const saved = await User.findOne({ email: 'seeker.one@example.com' }).lean() as any;
    expect(saved).toBeTruthy();
    expect(saved.email).toBe('seeker.one@example.com');

    const req2 = new NextRequest('http://localhost:3000/api/auth/register', {
      method: 'POST',
      body: JSON.stringify({
        name: 'Another',
        email: 'SEEKER.ONE@example.com',
        password: 'password123',
        password_confirmation: 'password123',
      }),
    });
    const res2 = await POST(req2);
    const json2 = await res2!.json();
    expect(json2.status).toBe(400);
  });

  it('promotes mixed-case User to Volunteer on admin approval', async () => {
    const user = await User.collection.insertOne({
      name: 'Mixed User',
      email: 'Mixed.Vol@Example.COM',
      role: 'User',
    });

    const vReq = await VolunteerRequest.create({
      userId: user.insertedId,
      name: 'Mixed User',
      email: 'mixed.vol@example.com',
      phone: '9876543210',
      city: 'Hyderabad',
      interests: ['Follow-up'],
      availability: 'Weekends',
      status: 'Pending',
    });

    mockAdminSession = { user: { id: 'admin1', email: 'admin@example.com', role: 'Admin' } };

    const { PATCH } = await import('@/app/api/auth/admin/volunteer-requests/[id]/route');
    const req = new NextRequest(`http://localhost:3000/api/auth/admin/volunteer-requests/${vReq._id}`, {
      method: 'PATCH',
      body: JSON.stringify({ action: 'approve' }),
    });
    const res = await PATCH(req, { params: { id: String(vReq._id) } });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.userPromoted).toBe(true);

    const updatedUser = await User.findById(user.insertedId).lean() as any;
    expect(updatedUser.role).toBe('Volunteer');
    expect(updatedUser.email).toBe('mixed.vol@example.com');
  });
});

describe('Yuva Shakti API privacy, safeguards & moderation', () => {
  it('enforces username when public, keeps minors (13-17) private, hides private/moderated profiles, and strips private fields', async () => {
    const user1 = await User.create({ name: 'Meera Sharma', email: 'meera@example.com', role: 'User', city: 'Hyderabad', isYuvaShakti: true });
    const user2 = await User.create({ name: 'Rohan K', email: 'rohan@example.com', role: 'Volunteer', city: 'Pune', isYuvaShakti: true });
    const minorUser = await User.create({ name: 'Young Sadhak', email: 'young@example.com', role: 'User', city: 'Bhopal', isYuvaShakti: true });

    const { PUT } = await import('@/app/api/yuva-profile/route');
    const { GET: getDir } = await import('@/app/api/yuva-shakti/route');
    const { GET: getDetail } = await import('@/app/api/yuva-shakti/[username]/route');
    const { PATCH: moderate } = await import('@/app/api/auth/admin/yuva-profiles/[id]/route');

    // Public without username -> 400
    mockSession = { id: String(user1._id), email: 'meera@example.com', name: 'Meera Sharma', role: 'User' };
    const missingUsernameRes = await PUT(
      new NextRequest('http://localhost:3000/api/yuva-profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: 'Meera Sharma',
          isPublic: true,
        }),
      })
    );
    expect(missingUsernameRes.status).toBe(400);
    expect((await missingUsernameRes.json()).message).toBe('Choose a username to appear in Find Yuva Shakti');

    // User1 creates a public profile with external avatar URL (stripped to empty)
    const put1 = await PUT(
      new NextRequest('http://localhost:3000/api/yuva-profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: 'Meera Sharma',
          username: 'meera.s',
          avatarUrl: 'https://tracker.example.com/pixel.png',
          city: 'Hyderabad',
          ageGroup: '18-24',
          studyingOrProfession: 'Student',
          skills: ['Singing', 'Teaching'],
          languages: ['Telugu', 'English'],
          bio: 'Happy to help with bhajans.',
          isPublic: true,
        }),
      })
    );
    expect(put1.status).toBe(200);
    expect((await put1.json()).profile.avatarUrl).toBe('');

    // Minor (13-17) trying to set isPublic=true is forced to false
    mockSession = { id: String(minorUser._id), email: 'young@example.com', name: 'Young Sadhak', role: 'User' };
    const minorRes = await PUT(
      new NextRequest('http://localhost:3000/api/yuva-profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: 'Young Sadhak',
          username: 'young.s',
          ageGroup: '13-17',
          isPublic: true,
        }),
      })
    );
    expect(minorRes.status).toBe(200);
    expect((await minorRes.json()).profile.isPublic).toBe(false);

    // User2 creates a private profile without username (allowed when private)
    mockSession = { id: String(user2._id), email: 'rohan@example.com', name: 'Rohan K', role: 'Volunteer' };
    const put2 = await PUT(
      new NextRequest('http://localhost:3000/api/yuva-profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: 'Rohan Kulkarni',
          city: 'Pune',
          skills: ['Event seva'],
        }),
      })
    );
    const put2Json = await put2.json();
    expect(put2.status).toBe(200);
    expect(put2Json.profile.isPublic).toBe(false);

    // Duplicate username returns 409
    const dupRes = await PUT(
      new NextRequest('http://localhost:3000/api/yuva-profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: 'Rohan Kulkarni',
          username: 'meera.s',
        }),
      })
    );
    expect(dupRes.status).toBe(409);

    // Directory returns ONLY public non-minor profile and NO email/phone/userId/_id
    const dirRes = await getDir(new NextRequest('http://localhost:3000/api/yuva-shakti?city=Hyderabad'));
    const dirJson = await dirRes.json();
    expect(dirRes.status).toBe(200);
    expect(dirJson.items).toHaveLength(1);
    expect(dirJson.items[0].username).toBe('meera.s');
    expect(dirJson.items[0].email).toBeUndefined();
    expect(dirJson.items[0].phone).toBeUndefined();
    expect(dirJson.items[0].userId).toBeUndefined();
    expect(dirJson.items[0]._id).toBeUndefined();

    // Detail for public profile returns safe fields only
    const pubDetail = await getDetail(
      new NextRequest('http://localhost:3000/api/yuva-shakti/meera.s'),
      { params: { username: 'meera.s' } }
    );
    expect(pubDetail.status).toBe(200);

    // Private (minor) and missing profile return identical 404
    const privDetail = await getDetail(
      new NextRequest('http://localhost:3000/api/yuva-shakti/young.s'),
      { params: { username: 'young.s' } }
    );
    const missingDetail = await getDetail(
      new NextRequest('http://localhost:3000/api/yuva-shakti/nobody'),
      { params: { username: 'nobody' } }
    );
    expect(privDetail.status).toBe(404);
    expect(missingDetail.status).toBe(404);
    expect((await privDetail.json()).message).toBe((await missingDetail.json()).message);

    // Admin moderation hides meera.s
    const meeraDoc = await YuvaProfile.findOne({ username: 'meera.s' }).lean() as any;
    mockAdminSession = { user: { id: 'admin1', email: 'admin@example.com', role: 'Admin' } };
    const modRes = await moderate(
      new NextRequest(`http://localhost:3000/api/auth/admin/yuva-profiles/${meeraDoc._id}`, {
        method: 'PATCH',
        body: JSON.stringify({ isModeratedHidden: true, moderationNote: 'Review needed' }),
      }),
      { params: { id: String(meeraDoc._id) } }
    );
    expect(modRes.status).toBe(200);

    const afterModDetail = await getDetail(
      new NextRequest('http://localhost:3000/api/yuva-shakti/meera.s'),
      { params: { username: 'meera.s' } }
    );
    expect(afterModDetail.status).toBe(404);
  });

  it('supports searchOnly empty-by-default, searches by degree/center/hobby, and enforces mentorship request privacy', async () => {
    const mentorUser = await User.create({
      name: 'Arjun Rao',
      email: 'arjun.mentor@example.com',
      phone: '9876543210',
      role: 'Volunteer',
      city: 'Hyderabad',
      isYuvaShakti: true,
    });
    const menteeUser = await User.create({
      name: 'Kavya Nair',
      email: 'kavya.mentee@example.com',
      phone: '9123456780',
      role: 'User',
      city: 'Hyderabad',
      isYuvaShakti: true,
    });

    const { PUT } = await import('@/app/api/yuva-profile/route');
    const { GET: getDir } = await import('@/app/api/yuva-shakti/route');
    const { GET: getMentorships, POST: createMentorship } = await import(
      '@/app/api/mentorship-requests/route'
    );
    const { PATCH: respondMentorship } = await import(
      '@/app/api/mentorship-requests/[id]/route'
    );

    mockSession = { id: String(mentorUser._id), email: 'arjun.mentor@example.com', name: 'Arjun Rao', role: 'Volunteer' };
    const putMentor = await PUT(
      new NextRequest('http://localhost:3000/api/yuva-profile', {
        method: 'PUT',
        body: JSON.stringify({
          fullName: 'Arjun Rao',
          username: 'arjun.r',
          city: 'Hyderabad',
          center: 'Banjara Hills Center',
          whatsappNumber: '+91 9876543210',
          ageGroup: '25-30',
          studyingOrProfession: 'Software Engineer',
          educationOrInstitution: 'BTech CSE, JNTU',
          skills: ['Tech / IT', 'Tabla'],
          hobbies: ['Classical music'],
          languages: ['Telugu', 'English'],
          isPublic: true,
        }),
      })
    );
    expect(putMentor.status).toBe(200);
    expect((await putMentor.json()).profile.center).toBe('Banjara Hills Center');

    // Mentee logs in
    mockSession = { id: String(menteeUser._id), email: 'kavya.mentee@example.com', name: 'Kavya Nair', role: 'User' };

    // searchOnly=1 with no query returns empty list
    const emptySearchRes = await getDir(
      new NextRequest('http://localhost:3000/api/yuva-shakti?searchOnly=1')
    );
    const emptySearchJson = await emptySearchRes.json();
    expect(emptySearchRes.status).toBe(200);
    expect(emptySearchJson.items).toHaveLength(0);
    expect(emptySearchJson.searchRequired).toBe(true);

    // Searching by degree ("BTech") and center ("Banjara") finds mentor
    const btechRes = await getDir(
      new NextRequest('http://localhost:3000/api/yuva-shakti?searchOnly=1&q=BTech')
    );
    expect((await btechRes.json()).items.map((x: any) => x.username)).toEqual(['arjun.r']);

    const centerRes = await getDir(
      new NextRequest('http://localhost:3000/api/yuva-shakti?searchOnly=1&q=Banjara')
    );
    expect((await centerRes.json()).items.map((x: any) => x.username)).toEqual(['arjun.r']);

    // Cannot request self
    mockSession = { id: String(mentorUser._id), email: 'arjun.mentor@example.com', name: 'Arjun Rao', role: 'Volunteer' };
    const selfReqRes = await createMentorship(
      new NextRequest('http://localhost:3000/api/mentorship-requests', {
        method: 'POST',
        body: JSON.stringify({ mentorUsername: 'arjun.r', topic: 'Tabla basics' }),
      })
    );
    expect(selfReqRes.status).toBe(400);

    // Mentee requests guidance
    mockSession = { id: String(menteeUser._id), email: 'kavya.mentee@example.com', name: 'Kavya Nair', role: 'User' };
    const createRes = await createMentorship(
      new NextRequest('http://localhost:3000/api/mentorship-requests', {
        method: 'POST',
        body: JSON.stringify({
          mentorUsername: 'arjun.r',
          topic: 'Learning Tabla',
          message: 'Looking for beginner rhythm guidance.',
        }),
      })
    );
    const createJson = await createRes.json();
    expect(createRes.status).toBe(201);
    const reqId = createJson.request.id;

    // Duplicate pending request -> 409
    const dupReqRes = await createMentorship(
      new NextRequest('http://localhost:3000/api/mentorship-requests', {
        method: 'POST',
        body: JSON.stringify({ mentorUsername: 'arjun.r', topic: 'Another topic' }),
      })
    );
    expect(dupReqRes.status).toBe(409);

    // Before acceptance, sent request has NO sharedContact
    const beforeList = await (
      await getMentorships(new NextRequest('http://localhost:3000/api/mentorship-requests'))
    ).json();
    expect(beforeList.sent).toHaveLength(1);
    expect(beforeList.sent[0].sharedContact).toBeNull();

    // Mentee cannot accept their own request (403)
    const unauthorizedAccept = await respondMentorship(
      new NextRequest(`http://localhost:3000/api/mentorship-requests/${reqId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'accept', shareContact: true }),
      }),
      { params: { id: reqId } }
    );
    expect(unauthorizedAccept.status).toBe(403);

    // Mentor accepts WITHOUT sharing contact first
    mockSession = { id: String(mentorUser._id), email: 'arjun.mentor@example.com', name: 'Arjun Rao', role: 'Volunteer' };
    const acceptNoContactRes = await respondMentorship(
      new NextRequest(`http://localhost:3000/api/mentorship-requests/${reqId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'accept',
          mentorNote: 'Happy to guide you after Sunday collective meditation.',
          shareContact: false,
        }),
      }),
      { params: { id: reqId } }
    );
    expect(acceptNoContactRes.status).toBe(200);

    // Mentee checks -> status accepted, note present, sharedContact STILL null
    mockSession = { id: String(menteeUser._id), email: 'kavya.mentee@example.com', name: 'Kavya Nair', role: 'User' };
    const afterNoContactList = await (
      await getMentorships(new NextRequest('http://localhost:3000/api/mentorship-requests'))
    ).json();
    expect(afterNoContactList.sent[0].status).toBe('accepted');
    expect(afterNoContactList.sent[0].mentorNote).toContain('Sunday collective meditation');
    expect(afterNoContactList.sent[0].sharedContact).toBeNull();

    // Second request where mentor DOES opt in to share contact
    const secondReqRes = await createMentorship(
      new NextRequest('http://localhost:3000/api/mentorship-requests', {
        method: 'POST',
        body: JSON.stringify({ mentorUsername: 'arjun.r', topic: 'BTech career guidance' }),
      })
    );
    expect(secondReqRes.status).toBe(201);
    const secondReqId = (await secondReqRes.json()).request.id;

    mockSession = { id: String(mentorUser._id), email: 'arjun.mentor@example.com', name: 'Arjun Rao', role: 'Volunteer' };
    const acceptWithContactRes = await respondMentorship(
      new NextRequest(`http://localhost:3000/api/mentorship-requests/${secondReqId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          action: 'accept',
          mentorNote: 'Feel free to call after 6 PM.',
          shareContact: true,
        }),
      }),
      { params: { id: secondReqId } }
    );
    expect(acceptWithContactRes.status).toBe(200);

    mockSession = { id: String(menteeUser._id), email: 'kavya.mentee@example.com', name: 'Kavya Nair', role: 'User' };
    const afterWithContactList = await (
      await getMentorships(new NextRequest('http://localhost:3000/api/mentorship-requests'))
    ).json();
    const sharedReq = afterWithContactList.sent.find((r: any) => r.id === secondReqId);
    expect(sharedReq.sharedContact).toEqual({
      email: 'arjun.mentor@example.com',
      whatsappNumber: '+919876543210',
      phone: '9876543210',
    });

    // Mentor ALSO sees mentee contact mutually when accepted with shareContact=true
    mockSession = { id: String(mentorUser._id), email: 'arjun.mentor@example.com', name: 'Arjun Rao', role: 'Volunteer' };
    const mentorList = await (
      await getMentorships(new NextRequest('http://localhost:3000/api/mentorship-requests'))
    ).json();
    const incomingAccepted = mentorList.incoming.find((r: any) => r.id === secondReqId);
    expect(incomingAccepted.sharedContact).toEqual({
      email: 'kavya.mentee@example.com',
      whatsappNumber: '9123456780',
      phone: '9123456780',
    });

    mockSession = { id: String(menteeUser._id), email: 'kavya.mentee@example.com', name: 'Kavya Nair', role: 'User' };

    // Cancellation flow on a third request
    const thirdReqRes = await createMentorship(
      new NextRequest('http://localhost:3000/api/mentorship-requests', {
        method: 'POST',
        body: JSON.stringify({ mentorUsername: 'arjun.r', topic: 'Harmonium' }),
      })
    );
    const thirdReqId = (await thirdReqRes.json()).request.id;
    const cancelRes = await respondMentorship(
      new NextRequest(`http://localhost:3000/api/mentorship-requests/${thirdReqId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'cancel' }),
      }),
      { params: { id: thirdReqId } }
    );
    expect(cancelRes.status).toBe(200);
    expect((await cancelRes.json()).request.status).toBe('cancelled');
  });
});
