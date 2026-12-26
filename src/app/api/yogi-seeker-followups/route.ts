import { NextRequest, NextResponse } from 'next/server';
import { connect } from '@/database/mongo.config';
import { exactEmailMatch, getRequiredSession, normalizeEmail } from '@/lib/auth';
import { normalizeRole } from '@/lib/roles';
import { Seeker } from '@/models/Seeker';
import { User } from '@/models/User';
import { VolunteerProfile } from '@/models/VolunteerProfile';
import { INDIAN_CITIES, NEIGHBORING_STATES, CityEntry } from '@/data/indian-districts';
import {
  isTerminalStatus,
  computeSnoozedUntil,
  normalizeFollowUpStatus,
  defaultSnoozeDaysForStatus,
  releaseStaleAssignments,
} from '@/lib/seeker-snooze';
import { TERMINAL_STATUSES } from '@/constants/snooze';
import { Gender, inferGender } from '@/lib/gender-inference';

export const dynamic = 'force-dynamic';

type FollowUpVolunteer = {
  _id?: string;
  name: string;
  gender?: Gender;
  language?: string;
  city?: string;
  roles?: string[];
  staffingFocus?: string;
  isActive?: boolean;
};

function hasFollowUpAccess(volunteer: any) {
  if (!volunteer || volunteer?.isActive === false) return false;
  if (volunteer?.fromUserRole) return true;
  const roles = Array.isArray(volunteer?.roles) ? volunteer.roles : [];
  const values = [...roles, volunteer?.staffingFocus || ''].map((value) => String(value).toLowerCase());
  return values.some((value) => value.includes('follow'));
}

function resolveCity(cityName: string): CityEntry | undefined {
  const normalized = cityName.trim().toLowerCase();
  if (!normalized) return undefined;
  const exact = INDIAN_CITIES.find((c) => c.name.toLowerCase() === normalized);
  if (exact) return exact;
  const primaryPart = normalized.split(',')[0].trim();
  return INDIAN_CITIES.find((c) => c.name.toLowerCase() === primaryPart);
}

async function getVolunteer(): Promise<{ session: any; volunteer: (FollowUpVolunteer & { fromUserRole?: boolean }) | null }> {
  const session = await getRequiredSession();
  if (!session?.user?.email) {
    return { session, volunteer: null };
  }

  await connect();
  const normalizedEmail = normalizeEmail(session.user.email);
  const [profile, dbUser] = (await Promise.all([
    VolunteerProfile.findOne({
      email: exactEmailMatch(normalizedEmail),
      isActive: { $ne: false },
    }).lean(),
    User.findOne(
      { email: exactEmailMatch(normalizedEmail) },
      { _id: 1, name: 1, email: 1, city: 1, language: 1, phone: 1, role: 1 }
    ).lean(),
  ])) as [FollowUpVolunteer | null, any];

  const userRole = normalizeRole(dbUser?.role || session.user.role);
  const isApprovedRole = userRole === 'Volunteer' || userRole === 'Admin';

  if (profile) {
    const resolvedName = profile.name || dbUser?.name || session.user.name || 'Sahaja Yogi';
    const resolvedGender: Gender =
      profile.gender && profile.gender !== 'Unknown'
        ? profile.gender
        : inferGender(resolvedName);
    const mergedProfile = {
      ...profile,
      name: resolvedName,
      gender: resolvedGender,
      city: profile.city || dbUser?.city || '',
      language: profile.language || dbUser?.language || '',
    };
    return {
      session,
      volunteer: isApprovedRole ? { ...mergedProfile, fromUserRole: true } : mergedProfile,
    };
  }

  if (isApprovedRole) {
    const resolvedName = dbUser?.name || session.user.name || 'Sahaja Yogi';
    const inferredGender = inferGender(resolvedName);
    const seeded = (await VolunteerProfile.findOneAndUpdate(
      { email: exactEmailMatch(normalizedEmail) },
      {
        $set: {
          userId: dbUser?._id,
          name: resolvedName,
          email: normalizedEmail,
          phone: dbUser?.phone || '',
          city: dbUser?.city || '',
          language: dbUser?.language || '',
          gender: inferredGender,
          isActive: true,
        },
        $addToSet: { roles: 'Follow-up' },
      },
      { upsert: true, new: true }
    ).lean()) as FollowUpVolunteer | null;

    return {
      session,
      volunteer: seeded ? { ...seeded, gender: seeded.gender && seeded.gender !== 'Unknown' ? seeded.gender : inferredGender, fromUserRole: true } : {
        name: resolvedName,
        city: dbUser?.city || '',
        language: dbUser?.language || '',
        gender: inferredGender,
        roles: ['Follow-up'],
        isActive: true,
        fromUserRole: true,
      },
    };
  }

  return { session, volunteer: null };
}

function seekerProjection() {
  return {
    name: 1,
    city: 1,
    phone: 1,
    email: 1,
    addedBy: 1,
    addedAt: 1,
    followUpStatus: 1,
    seekerPhase: 1,
    assignedVolunteer: 1,
    assignedAt: 1,
    releaseReason: 1,
    volunteerFollowUpCompletedAt: 1,
    volunteerFollowUpCompletedBy: 1,
    lastContactDate: 1,
    snoozedUntil: 1,
    snoozedBy: 1,
    snoozeReason: 1,
    source: 1,
    eventInterest: 1,
    centerInterest: 1,
    preferredLanguage: 1,
    gender: 1,
    notes: 1,
  };
}

export async function GET() {
  try {
    const { volunteer } = await getVolunteer();

    if (!volunteer || !hasFollowUpAccess(volunteer)) {
      return NextResponse.json(
        { error: 'You need an approved Follow-up volunteer profile to access seeker batches.' },
        { status: 403 }
      );
    }

    await releaseStaleAssignments(Seeker);

    const [rawSeekers, eventAgg] = await Promise.all([
      Seeker.find({
        assignedVolunteer: volunteer.name,
        $or: [{ volunteerFollowUpCompletedAt: { $exists: false } }, { volunteerFollowUpCompletedAt: null }],
      }, seekerProjection()).sort({ addedAt: 1 }).limit(12).lean(),
      Seeker.aggregate([
        {
          $match: {
            eventInterest: { $exists: true, $nin: ['', null] },
            $and: [
              { $or: [{ assignedVolunteer: { $in: ['', null] } }, { assignedVolunteer: { $exists: false } }] },
              { $or: [{ followUpStatus: { $exists: false } }, { followUpStatus: { $nin: TERMINAL_STATUSES } }] },
              { declinedByVolunteers: { $ne: volunteer.name } },
              {
                $or: [
                  { snoozedUntil: { $exists: false } },
                  { snoozedUntil: null },
                  { snoozedUntil: { $lte: new Date() } },
                ],
              },
            ],
          },
        },
        { $group: { _id: '$eventInterest', count: { $sum: 1 } } },
        { $sort: { count: -1, _id: 1 } },
        { $limit: 40 },
      ]),
    ]);

    const seekers = (rawSeekers as any[]).map((s) => ({
      ...s,
      followUpStatus: normalizeFollowUpStatus(s.followUpStatus),
    }));

    const availableEvents = eventAgg.map((row: any) => ({
      eventInterest: String(row._id),
      unassignedCount: Number(row.count || 0),
    }));

    return NextResponse.json({ data: seekers, availableEvents }, { status: 200 });
  } catch (error) {
    console.error('Failed to load seeker follow-ups:', error);
    return NextResponse.json({ error: 'Failed to load seeker follow-ups.' }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    const { volunteer } = await getVolunteer();

    if (!volunteer || !hasFollowUpAccess(volunteer)) {
      return NextResponse.json(
        { error: 'You need an approved Follow-up volunteer profile to claim seeker batches.' },
        { status: 403 }
      );
    }

    await releaseStaleAssignments(Seeker);

    const body = await request.json().catch(() => ({}));
    const eventInterest = String(body?.eventInterest || '').trim().slice(0, 140);
    const requestedCountRaw = Number(body?.count);
    const requestedCount =
      Number.isFinite(requestedCountRaw) && requestedCountRaw > 0
        ? Math.min(12, Math.floor(requestedCountRaw))
        : 4;

    const activeCount = await Seeker.countDocuments({
      assignedVolunteer: volunteer.name,
      $or: [{ volunteerFollowUpCompletedAt: { $exists: false } }, { volunteerFollowUpCompletedAt: null }],
    });

    const maxAllowed = activeCount > 0 ? 0 : 4;
    if (maxAllowed <= 0) {
      const seekers = await Seeker.find({
        assignedVolunteer: volunteer.name,
        $or: [{ volunteerFollowUpCompletedAt: { $exists: false } }, { volunteerFollowUpCompletedAt: null }],
      }, seekerProjection()).sort({ addedAt: 1 }).limit(12).lean();

      return NextResponse.json(
        { data: seekers, claimed: 0, message: 'Please complete your current seeker batch before fetching another one.' },
        { status: 200 }
      );
    }

    const volLangRaw = (volunteer.language || '').trim();
    const volLangTokens = volLangRaw
      .split(/[,/|&]+/)
      .map((s) => s.trim())
      .filter(Boolean);
    const volCity = (volunteer.city || '').trim();
    const volCityEntry = resolveCity(volCity);
    const volState = volCityEntry?.state || '';
    const volZone = volCityEntry?.zone || '';
    const neighboringStates = volState ? NEIGHBORING_STATES[volState] || [] : [];

    const buildUnassignedFilter = (langMode: 'strict' | 'withEnglish' | 'any') => {
      const filter: any = {
        $and: [
          { $or: [{ assignedVolunteer: { $in: ['', null] } }, { assignedVolunteer: { $exists: false } }] },
          { $or: [{ followUpStatus: { $exists: false } }, { followUpStatus: { $nin: TERMINAL_STATUSES } }] },
          { declinedByVolunteers: { $ne: volunteer.name } },
          { $or: [
            { snoozedUntil: { $exists: false } },
            { snoozedUntil: null },
            { snoozedUntil: { $lte: new Date() } },
          ] },
        ],
      };

      if (eventInterest) {
        const escapedEvent = eventInterest.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
        filter.eventInterest = { $regex: new RegExp(escapedEvent, 'i') };
      }

      if (volLangTokens.length > 0 && !eventInterest && langMode !== 'any') {
        const langs =
          langMode === 'withEnglish' && !volLangTokens.some((l) => l.toLowerCase() === 'english')
            ? [...volLangTokens, 'English', '']
            : volLangTokens;
        const patterns = langs.map((l) =>
          l === ''
            ? /^$/
            : new RegExp(`^${l.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
        );
        filter.preferredLanguage = patterns.length === 1 ? patterns[0] : { $in: patterns };
      }

      const volGender = (volunteer.gender || '').trim();
      if (volGender !== 'Female') {
        filter.gender = { $in: ['Male', 'Unknown'] };
      }
      return filter;
    };

    const volCityPrimary = volCity.toLowerCase().split(',')[0].trim();

    // Score across all matching unassigned candidates before slicing so newer
    // same-city seekers (e.g. Nashik) are never hidden behind >30 older seekers
    // from other states. If strict language finds none, progressively relax to English/any.
    let candidates = await Seeker.find(buildUnassignedFilter('strict'), { _id: 1, city: 1 })
      .sort({ addedAt: 1 })
      .limit(2000)
      .lean();

    if (candidates.length === 0 && volLangTokens.length > 0 && !eventInterest) {
      candidates = await Seeker.find(buildUnassignedFilter('withEnglish'), { _id: 1, city: 1 })
        .sort({ addedAt: 1 })
        .limit(2000)
        .lean();
    }
    if (candidates.length === 0 && volLangTokens.length > 0 && !eventInterest) {
      candidates = await Seeker.find(buildUnassignedFilter('any'), { _id: 1, city: 1 })
        .sort({ addedAt: 1 })
        .limit(2000)
        .lean();
    }

    const scored: { _id: any; ring: number }[] = candidates.map((c: any) => {
      const rawCity = String(c.city || '').trim().toLowerCase();
      const rawPrimary = rawCity.split(',')[0].trim();
      const entry = resolveCity(rawCity);
      let ring = 4;
      if (volCityPrimary && (rawPrimary === volCityPrimary || (entry && entry.name.toLowerCase() === volCity.toLowerCase()))) {
        ring = 0;
      } else if (entry && volCityEntry && entry.name.toLowerCase() === volCityEntry.name.toLowerCase() && entry.state === volCityEntry.state) {
        ring = 0;
      } else if (entry && volState) {
        if (entry.state === volState) {
          ring = 1;
        } else if (neighboringStates.includes(entry.state)) {
          ring = 2;
        } else if (volZone && entry.zone === volZone) {
          ring = 3;
        }
      }
      return { _id: c._id, ring };
    });

    scored.sort((a, b) => a.ring - b.ring);

    const claimTarget = Math.min(requestedCount, maxAllowed);
    const claimedIds: string[] = [];
    for (const candidate of scored.slice(0, claimTarget)) {
      const seeker = await Seeker.findOneAndUpdate(
        {
          _id: candidate._id,
          $or: [{ assignedVolunteer: { $in: ['', null] } }, { assignedVolunteer: { $exists: false } }],
          followUpStatus: { $nin: TERMINAL_STATUSES },
          declinedByVolunteers: { $ne: volunteer.name },
        },
        {
          $set: { assignedVolunteer: volunteer.name, assignedAt: new Date() },
          $unset: {
            snoozedUntil: '',
            volunteerFollowUpCompletedAt: '',
            volunteerFollowUpCompletedBy: '',
            releaseReason: '',
          },
        },
        { new: true, projection: { _id: 1 } }
      );
      if (seeker) {
        claimedIds.push(seeker._id.toString());
      }
    }

    const rawClaimedSeekers = await Seeker.find({
      assignedVolunteer: volunteer.name,
      $or: [{ volunteerFollowUpCompletedAt: { $exists: false } }, { volunteerFollowUpCompletedAt: null }],
    }, seekerProjection()).sort({ addedAt: 1 }).limit(12).lean();

    const seekers = (rawClaimedSeekers as any[]).map((s) => ({
      ...s,
      followUpStatus: normalizeFollowUpStatus(s.followUpStatus),
    }));

    return NextResponse.json(
      {
        data: seekers,
        claimed: claimedIds.length,
        count: claimedIds.length,
        ...(claimedIds.length === 0
          ? { message: 'No unassigned seekers are currently available to claim.' }
          : {}),
      },
      { status: 200 }
    );
  } catch (error) {
    console.error('Failed to claim seeker batch:', error);
    return NextResponse.json({ error: 'Failed to claim seeker batch.' }, { status: 500 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const { volunteer } = await getVolunteer();

    if (!volunteer || !hasFollowUpAccess(volunteer)) {
      return NextResponse.json(
        { error: 'You need an approved Follow-up volunteer profile to update seekers.' },
        { status: 403 }
      );
    }

    const body = await request.json();
    const seekerId = String(body.seekerId || '').trim();

    if (!seekerId) {
      return NextResponse.json({ error: 'Seeker ID is required.' }, { status: 400 });
    }

    const action = String(body.action || '').trim().toLowerCase();
    if (action === 'release') {
      const releaseReason = String(body.releaseReason || '').trim().slice(0, 200);
      const releaseUpdate: any = {
        $set: {
          assignedVolunteer: '',
          ...(releaseReason ? { releaseReason } : {}),
        },
        $addToSet: {
          declinedByVolunteers: volunteer.name,
        },
        $unset: {
          assignedAt: '',
          snoozedUntil: '',
          snoozedBy: '',
          snoozeReason: '',
          volunteerFollowUpCompletedAt: '',
          volunteerFollowUpCompletedBy: '',
        },
      };

      const releasedSeeker = await Seeker.findOneAndUpdate(
        {
          _id: seekerId,
          assignedVolunteer: volunteer.name,
        },
        releaseUpdate,
        { new: true, projection: seekerProjection() }
      );

      if (!releasedSeeker) {
        return NextResponse.json({ error: 'Seeker not found in your assigned batch.' }, { status: 404 });
      }

      return NextResponse.json({ data: releasedSeeker, released: true }, { status: 200 });
    }

    const status = normalizeFollowUpStatus(body.followUpStatus);
    const isCompletedOrFollowUp = status !== 'New';

    const update: any = {
      $set: {
        followUpStatus: status,
        seekerPhase: String(body.seekerPhase || '').trim(),
        lastContactDate: body.lastContactDate ? new Date(body.lastContactDate) : new Date(),
        preferredLanguage: String(body.preferredLanguage || 'English').trim(),
        eventInterest: String(body.eventInterest || '').trim(),
        centerInterest: String(body.centerInterest || '').trim(),
        notes: String(body.notes || '').trim(),
      },
      $unset: {
        assignedAt: '',
      },
    };

    if (isCompletedOrFollowUp) {
      update.$set.assignedVolunteer = '';
      // Keep the volunteer's attribution on terminal statuses too, so per-volunteer
      // dashboards can count established / not-interested outcomes cleanly.
      update.$set.volunteerFollowUpCompletedAt = new Date();
      update.$set.volunteerFollowUpCompletedBy = volunteer.name;
      if (isTerminalStatus(status)) {
        update.$unset = {
          assignedAt: '',
          snoozedUntil: '',
          snoozedBy: '',
          snoozeReason: '',
        };
      } else {
        const snoozeDays = body.snoozeDays ?? defaultSnoozeDaysForStatus(status);
        update.$set.snoozedUntil = computeSnoozedUntil(new Date(), snoozeDays);
        update.$set.snoozedBy = volunteer.name;
        if (body.snoozeReason) {
          update.$set.snoozeReason = String(body.snoozeReason).trim();
        }
      }
    } else {
      update.$set.volunteerFollowUpCompletedAt = new Date();
      update.$set.volunteerFollowUpCompletedBy = volunteer.name;
    }

    const seeker = await Seeker.findOneAndUpdate(
      {
        _id: seekerId,
        assignedVolunteer: volunteer.name,
      },
      update,
      { new: true, projection: seekerProjection() }
    );

    if (!seeker) {
      return NextResponse.json({ error: 'Seeker not found in your assigned batch.' }, { status: 404 });
    }

    return NextResponse.json({ data: seeker }, { status: 200 });
  } catch (error) {
    console.error('Failed to update seeker follow-up:', error);
    return NextResponse.json({ error: 'Failed to update seeker follow-up.' }, { status: 500 });
  }
}
