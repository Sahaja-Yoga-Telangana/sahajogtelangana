import { NextRequest, NextResponse } from 'next/server';
import { User } from '@/models/User';
import { VolunteerProfile } from '@/models/VolunteerProfile';
import { connect } from '@/database/mongo.config';
import { exactEmailMatch, normalizeEmail, requireAdminSession } from '@/lib/auth';
import { normalizeRole } from '@/lib/roles';
import { computeAgeFromDob, formatDateOfBirthIso, hasYuvaAccess } from '@/lib/yuva';
import { ensureYuvaProfileForUser } from '@/lib/yuvaDirectorySync';
import { inferGender } from '@/lib/gender-inference';

export const dynamic = "force-dynamic";

export const fetchCache = 'force-no-store';
export const revalidate = 60;

export async function GET() {
  try {
    const session = await requireAdminSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connect();

    const rawUsers = (await User.find({}, 'name email role isYuvaShakti dateOfBirth').sort({ name: 1 }).lean()) as any[];
    const users = rawUsers.map((u) => ({
      ...u,
      dateOfBirth: formatDateOfBirthIso(u.dateOfBirth),
      age: computeAgeFromDob(u.dateOfBirth),
      isYuvaShakti: hasYuvaAccess({ role: u.role, isYuvaShakti: u.isYuvaShakti, dateOfBirth: u.dateOfBirth }),
    }));

    return NextResponse.json(users, {
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Failed to fetch users:', error);
    return NextResponse.json(
      { error: 'Failed to fetch users' },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const session = await requireAdminSession();
    if (!session) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    await connect();

    const body = await request.json();
    const userId = String(body.userId || '').trim();
    const role = body.role !== undefined ? normalizeRole(body.role) : undefined;
    const hasIsYuvaField = typeof body.isYuvaShakti === 'boolean';

    if (!userId || (body.role !== undefined && !role) || (body.role === undefined && !hasIsYuvaField)) {
      return NextResponse.json({ error: 'Valid userId and role or isYuvaShakti update are required' }, { status: 400 });
    }

    const updateSet: Record<string, any> = {};
    if (role) updateSet.role = role;
    if (hasIsYuvaField) updateSet.isYuvaShakti = Boolean(body.isYuvaShakti);

    const updatedUser = (await User.findByIdAndUpdate(
      userId,
      { $set: updateSet },
      { new: true }
    ).select('name email role isYuvaShakti phone city language centerInterest avtar dateOfBirth').lean()) as any;

    if (!updatedUser) {
      return NextResponse.json({ error: 'User not found' }, { status: 404 });
    }

    if ((role === 'Volunteer' || role === 'Admin') && updatedUser.email) {
      const normalizedEmail = normalizeEmail(updatedUser.email);
      const existingProfile = (await VolunteerProfile.findOne(
        { email: exactEmailMatch(normalizedEmail) },
        { phone: 1, city: 1, language: 1, gender: 1 }
      ).lean()) as any;
      const resolvedName = updatedUser.name || 'Sahaja Yogi';
      const resolvedGender =
        existingProfile?.gender && existingProfile.gender !== 'Unknown'
          ? existingProfile.gender
          : inferGender(resolvedName);
      await VolunteerProfile.findOneAndUpdate(
        { email: exactEmailMatch(normalizedEmail) },
        {
          $set: {
            userId: updatedUser._id,
            name: resolvedName,
            email: normalizedEmail,
            phone: updatedUser.phone || existingProfile?.phone || '',
            city: updatedUser.city || existingProfile?.city || '',
            language: updatedUser.language || existingProfile?.language || '',
            gender: resolvedGender,
            isActive: true,
          },
          $addToSet: {
            roles: 'Follow-up',
          },
        },
        { upsert: true, new: true }
      );
    }

    if (hasYuvaAccess(updatedUser)) {
      await ensureYuvaProfileForUser(updatedUser, { forcePublic: true }).catch(() => {});
    }

    return NextResponse.json(updatedUser, {
      headers: {
        'Cache-Control': 'no-store',
      },
    });
  } catch (error) {
    console.error('Failed to update user role:', error);
    return NextResponse.json(
      { error: 'Failed to update user role' },
      { status: 500 }
    );
  }
}
