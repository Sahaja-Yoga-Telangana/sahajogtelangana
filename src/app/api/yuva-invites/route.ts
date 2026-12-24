import crypto from "crypto";
import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { getYuvaActor } from "@/lib/yuvaAccess";
import { YuvaInvite } from "@/models/YuvaInvite";
import {
  generateInviteToken,
  hashInviteToken,
  isInviteExpired,
  istDayUtcRange,
  INVITE_TTL_MS,
  MAX_ACTIVE_INVITES,
  MAX_DAILY_INVITES,
} from "@/lib/invites";

export const dynamic = "force-dynamic";

function generateShortVouchCode(): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let code = "YS-";
  const bytes = crypto.randomBytes(6);
  for (let i = 0; i < 6; i++) {
    code += chars[bytes[i] % chars.length];
  }
  return code;
}

export async function GET(request: NextRequest) {
  await connect();

  const actor = await getYuvaActor(request);
  if (!actor) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }
  if (!actor.allowed) {
    return NextResponse.json(
      { error: "Only approved Yuva Shaktis can view vouch invites." },
      { status: 403 }
    );
  }

  const invites = await YuvaInvite.find({ createdBy: actor.id })
    .sort({ createdAt: -1 })
    .limit(20)
    .lean();

  const now = Date.now();
  const payload = invites.map((invite: any) => ({
    _id: String(invite._id),
    vouchCode: invite.vouchCode,
    status:
      invite.status === "active" && isInviteExpired(invite)
        ? "expired"
        : invite.status,
    usedByEmail: invite.usedByEmail,
    usedAt: invite.usedAt,
    createdAt: invite.createdAt,
    expiresAt: invite.expiresAt,
    expiresInMs: invite.expiresAt ? Math.max(0, new Date(invite.expiresAt).getTime() - now) : null,
  }));

  const { start: dayStart, end: dayEnd } = istDayUtcRange();
  const [activeCount, todayCount] = await Promise.all([
    YuvaInvite.countDocuments({
      createdBy: actor.id,
      status: "active",
      expiresAt: { $gt: new Date() },
    }),
    YuvaInvite.countDocuments({
      createdBy: actor.id,
      createdAt: { $gte: dayStart, $lt: dayEnd },
    }),
  ]);

  return NextResponse.json(
    {
      invites: payload,
      activeCount,
      maxActiveInvites: MAX_ACTIVE_INVITES,
      todayCount,
      dailyLimit: MAX_DAILY_INVITES,
      dailyRemaining: Math.max(0, MAX_DAILY_INVITES - todayCount),
    },
    { status: 200 },
  );
}

export async function POST(request: NextRequest) {
  await connect();

  const actor = await getYuvaActor(request);
  if (!actor) {
    return NextResponse.json({ error: "Please log in first." }, { status: 401 });
  }
  if (!actor.allowed) {
    return NextResponse.json(
      { error: "Only approved Yuva Shaktis can invite another fellow Yuva Shakti." },
      { status: 403 }
    );
  }

  const now = new Date();
  const { start: dayStart, end: dayEnd } = istDayUtcRange(now);
  const todayCount = await YuvaInvite.countDocuments({
    createdBy: actor.id,
    createdAt: { $gte: dayStart, $lt: dayEnd },
  });

  if (todayCount >= MAX_DAILY_INVITES) {
    return NextResponse.json(
      {
        error: `Daily limit reached: you can invite at most ${MAX_DAILY_INVITES} users per day. Please try again tomorrow.`,
      },
      { status: 429 },
    );
  }

  const activeCount = await YuvaInvite.countDocuments({
    createdBy: actor.id,
    status: "active",
    expiresAt: { $gt: now },
  });

  if (actor.role !== "Admin" && activeCount >= MAX_ACTIVE_INVITES) {
    return NextResponse.json(
      { error: `You already have ${MAX_ACTIVE_INVITES} active Yuva vouch invites. Wait for one to be used or expire.` },
      { status: 429 }
    );
  }

  const token = generateInviteToken();
  const tokenHash = hashInviteToken(token);
  const vouchCode = generateShortVouchCode();
  const expiresAt = new Date(Date.now() + INVITE_TTL_MS);

  await YuvaInvite.create({
    token,
    tokenHash,
    vouchCode,
    expiresAt,
    createdBy: actor.id,
    createdByEmail: actor.email,
    status: "active",
  });

  return NextResponse.json(
    {
      token,
      vouchCode,
      expiresAt,
      message: "Yuva Shakti vouch invite generated.",
    },
    { status: 201 }
  );
}
