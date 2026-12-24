import { describe, it, expect, beforeAll, afterAll, beforeEach, vi } from 'vitest';
import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import { NextRequest } from 'next/server';
import { User } from '@/models/User';
import { VolunteerRequest } from '@/models/VolunteerRequest';
import { VolunteerProfile } from '@/models/VolunteerProfile';
import { VolunteerAssessment } from '@/models/VolunteerAssessment';
import { YuvaProfile } from '@/models/YuvaProfile';
import { AppNotification } from '@/models/AppNotification';
import { JourneyRequestLog } from '@/models/JourneyRequestLog';

let mockSession: { id: string; email: string; name?: string; role: string } | null = null;
let mockAdminSession: any = null;
let mockRequiredSession: any = null;

vi.mock('@/lib/auth', async () => {
  const actual = await vi.importActual<typeof import('@/lib/auth')>('@/lib/auth');
  return {
    ...actual,
    getSessionFromRequest: vi.fn(async () => mockSession),
    getRequiredSession: vi.fn(async () => mockRequiredSession),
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
  mockRequiredSession = null;
  await Promise.all([
    User.deleteMany({}),
    VolunteerRequest.deleteMany({}),
    VolunteerProfile.deleteMany({}),
    VolunteerAssessment.deleteMany({}),
    YuvaProfile.deleteMany({}),
    AppNotification.deleteMany({}),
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

  it('auto-drops legacy email_1 unique index on yuvaprofiles and retries save cleanly', async () => {
    const mohit = await User.create({
      name: 'Mohit Sarate',
      email: 'mohit.sarate@example.com',
      role: 'User',
      city: 'Nagpur',
      isYuvaShakti: true,
    });
    const firstUser = await User.create({
      name: 'First Yuva',
      email: 'first.yuva@example.com',
      role: 'User',
      city: 'Pune',
      isYuvaShakti: true,
    });

    // Simulate legacy non-sparse unique index `email_1` present in production Atlas
    await YuvaProfile.collection.createIndex({ email: 1 }, { unique: true, name: 'email_1' });

    const { PUT } = await import('@/app/api/yuva-profile/route');
    mockSession = { id: String(firstUser._id), email: 'first.yuva@example.com', name: 'First Yuva', role: 'User' };
    const firstRes = await PUT(
      new NextRequest('http://localhost:3000/api/yuva-profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName: 'First Yuva', city: 'Pune', isPublic: false }),
      })
    );
    expect(firstRes.status).toBe(200);

    // Second user previously failed with E11000 dup key { email: null }
    mockSession = { id: String(mohit._id), email: 'mohit.sarate@example.com', name: 'Mohit Sarate', role: 'User' };
    const mohitRes = await PUT(
      new NextRequest('http://localhost:3000/api/yuva-profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName: 'Mohit Sarate', username: 'mohit.s', city: 'Nagpur', isPublic: true }),
      })
    );
    const mohitJson = await mohitRes.json();
    expect(mohitRes.status).toBe(200);
    expect(mohitJson.profile.fullName).toBe('Mohit Sarate');

    const indexes = await YuvaProfile.collection.indexes();
    expect(indexes.some((idx: any) => idx.name === 'email_1')).toBe(false);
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

describe('Volunteer promotion follow-up access, screening sync, private yuva save & mentorship notifications', () => {
  it('auto-provisions follow-up access when user is manually promoted to Volunteer and allows seeker batch access', async () => {
    const promoted = await User.create({
      name: 'Promoted Yogi',
      email: 'promoted.yogi@example.com',
      role: 'User',
      city: 'Hyderabad',
    });

    mockAdminSession = { user: { id: 'admin1', email: 'admin@example.com', role: 'Admin' } };
    const { PATCH: patchUser } = await import('@/app/api/auth/admin/users/route');
    const patchRes = await patchUser(
      new NextRequest('http://localhost:3000/api/auth/admin/users', {
        method: 'PATCH',
        body: JSON.stringify({ userId: String(promoted._id), role: 'Volunteer' }),
      })
    );
    expect(patchRes.status).toBe(200);

    const vp = await VolunteerProfile.findOne({ email: 'promoted.yogi@example.com' }).lean() as any;
    expect(vp).toBeTruthy();
    expect(vp.roles).toContain('Follow-up');
    expect(vp.city).toBe('Hyderabad');

    mockRequiredSession = {
      user: { id: String(promoted._id), email: 'Promoted.Yogi@example.com', name: 'Promoted Yogi', role: 'Volunteer' },
    };
    const { GET: getFollowups, POST: claimFollowups } = await import('@/app/api/yogi-seeker-followups/route');
    const folRes = await getFollowups();
    expect(folRes.status).toBe(200);

    // Promote a female volunteer with multi-language string and confirm female + English seekers can be claimed
    const femaleVol = await User.create({
      name: 'Bhargavi Sharma',
      email: 'bhargavi.test@example.com',
      role: 'User',
      city: 'Hyderabad',
      language: 'Telugu, English',
    });
    const femPatch = await patchUser(
      new NextRequest('http://localhost:3000/api/auth/admin/users', {
        method: 'PATCH',
        body: JSON.stringify({ userId: String(femaleVol._id), role: 'Volunteer' }),
      })
    );
    expect(femPatch.status).toBe(200);
    const femVp = await VolunteerProfile.findOne({ email: 'bhargavi.test@example.com' }).lean() as any;
    expect(femVp.city).toBe('Hyderabad');
    expect(femVp.language).toBe('Telugu, English');
    expect(femVp.gender).toBe('Female');

    const { Seeker } = await import('@/models/Seeker');
    await Seeker.create([
      { name: 'Lakshmi Devi', phone: '9000011101', city: 'Hyderabad', preferredLanguage: 'English', gender: 'Female', addedBy: 'seed@example.com' },
      { name: 'Ramesh Rao', phone: '9000011102', city: 'Hyderabad', preferredLanguage: 'Telugu', gender: 'Male', addedBy: 'seed@example.com' },
    ]);

    mockRequiredSession = {
      user: { id: String(femaleVol._id), email: 'bhargavi.test@example.com', name: 'Bhargavi Sharma', role: 'Volunteer' },
    };
    const claimRes = await claimFollowups(
      new NextRequest('http://localhost:3000/api/yogi-seeker-followups', {
        method: 'POST',
        body: JSON.stringify({ count: 4 }),
      })
    );
    const claimJson = await claimRes.json();
    expect(claimRes.status).toBe(200);
    expect(claimJson.claimed).toBe(2);
  });

  it('creates a VolunteerRequest alongside VolunteerAssessment on /api/volunteer-screening', async () => {
    const { SCREENING_QUESTIONS } = await import('@/data/volunteer-screening');
    const { POST: submitScreening } = await import('@/app/api/volunteer-screening/route');

    const answers: Record<string, string> = {};
    for (const q of SCREENING_QUESTIONS) {
      if (q.type === 'essay') {
        answers[q.id] = Array(55).fill('meditation').join(' ');
      } else if (q.type === 'blank') {
        answers[q.id] = 'Bandhan';
      } else if (q.options?.length) {
        answers[q.id] = q.options[0];
      }
    }

    const res = await submitScreening(
      new NextRequest('http://localhost:3000/api/volunteer-screening', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Devoted Yogi',
          email: 'devoted.yogi@example.com',
          phone: '9876543210',
          city: 'Hyderabad',
          interests: ['Follow-up calls'],
          availability: 'Weekends',
          answers,
        }),
      })
    );
    expect(res.status).toBe(200);
    const reqDoc = await VolunteerRequest.findOne({ email: 'devoted.yogi@example.com' }).lean() as any;
    expect(reqDoc).toBeTruthy();
    expect(reqDoc.status).toBe('Pending');
  });

  it('allows multiple users to save private Yuva profiles without usernames and notifies mentorship participants', async () => {
    const u1 = await User.create({ name: 'Yuva One', email: 'y1@example.com', role: 'User', isYuvaShakti: true });
    const u2 = await User.create({ name: 'Yuva Two', email: 'y2@example.com', role: 'User', isYuvaShakti: true });
    const { PUT: putYuva } = await import('@/app/api/yuva-profile/route');

    mockSession = { id: String(u1._id), email: 'y1@example.com', name: 'Yuva One', role: 'User' };
    const r1 = await putYuva(
      new NextRequest('http://localhost:3000/api/yuva-profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName: 'Yuva One', isPublic: false }),
      })
    );
    expect(r1.status).toBe(200);

    mockSession = { id: String(u2._id), email: 'y2@example.com', name: 'Yuva Two', role: 'User' };
    const r2 = await putYuva(
      new NextRequest('http://localhost:3000/api/yuva-profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName: 'Yuva Two', isPublic: false }),
      })
    );
    expect(r2.status).toBe(200);

    // Publicize u1 so u2 can send a mentorship request and both receive AppNotifications
    mockSession = { id: String(u1._id), email: 'y1@example.com', name: 'Yuva One', role: 'User' };
    const pub1 = await putYuva(
      new NextRequest('http://localhost:3000/api/yuva-profile', {
        method: 'PUT',
        body: JSON.stringify({ fullName: 'Yuva One', username: 'yuva.one', ageGroup: '18-24', isPublic: true }),
      })
    );
    expect(pub1.status).toBe(200);

    const { POST: postMentorship } = await import('@/app/api/mentorship-requests/route');
    const { PATCH: patchMentorship } = await import('@/app/api/mentorship-requests/[id]/route');
    const { GET: getNotifications } = await import('@/app/api/notifications/route');

    mockSession = { id: String(u2._id), email: 'y2@example.com', name: 'Yuva Two', role: 'User' };
    const mRes = await postMentorship(
      new NextRequest('http://localhost:3000/api/mentorship-requests', {
        method: 'POST',
        body: JSON.stringify({ mentorUsername: 'yuva.one', topic: 'Tabla' }),
      })
    );
    expect(mRes.status).toBe(201);
    const reqId = (await mRes.json()).request.id;

    mockSession = { id: String(u1._id), email: 'y1@example.com', name: 'Yuva One', role: 'User' };
    const mentorNotifs = await (await getNotifications(new NextRequest('http://localhost:3000/api/notifications'))).json();
    expect(mentorNotifs.notifications.some((n: any) => n.type === 'mentorship_request')).toBe(true);

    const acceptRes = await patchMentorship(
      new NextRequest(`http://localhost:3000/api/mentorship-requests/${reqId}`, {
        method: 'PATCH',
        body: JSON.stringify({ action: 'accept', shareContact: true }),
      }),
      { params: { id: reqId } }
    );
    expect(acceptRes.status).toBe(200);

    mockSession = { id: String(u2._id), email: 'y2@example.com', name: 'Yuva Two', role: 'User' };
    const menteeNotifs = await (await getNotifications(new NextRequest('http://localhost:3000/api/notifications'))).json();
    expect(menteeNotifs.notifications.some((n: any) => n.type === 'mentorship_accepted')).toBe(true);
  });

  it('excludes Established & Not Interested seekers permanently while Cycling Practicing Weekly after snooze', async () => {
    const { User } = await import('@/models/User');
    const { Seeker } = await import('@/models/Seeker');
    const { VolunteerProfile } = await import('@/models/VolunteerProfile');
    const { POST: claimFollowups, PATCH: updateFollowup } = await import('@/app/api/yogi-seeker-followups/route');

    const volUser = await User.create({
      name: 'Cycle Volunteer',
      email: 'cycle.vol@example.com',
      role: 'Volunteer',
      city: 'Pune',
      language: 'Hindi',
    });
    await VolunteerProfile.create({
      userId: volUser._id,
      name: 'Cycle Volunteer',
      email: 'cycle.vol@example.com',
      city: 'Pune',
      language: 'Hindi',
      gender: 'Female',
      roles: ['Follow-up'],
      isActive: true,
    });

    await Seeker.deleteMany({ city: 'Pune' });
    const [established, notInterested, weekly] = await Seeker.create([
      { name: 'Established Seeker', phone: '9111111101', city: 'Pune', preferredLanguage: 'Hindi', followUpStatus: 'Established', addedBy: 'seed@example.com' },
      { name: 'Not Interested Seeker', phone: '9111111102', city: 'Pune', preferredLanguage: 'Hindi', followUpStatus: 'Not Interested', addedBy: 'seed@example.com' },
      { name: 'Weekly Seeker', phone: '9111111103', city: 'Pune', preferredLanguage: 'Hindi', followUpStatus: 'New', addedBy: 'seed@example.com' },
    ]);

    mockRequiredSession = {
      user: { id: String(volUser._id), email: 'cycle.vol@example.com', name: 'Cycle Volunteer', role: 'Volunteer' },
    };

    const claim1 = await (await claimFollowups(
      new NextRequest('http://localhost:3000/api/yogi-seeker-followups', {
        method: 'POST',
        body: JSON.stringify({ count: 4 }),
      })
    )).json();
    expect(claim1.claimed).toBe(1);
    expect(claim1.data.map((s: any) => s.name)).toEqual(['Weekly Seeker']);

    // Move weekly seeker to Practicing Weekly -> snoozed automatically (~14d) & unassigned
    const patchRes = await updateFollowup(
      new NextRequest('http://localhost:3000/api/yogi-seeker-followups', {
        method: 'PATCH',
        body: JSON.stringify({ seekerId: String(weekly._id), followUpStatus: 'Practicing Weekly' }),
      })
    );
    expect(patchRes.status).toBe(200);
    const updatedWeekly = await Seeker.findById(weekly._id).lean() as any;
    expect(updatedWeekly.followUpStatus).toBe('Practicing Weekly');
    expect(updatedWeekly.assignedVolunteer).toBe('');
    expect(updatedWeekly.snoozedUntil).toBeTruthy();

    // Immediately claiming again must find 0 (terminal ones ignored, weekly one still snoozed)
    const claim2 = await (await claimFollowups(
      new NextRequest('http://localhost:3000/api/yogi-seeker-followups', {
        method: 'POST',
        body: JSON.stringify({ count: 4 }),
      })
    )).json();
    expect(claim2.claimed).toBe(0);

    // Expire snoozedUntil -> Practicing Weekly seeker returns to queue; terminal ones still excluded
    await Seeker.findByIdAndUpdate(weekly._id, { $set: { snoozedUntil: new Date(Date.now() - 60_000) } });
    const claim3 = await (await claimFollowups(
      new NextRequest('http://localhost:3000/api/yogi-seeker-followups', {
        method: 'POST',
        body: JSON.stringify({ count: 4 }),
      })
    )).json();
    expect(claim3.claimed).toBe(1);
    expect(claim3.data[0].name).toBe('Weekly Seeker');

    // Verify terminal ids were never claimed
    const estRow = await Seeker.findById(established._id).lean() as any;
    const niRow = await Seeker.findById(notInterested._id).lean() as any;
    expect(estRow.assignedVolunteer).toBe('');
    expect(niRow.assignedVolunteer).toBe('');
  });
});
