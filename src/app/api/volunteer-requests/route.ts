import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { exactEmailMatch, getSessionFromRequest, normalizeEmail } from "@/lib/auth";
import { VolunteerRequest } from "@/models/VolunteerRequest";
import { sendAdminNotification } from "@/config/mail";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  await connect();

  const session = await getSessionFromRequest(request);
  if (!session?.email) {
    return NextResponse.json({ status: 401, message: "Please log in first." }, { status: 401 });
  }
  const normalizedEmail = normalizeEmail(session.email);
  const existing = await VolunteerRequest.findOne({ email: exactEmailMatch(normalizedEmail) })
    .sort({ createdAt: -1 })
    .lean();

  return NextResponse.json({ status: 200, data: existing || null }, { status: 200 });
}

export async function POST(request: NextRequest) {
  await connect();

  const session = await getSessionFromRequest(request);
  if (!session?.email) {
    return NextResponse.json({ status: 401, message: "Please log in first." }, { status: 401 });
  }
  const normalizedEmail = normalizeEmail(session.email);

  const body = await request.json();
  const interests = Array.isArray(body.interests)
    ? body.interests.map((item: unknown) => String(item).trim()).filter(Boolean)
    : typeof body.skills === "string"
      ? body.skills.split(",").map((item: string) => item.trim()).filter(Boolean)
      : [];
  const languages = Array.isArray(body.languages)
    ? body.languages.map((item: unknown) => String(item).trim()).filter(Boolean)
    : typeof body.language === "string"
      ? body.language.split(",").map((item: string) => item.trim()).filter(Boolean)
      : [];

  const availability = String(body.availability || "").trim();
  const experience = String(body.experience ?? body.message ?? "").trim();

  const missingFields: string[] = [];
  if (!body.phone || !String(body.phone).trim()) missingFields.push("Phone number");
  if (!body.city || !String(body.city).trim()) missingFields.push("City");
  if (interests.length === 0) missingFields.push("At least one area of interest");
  if (!availability) missingFields.push("Availability");

  if (missingFields.length > 0) {
    return NextResponse.json(
      { status: 400, message: `Missing required field(s): ${missingFields.join(", ")}.` },
      { status: 400 }
    );
  }

  const volunteerRequest = await VolunteerRequest.findOneAndUpdate(
    { email: exactEmailMatch(normalizedEmail), status: "Pending" },
    {
      $set: {
        userId: session.id,
        name: session.name || "Sahaja Yogi",
        email: normalizedEmail,
        phone: String(body.phone).trim(),
        city: String(body.city).trim(),
        state: String(body.state || "").trim(),
        languages,
        interests,
        availability,
        experience,
        status: "Pending",
      },
    },
    { upsert: true, new: true }
  );

  const html = `
    <h2>New Volunteer Request</h2>
    <p>A volunteer interest request was submitted for admin review.</p>
    <table style="border-collapse:collapse;">
      <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Name</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${volunteerRequest.name || "-"}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Email</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${volunteerRequest.email}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Phone</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${volunteerRequest.phone}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>City</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${volunteerRequest.city}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Interests</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${volunteerRequest.interests.join(", ") || "-"}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Availability</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${volunteerRequest.availability}</td></tr>
      <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Experience</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${volunteerRequest.experience || "-"}</td></tr>
    </table>
  `;

  await sendAdminNotification("New Volunteer Request", html);

  return NextResponse.json(
    { status: 200, message: "Your volunteer request has been shared with the admin team.", data: volunteerRequest },
    { status: 200 }
  );
}
