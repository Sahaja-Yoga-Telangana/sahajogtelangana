import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { exactEmailMatch, getSessionFromRequest, normalizeEmail } from "@/lib/auth";
import { User } from "@/models/User";
import { EventRegistration } from "@/models/EventRegistration";
import { Event } from "@/models/Event";
import { computeAgeFromDob, formatDateOfBirthIso, hasYuvaAccess, isYuvaAge, parseDateOfBirth } from "@/lib/yuva";
import { resolveYuvaStatusForDob } from "@/lib/yuvaAccess";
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
  const dateOfBirth = formatDateOfBirthIso(user.dateOfBirth);
  const age = computeAgeFromDob(user.dateOfBirth);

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
      dateOfBirth,
      age,
      isYuvaByAge: isYuvaAge(user.dateOfBirth),
      eventInterest,
      role: user.role || "User",
      isYuvaShakti: hasYuvaAccess({ role: user.role, isYuvaShakti: user.isYuvaShakti, dateOfBirth: user.dateOfBirth }),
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

  // language, experience, and dateOfBirth are optional: only change them when the caller sends them,
  // so partial profile updates don't wipe existing fields.
  const updateSet: Record<string, any> = { name, city };
  const updateUnset: Record<string, any> = {};
  for (const key of ["language", "meditationExperienceLevel"] as const) {
    if (typeof body[key] === "string") updateSet[key] = body[key].trim().slice(0, 60);
  }

  if (body.dateOfBirth !== undefined) {
    const rawDob = String(body.dateOfBirth || "").trim();
    if (!rawDob) {
      updateUnset.dateOfBirth = "";
      const existing = (await User.findOne({ email: exactEmailMatch(normalizedEmail) }, { _id: 1 }).lean()) as any;
      if (existing) {
        updateSet.isYuvaShakti = await resolveYuvaStatusForDob(String(existing._id), normalizedEmail, null);
      }
    } else {
      const parsedDob = parseDateOfBirth(rawDob);
      if (!parsedDob) {
        return NextResponse.json(
          { status: 400, message: "Please enter a valid date of birth (DD/MM/YYYY or YYYY-MM-DD)." },
          { status: 400 }
        );
      }
      updateSet.dateOfBirth = parsedDob;
      const existing = (await User.findOne({ email: exactEmailMatch(normalizedEmail) }, { _id: 1 }).lean()) as any;
      updateSet.isYuvaShakti = existing
        ? await resolveYuvaStatusForDob(String(existing._id), normalizedEmail, parsedDob)
        : isYuvaAge(parsedDob);
    }
  }

  const updateOp: Record<string, any> = { $set: updateSet };
  if (Object.keys(updateUnset).length > 0) updateOp.$unset = updateUnset;

  const user = (await User.findOneAndUpdate(
    { email: exactEmailMatch(normalizedEmail) },
    updateOp,
    // Never send the password hash or reset tokens back.
    { new: true, projection: { name: 1, email: 1, city: 1, language: 1, meditationExperienceLevel: 1, role: 1, dateOfBirth: 1, isYuvaShakti: 1 } }
  ).lean()) as any;

  if (!user) {
    return NextResponse.json({ status: 404, message: "User not found." }, { status: 404 });
  }

  return NextResponse.json({
    status: 200,
    message: "Profile updated successfully.",
    data: {
      name: user.name || "",
      email: user.email,
      city: user.city || "",
      language: user.language || "",
      meditationExperienceLevel: user.meditationExperienceLevel || "",
      role: user.role || "User",
      dateOfBirth: formatDateOfBirthIso(user.dateOfBirth),
      age: computeAgeFromDob(user.dateOfBirth),
      isYuvaByAge: isYuvaAge(user.dateOfBirth),
      isYuvaShakti: hasYuvaAccess({ role: user.role, isYuvaShakti: user.isYuvaShakti, dateOfBirth: user.dateOfBirth }),
    },
  }, { status: 200 });
}
