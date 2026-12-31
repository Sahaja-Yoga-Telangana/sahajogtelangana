import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { exactEmailMatch, getSessionFromRequest, normalizeEmail } from "@/lib/auth";
import { User } from "@/models/User";
import { YuvaInvite } from "@/models/YuvaInvite";
import { hashInviteToken, isInviteExpired } from "@/lib/invites";
import { ensureYuvaProfileForUser } from "@/lib/yuvaDirectorySync";

export const dynamic = "force-dynamic";

type RouteContext = { params: { token: string } };

async function findYuvaInvite(tokenOrCode: string) {
  const clean = String(tokenOrCode || "").trim();
  if (!clean) return null;
  const upperCode = clean.toUpperCase();
  return YuvaInvite.findOne({
    $or: [
      { tokenHash: hashInviteToken(clean) },
      { token: clean },
      { vouchCode: upperCode },
    ],
  });
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  await connect();

  const invite = (await findYuvaInvite(params.token)) as any;
  if (!invite) {
    return NextResponse.json({ error: "Vouch invite not found." }, { status: 404 });
  }

  const status = invite.status === "active" && isInviteExpired(invite) ? "expired" : invite.status;

  return NextResponse.json(
    {
      status,
      vouchCode: invite.vouchCode,
      createdByEmail: invite.createdByEmail,
      expiresAt: invite.expiresAt,
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest, { params }: RouteContext) {
  await connect();

  const session = await getSessionFromRequest(request);
  if (!session?.email || !session.id) {
    return NextResponse.json({ error: "Please log in first to redeem this vouch invite." }, { status: 401 });
  }

  const invite = (await findYuvaInvite(params.token)) as any;
  if (!invite) {
    return NextResponse.json({ error: "Vouch invite or code not found." }, { status: 404 });
  }

  if (invite.status !== "active" || isInviteExpired(invite)) {
    return NextResponse.json({ error: "This vouch invite has already been used or expired." }, { status: 400 });
  }

  const normalizedEmail = normalizeEmail(session.email);
  if (invite.createdBy === session.id || invite.createdByEmail === normalizedEmail) {
    return NextResponse.json({ error: "You cannot redeem your own vouch invite." }, { status: 400 });
  }

  const claimed = await YuvaInvite.findOneAndUpdate(
    {
      _id: invite._id,
      status: "active",
      expiresAt: { $gt: new Date() },
    },
    {
      $set: {
        status: "used",
        usedByEmail: normalizedEmail,
        usedAt: new Date(),
      },
    },
    { new: true }
  );

  if (!claimed) {
    return NextResponse.json({ error: "This vouch invite has already been used or expired." }, { status: 400 });
  }

  // Only grants independent isYuvaShakti flag; keeps Volunteer/Yogi/User role unchanged.
  const updatedUser = (await User.findOneAndUpdate(
    { email: exactEmailMatch(normalizedEmail) },
    { $set: { isYuvaShakti: true } },
    { new: true }
  ).lean()) as any;

  if (updatedUser) {
    await ensureYuvaProfileForUser(updatedUser, { forcePublic: true }).catch(() => {});
  }

  return NextResponse.json(
    {
      status: 200,
      message: "Welcome to Yuva Shakti! Your peer vouch was verified.",
      isYuvaShakti: true,
    },
    { status: 200 }
  );
}
