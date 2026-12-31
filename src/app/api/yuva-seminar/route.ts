import crypto from "crypto";
import bcrypt from "bcryptjs";
import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { exactEmailMatch, normalizeEmail } from "@/lib/auth";
import { enforceJourneyRateLimit } from "@/lib/journeySecurity";
import { parseDateOfBirth } from "@/lib/yuva";
import {
  formatIstTimestamp,
  isWithinSeminarAutoWindow,
  normalizeSeminarPhone,
  SEMINAR_WINDOW_LABEL,
  SEMINAR_YUVA_END,
  SEMINAR_YUVA_START,
} from "@/lib/seminarOnboarding";
import { User } from "@/models/User";
import { VolunteerProfile } from "@/models/VolunteerProfile";
import { YuvaApplication } from "@/models/YuvaApplication";
import { sendAdminNotification } from "@/config/mail";
import { inferGender } from "@/lib/gender-inference";
import {
  ensureYuvaProfileForUser,
  parseVolunteerInterests,
} from "@/lib/yuvaDirectorySync";

export const dynamic = "force-dynamic";

export async function GET() {
  const now = new Date();
  return NextResponse.json(
    {
      status: 200,
      windowActive: isWithinSeminarAutoWindow(now),
      startsAt: SEMINAR_YUVA_START.toISOString(),
      endsAt: SEMINAR_YUVA_END.toISOString(),
      windowLabel: SEMINAR_WINDOW_LABEL,
      serverTime: now.toISOString(),
      serverTimeIst: formatIstTimestamp(now),
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  await connect();

  const body = await request.json().catch(() => ({}));
  const name = String(body.name || "").trim().slice(0, 100);
  const rawEmail = String(body.email || "").trim();
  const normalizedEmail = normalizeEmail(rawEmail);
  const city = String(body.city || "").trim().slice(0, 80);
  const center = String(body.center || "").trim().slice(0, 100);
  const interests = String(body.interests || "").trim().slice(0, 500);
  const rawDob = String(body.dateOfBirth || "").trim();
  const { tenDigit, whatsapp, candidates } = normalizeSeminarPhone(body.phone || body.whatsappNumber);

  if (name.length < 2) {
    return NextResponse.json(
      { message: "Please enter your full name (at least 2 characters)." },
      { status: 400 }
    );
  }
  if (!normalizedEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    return NextResponse.json(
      { message: "Please enter a valid email address." },
      { status: 400 }
    );
  }
  if (whatsapp.replace(/\D/g, "").length < 10) {
    return NextResponse.json(
      { message: "Please enter a valid 10-digit WhatsApp / mobile number." },
      { status: 400 }
    );
  }
  if (city.length < 2) {
    return NextResponse.json(
      { message: "Please enter your city or district." },
      { status: 400 }
    );
  }

  let parsedDob: Date | null = null;
  if (rawDob) {
    parsedDob = parseDateOfBirth(rawDob);
    if (!parsedDob) {
      return NextResponse.json(
        { message: "Please enter a valid date of birth." },
        { status: 400 }
      );
    }
  }

  // Generous per-attendee rate limit so auditorium Wi-Fi / shared IPs are never blocked.
  const rateLimit = await enforceJourneyRateLimit({
    request,
    routeKey: "yuva:seminar-onboarding",
    windowMs: 60 * 60 * 1000,
    maxRequests: 120,
    extraFingerprintParts: [normalizedEmail, tenDigit || whatsapp],
  });
  if (!rateLimit.allowed) {
    return NextResponse.json({ message: rateLimit.message }, { status: rateLimit.status });
  }

  const submittedAt = new Date();
  const submittedAtIst = formatIstTimestamp(submittedAt);
  const autoApproved = isWithinSeminarAutoWindow(submittedAt);

  // Match existing user by email first, then phone candidates
  let user = (await User.findOne({ email: exactEmailMatch(normalizedEmail) })) as any;
  if (!user && candidates.length > 0) {
    user = (await User.findOne({ phone: { $in: candidates } })) as any;
  }

  const phoneValueToStore = tenDigit || whatsapp;
  const phoneOwner =
    phoneValueToStore && candidates.length > 0
      ? await User.findOne({ phone: { $in: candidates } }, { _id: 1 }).lean()
      : null;

  if (user) {
    if (!user.name || user.name === "Sahaja Yogi") user.name = name;
    if (!user.city) user.city = city;
    if (center && !user.centerInterest) user.centerInterest = center;
    if (parsedDob && !user.dateOfBirth) user.dateOfBirth = parsedDob;
    if (!user.phone && phoneValueToStore && !phoneOwner) {
      user.phone = phoneValueToStore;
    }
    if (autoApproved) {
      user.isYuvaShakti = true;
      const currentRole = String(user.role || "").trim().toLowerCase();
      if (currentRole !== "admin") {
        user.role = "Volunteer";
      }
    }
    await user.save();
  } else {
    const randomPassword = bcrypt.hashSync(crypto.randomBytes(24).toString("hex"), 10);
    const createPayload: Record<string, any> = {
      name,
      email: normalizedEmail,
      password: randomPassword,
      seminarPreRegistered: true,
      role: autoApproved ? "Volunteer" : "User",
      city,
      centerInterest: center,
      isYuvaShakti: autoApproved,
    };
    if (parsedDob) {
      createPayload.dateOfBirth = parsedDob;
    }
    if (phoneValueToStore && !phoneOwner) {
      createPayload.phone = phoneValueToStore;
    }
    user = await User.create(createPayload);
  }

  if (autoApproved) {
    const { interests: volunteerInterests, roles: volunteerRoles } =
      parseVolunteerInterests(interests);
    const resolvedGender = inferGender(name);
    await VolunteerProfile.findOneAndUpdate(
      { email: exactEmailMatch(normalizedEmail) },
      {
        $set: {
          userId: user._id,
          name,
          email: normalizedEmail,
          phone: phoneValueToStore || user.phone || "",
          city,
          gender: resolvedGender,
          isActive: true,
          ...(interests ? { notes: `Seminar interests: ${interests}` } : {}),
        },
        $addToSet: {
          interests: { $each: volunteerInterests },
          roles: { $each: volunteerRoles },
        },
      },
      { upsert: true, new: true }
    ).catch((err) => {
      console.warn("Seminar VolunteerProfile upsert skipped:", err);
    });

    await ensureYuvaProfileForUser(user, {
      interests,
      center,
      city,
      phone: whatsapp,
      forcePublic: true,
    }).catch((err) => {
      console.warn("Seminar YuvaProfile upsert skipped:", err);
    });
  }

  const answers = [
    {
      questionId: "seminar_submitted_at",
      question: "Seminar Form Timestamp (IST)",
      answer: `${submittedAtIst} (${submittedAt.toISOString()})`,
    },
    {
      questionId: "seminar_window",
      question: "Onboarding Window Check",
      answer: autoApproved
        ? `Auto-approved within ${SEMINAR_WINDOW_LABEL}`
        : `Submitted outside ${SEMINAR_WINDOW_LABEL} (queued for admin review)`,
    },
    ...(interests
      ? [
          {
            questionId: "seminar_interests",
            question: "Skills, Arts, Studies, or Mentorship Interests",
            answer: interests,
          },
        ]
      : []),
  ];

  // If the user already has a pending application and submits inside the seminar window, approve it;
  // otherwise avoid creating duplicate pending records unnecessarily or create a clean record with timestamp.
  const existingPending = await YuvaApplication.findOne({
    userId: user._id,
    status: "Pending",
  });

  if (existingPending && autoApproved) {
    existingPending.name = name;
    existingPending.city = city;
    existingPending.center = center || existingPending.center;
    existingPending.whatsappNumber = whatsapp || existingPending.whatsappNumber;
    existingPending.answers = answers;
    existingPending.status = "Approved";
    existingPending.reviewedBy = "seminar-auto-jan1-5";
    existingPending.reviewedAt = submittedAt;
    existingPending.reviewNote = `Auto-onboarded via Seminar QR at ${submittedAtIst}`;
    await existingPending.save();
  } else if (!existingPending) {
    await YuvaApplication.create({
      userId: user._id,
      name,
      email: normalizedEmail,
      city,
      center,
      whatsappNumber: whatsapp,
      answers,
      status: autoApproved ? "Approved" : "Pending",
      reviewedBy: autoApproved ? "seminar-auto-jan1-5" : "",
      reviewedAt: autoApproved ? submittedAt : undefined,
      reviewNote: autoApproved
        ? `Auto-onboarded via Seminar QR at ${submittedAtIst}`
        : `Submitted outside ${SEMINAR_WINDOW_LABEL} at ${submittedAtIst}; awaiting admin decision.`,
      createdAt: submittedAt,
    });
  } else {
    // Already Pending and outside window: update timestamp & info cleanly
    existingPending.name = name;
    existingPending.city = city;
    existingPending.center = center || existingPending.center;
    existingPending.whatsappNumber = whatsapp || existingPending.whatsappNumber;
    existingPending.answers = answers;
    existingPending.reviewNote = `Updated via Seminar QR at ${submittedAtIst}; awaiting admin decision.`;
    await existingPending.save();
  }

  try {
    const subject = autoApproved
      ? "Yuva Seminar Onboarding (Auto-Approved)"
      : "Yuva Onboarding Request (Needs Review)";
    const html = `
      <h2>${subject}</h2>
      <p><strong>Submitted At:</strong> ${submittedAtIst}</p>
      <p><strong>Status:</strong> ${autoApproved ? "Auto-Approved (1–5 Jan Seminar Window)" : "Pending Team Review (Outside Window)"}</p>
      <p><strong>Name:</strong> ${name}<br/>
      <strong>Email:</strong> ${normalizedEmail}<br/>
      <strong>Phone / WhatsApp:</strong> ${whatsapp}<br/>
      <strong>City:</strong> ${city}<br/>
      <strong>Center:</strong> ${center || "-"}<br/>
      <strong>Interests:</strong> ${interests || "-"}</p>
    `;
    await sendAdminNotification(subject, html);
  } catch (err) {
    console.warn("Seminar notification skipped:", err);
  }

  return NextResponse.json(
    {
      status: 201,
      autoApproved,
      submittedAt: submittedAt.toISOString(),
      submittedAtIst,
      windowLabel: SEMINAR_WINDOW_LABEL,
      message: autoApproved
        ? "Welcome! Your Yuva Shakti & Volunteer access is now active. Install the Sadhak app and sign in with Google, Create Account, or Phone OTP using this email/phone to unlock Yuva Connect and Volunteer features right away."
        : "Thank you! Your submission and timestamp have been recorded. Our team will review it and confirm your Yuva Shakti & Volunteer access.",
    },
    { status: 201 }
  );
}
