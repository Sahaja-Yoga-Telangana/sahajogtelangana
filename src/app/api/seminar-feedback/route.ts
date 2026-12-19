import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { exactEmailMatch, getSessionFromRequest, normalizeEmail } from "@/lib/auth";
import { enforceJourneyRateLimit } from "@/lib/journeySecurity";
import { formatIstTimestamp } from "@/lib/seminarOnboarding";
import { User } from "@/models/User";
import { FeatureRequest } from "@/models/FeatureRequest";
import { sendAdminNotification } from "@/config/mail";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  await connect();

  const body = await request.json().catch(() => ({}));
  const session = await getSessionFromRequest(request).catch(() => null);

  const title = String(body.title || "").trim().slice(0, 140);
  const description = String(body.description || "").trim().slice(0, 2000);
  const category = String(body.category || "Feature Idea").trim().slice(0, 60);
  const useCase = String(body.useCase || "").trim().slice(0, 500);
  const rawName = String(body.name || session?.name || "").trim().slice(0, 100);
  const rawEmail = String(body.email || session?.email || "").trim();
  const normalizedEmail = rawEmail
    ? normalizeEmail(rawEmail)
    : "seminar-feedback@sahajayogatelangana.org";

  if (title.length < 3) {
    return NextResponse.json(
      { message: "Please enter a short title for your feedback or feature idea." },
      { status: 400 }
    );
  }
  if (description.length < 5) {
    return NextResponse.json(
      { message: "Please share a few details about your suggestion or feedback." },
      { status: 400 }
    );
  }

  const rateLimit = await enforceJourneyRateLimit({
    request,
    routeKey: "seminar:feedback",
    windowMs: 60 * 60 * 1000,
    maxRequests: 120,
    extraFingerprintParts: [normalizedEmail, title.slice(0, 30)],
  });
  if (!rateLimit.allowed) {
    return NextResponse.json({ message: rateLimit.message }, { status: rateLimit.status });
  }

  let matchedUser: any = null;
  if (rawEmail && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    matchedUser = await User.findOne(
      { email: exactEmailMatch(normalizedEmail) },
      { _id: 1, name: 1 }
    ).lean();
  }

  const submittedAt = new Date();
  const submittedAtIst = formatIstTimestamp(submittedAt);
  const submitterName = rawName || matchedUser?.name || "Yuva Shakti Attendee";

  const created = await FeatureRequest.create({
    userId: matchedUser?._id,
    name: submitterName,
    email: normalizedEmail,
    title,
    description,
    category,
    useCase: useCase
      ? `${useCase} (Submitted ${submittedAtIst})`
      : `Seminar QR Feedback (${submittedAtIst})`,
    createdAt: submittedAt,
  });

  try {
    const html = `
      <h2>New Yuva Feedback / Feature Request</h2>
      <p><strong>Submitted At:</strong> ${submittedAtIst}</p>
      <table style="border-collapse:collapse;">
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Name</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${submitterName}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Email</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${normalizedEmail}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Category</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${category}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Title</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${title}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Details</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${description}</td></tr>
      </table>
    `;
    await sendAdminNotification("Yuva Feedback / Feature Request", html);
  } catch (err) {
    console.warn("Feedback notification skipped:", err);
  }

  return NextResponse.json(
    {
      status: 201,
      id: String(created._id),
      submittedAtIst,
      message: "Thank you! Your feedback and feature suggestion have been shared with the team.",
    },
    { status: 201 }
  );
}
