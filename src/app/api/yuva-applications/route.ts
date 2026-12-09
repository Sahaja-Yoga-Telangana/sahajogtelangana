import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { getYuvaActor } from "@/lib/yuvaAccess";
import { enforceJourneyRateLimit } from "@/lib/journeySecurity";
import { YuvaApplication } from "@/models/YuvaApplication";
import { sendAdminNotification } from "@/config/mail";
import {
  YUVA_APPLICATION_QUESTIONS,
  YUVA_MAX_ANSWER_CHARS,
  YUVA_MIN_ANSWER_CHARS,
} from "@/data/yuva-application";
import { normalizeWhatsappNumber } from "@/lib/yuva";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  await connect();

  const actor = await getYuvaActor(request);
  if (!actor) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }

  const latest = await YuvaApplication.findOne({ userId: actor.id })
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json(
    {
      status: 200,
      isYuvaShakti: actor.allowed,
      isYuvaByAge: actor.isYuvaByAge,
      dateOfBirth: actor.dateOfBirth,
      age: actor.age,
      role: actor.role,
      application: latest
        ? {
            id: String((latest as any)._id),
            status: (latest as any).status,
            reviewNote: (latest as any).reviewNote || "",
            createdAt: (latest as any).createdAt,
            reviewedAt: (latest as any).reviewedAt || null,
          }
        : null,
    },
    { status: 200 }
  );
}

export async function POST(request: NextRequest) {
  await connect();

  const actor = await getYuvaActor(request);
  if (!actor) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }

  if (actor.allowed) {
    return NextResponse.json(
      { message: "Your account already has Yuva Shakti access." },
      { status: 400 }
    );
  }

  if (!actor.dateOfBirth) {
    return NextResponse.json(
      { message: "Please add your Date of Birth in Profile to check Yuva Shakti eligibility (ages 12–28)." },
      { status: 403 }
    );
  }

  if (!actor.isYuvaByAge) {
    return NextResponse.json(
      { message: "Only yogis and seekers aged 12–28 are eligible to apply for Yuva Shakti." },
      { status: 403 }
    );
  }

  const rateLimit = await enforceJourneyRateLimit({
    request,
    routeKey: "yuva:application",
    windowMs: 60 * 60 * 1000,
    maxRequests: 6,
    extraFingerprintParts: [actor.id],
  });
  if (!rateLimit.allowed) {
    return NextResponse.json({ message: rateLimit.message }, { status: rateLimit.status });
  }

  const existingPending = await YuvaApplication.findOne(
    { userId: actor.id, status: "Pending" },
    { _id: 1 }
  ).lean();
  if (existingPending) {
    return NextResponse.json(
      { message: "You already have a Yuva Shakti application under admin review." },
      { status: 409 }
    );
  }

  const body = await request.json().catch(() => ({}));
  const name = String(body.name || actor.name || "").trim().slice(0, 100);
  const city = String(body.city || actor.city || "").trim().slice(0, 80);
  const center = String(body.center || actor.centerInterest || "").trim().slice(0, 100);
  const whatsappNumber = normalizeWhatsappNumber(body.whatsappNumber || actor.phone);

  if (!name || !city) {
    return NextResponse.json(
      { message: "Please provide your name and city." },
      { status: 400 }
    );
  }

  const rawAnswers = body.answers && typeof body.answers === "object" ? body.answers : {};
  const formattedAnswers: { questionId: string; question: string; answer: string }[] = [];

  for (const q of YUVA_APPLICATION_QUESTIONS) {
    const val = String((rawAnswers as Record<string, unknown>)[q.id] || "")
      .trim()
      .slice(0, YUVA_MAX_ANSWER_CHARS);
    if (val.length < YUVA_MIN_ANSWER_CHARS) {
      return NextResponse.json(
        {
          message: `Please answer every question thoughtfully (at least ${YUVA_MIN_ANSWER_CHARS} characters for "${q.label}").`,
        },
        { status: 400 }
      );
    }
    formattedAnswers.push({
      questionId: q.id,
      question: q.prompt,
      answer: val,
    });
  }

  const created = await YuvaApplication.create({
    userId: actor.id,
    name,
    email: actor.email,
    city,
    center,
    whatsappNumber,
    answers: formattedAnswers,
    status: "Pending",
  });

  try {
    const rows = formattedAnswers
      .map(
        (a) =>
          `<p><strong>${a.question}</strong><br/>${a.answer.replace(/</g, "&lt;")}</p>`
      )
      .join("");
    await sendAdminNotification(
      "New Yuva Shakti Application",
      `<h2>Yuva Shakti Application</h2><p><strong>Name:</strong> ${name} (${actor.email})<br/><strong>City:</strong> ${city}<br/><strong>Center:</strong> ${center || "-"}<br/><strong>WhatsApp:</strong> ${whatsappNumber || "-"}</p>${rows}`
    );
  } catch {
    // Non-fatal if mail fails
  }

  return NextResponse.json(
    {
      status: 201,
      message: "Your Yuva Shakti application was submitted for admin review. Jai Shri Mataji.",
      application: {
        id: String(created._id),
        status: created.status,
      },
    },
    { status: 201 }
  );
}
