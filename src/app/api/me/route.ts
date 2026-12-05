import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { exactEmailMatch, getSessionFromRequest, normalizeEmail } from "@/lib/auth";
import { User } from "@/models/User";
import { EventRegistration } from "@/models/EventRegistration";
import { Event } from "@/models/Event";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  await connect();

  const session = await getSessionFromRequest(request);
  if (!session?.email) {
    return NextResponse.json({ status: 401, message: "Please log in first." }, { status: 401 });
  }
  const normalizedEmail = normalizeEmail(session.email);

  const user = (await User.findOne({ email: exactEmailMatch(normalizedEmail) }).lean()) as any;
  if (!user) {
    return NextResponse.json({ status: 404, message: "User not found." }, { status: 404 });
  }

  const registrations = (await EventRegistration.find({ email: exactEmailMatch(normalizedEmail) }).lean()) as any[];
  const eventIds = Array.from(new Set(registrations.map((registration) => registration.eventId).filter(Boolean)));
  const liveEvents = (await Event.find({ _id: { $in: eventIds } }, { _id: 1, title: 1 }).lean()) as any[];
  const eventInterest = liveEvents.map((event: any) => event.title).sort((a: string, b: string) => a.localeCompare(b));

  return NextResponse.json({
    status: 200,
    data: {
      name: user.name || "",
      email: user.email,
      city: user.city || "",
      language: user.language || "",
      meditationExperienceLevel: user.meditationExperienceLevel || "",
      phone: user.phoneVerified ? user.phone || "" : "",
      centerInterest: user.centerInterest || "",
      eventInterest,
      role: user.role || "User",
      isYuvaShakti: Boolean(user.isYuvaShakti),
    },
  }, { status: 200 });
}

export async function PATCH(request: NextRequest) {
  await connect();

  const session = await getSessionFromRequest(request);
  if (!session?.email) {
    return NextResponse.json({ status: 401, message: "Please log in first." }, { status: 401 });
  }
  const normalizedEmail = normalizeEmail(session.email);

  const body = await request.json();
  const name = String(body.name || "").trim();
  const city = String(body.city || "").trim();

  if (!name) {
    return NextResponse.json({ status: 400, message: "Name is required." }, { status: 400 });
  }

  // language and experience are optional: only change them when the caller sends them,
  // so the website's profile form (name + city only) doesn't wipe them.
  const update: Record<string, string> = { name, city };
  for (const key of ["language", "meditationExperienceLevel"] as const) {
    if (typeof body[key] === "string") update[key] = body[key].trim().slice(0, 60);
  }

  const user = (await User.findOneAndUpdate(
    { email: exactEmailMatch(normalizedEmail) },
    { $set: update },
    // Never send the password hash or reset tokens back.
    { new: true, projection: { name: 1, email: 1, city: 1, language: 1, meditationExperienceLevel: 1, role: 1 } }
  ).lean()) as any;

  return NextResponse.json({
    status: 200,
    message: "Profile updated successfully.",
    data: user,
  }, { status: 200 });
}
