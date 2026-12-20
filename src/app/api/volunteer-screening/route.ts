import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { exactEmailMatch, getSessionFromRequest, normalizeEmail } from "@/lib/auth";
import { User } from "@/models/User";
import { VolunteerAssessment } from "@/models/VolunteerAssessment";
import { VolunteerRequest } from "@/models/VolunteerRequest";
import { SCREENING_QUESTIONS, MIN_WHY_WORDS } from "@/data/volunteer-screening";
import { scoreAssessment } from "@/lib/volunteer-screening-score";
import { sendAdminNotification } from "@/config/mail";
export const dynamic = "force-dynamic";

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_PATTERN = /^[0-9+\-\s()]{10,18}$/;

export async function POST(request: NextRequest) {
  await connect();

  const body = await request.json();

  const name = String(body.name || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const phone = String(body.phone || "").trim();
  const city = String(body.city || "").trim();
  const interests = Array.isArray(body.interests)
    ? body.interests.map((item: unknown) => String(item).trim()).filter(Boolean)
    : [];
  const availability = String(body.availability || "").trim();
  const experience = String(body.experience || "").trim();
  const answers: Record<string, string> = {};

  const missing: string[] = [];
  if (!name) missing.push("Full name");
  if (!EMAIL_PATTERN.test(email)) missing.push("Valid email address");
  if (!PHONE_PATTERN.test(phone)) missing.push("Valid phone number (at least 10 digits)");
  if (!city) missing.push("City / District");
  if (interests.length === 0) missing.push("At least one area of interest");
  if (!availability) missing.push("Availability");

  if (missing.length > 0) {
    return NextResponse.json(
      { status: 400, message: `Please fix or complete: ${missing.join(", ")}.` },
      { status: 400 }
    );
  }

  // Accept either canonical `answers` map or legacy mobile `screeningAnswers` + `story`
  const incomingAnswers = (body.answers && typeof body.answers === "object" ? body.answers : {}) as Record<string, unknown>;
  const legacyAnswers = (body.screeningAnswers && typeof body.screeningAnswers === "object" ? body.screeningAnswers : {}) as Record<string, unknown>;

  for (const question of SCREENING_QUESTIONS) {
    let rawAnswer = incomingAnswers[question.id];
    if (!rawAnswer && question.id === "why-volunteer") {
      rawAnswer = body.story || body.message;
    } else if (!rawAnswer && question.id === "bandhan-blank") {
      rawAnswer = legacyAnswers.simpleRitual;
    }
    const answer = String(rawAnswer || "").trim();
    if (!answer) {
      return NextResponse.json(
        { status: 400, message: `Please answer: ${question.prompt}` },
        { status: 400 }
      );
    }
    answers[question.id] = answer;
  }

  const { score, maxScore, wordCount } = scoreAssessment(answers);

  if (wordCount < MIN_WHY_WORDS) {
    return NextResponse.json(
      {
        status: 400,
        message: `Please write at least ${MIN_WHY_WORDS} words explaining why you want to volunteer (currently ${wordCount}/${MIN_WHY_WORDS} words).`,
      },
      { status: 400 }
    );
  }

  const existing = await VolunteerAssessment.findOne({ email });
  if (existing) {
    if (existing.status === "Pending") {
      return NextResponse.json(
        { status: 409, message: "You have already submitted your volunteer application. The team will review it soon." },
        { status: 409 }
      );
    }
    if (existing.status === "Approved") {
      return NextResponse.json(
        { status: 409, message: "Your application has already been approved. Thank you for volunteering!" },
        { status: 409 }
      );
    }
  }

  const assessment = await VolunteerAssessment.findOneAndUpdate(
    { email },
    {
      $set: {
        name,
        email,
        phone,
        city,
        interests,
        availability,
        experience,
        answers,
        score,
        maxScore,
        wordCount,
        status: "Pending",
        reviewedAt: null,
      },
    },
    { upsert: true, new: true }
  );

  // Also ensure a matching pending VolunteerRequest exists so the submission shows in Admin Volunteer Requests
  const session = await getSessionFromRequest(request).catch(() => null);
  const matchingUser = session?.id
    ? { _id: session.id }
    : ((await User.findOne({ email: exactEmailMatch(normalizeEmail(email)) }, { _id: 1 }).lean()) as any);

  await VolunteerRequest.findOneAndUpdate(
    { email: exactEmailMatch(normalizeEmail(email)), status: "Pending" },
    {
      $set: {
        ...(matchingUser?._id ? { userId: matchingUser._id } : {}),
        name,
        email: normalizeEmail(email),
        phone,
        city,
        interests,
        availability,
        experience,
        status: "Pending",
      },
    },
    { upsert: true, new: true }
  );

  try {
    await sendAdminNotification(
      "New Volunteer Application & Screening",
      `<h2>New Volunteer Application</h2><p><strong>${name}</strong> (${email}) from <strong>${city}</strong> submitted a volunteer application (${wordCount} words, screening ${score}/${maxScore}).</p>`
    );
  } catch (mailErr) {
    console.warn("Volunteer screening admin notification skipped:", mailErr);
  }

  return NextResponse.json(
    {
      status: 200,
      message: "Thank you! Your volunteer application has been submitted for admin review.",
      data: { id: String(assessment._id), score, maxScore },
    },
    { status: 200 }
  );
}
