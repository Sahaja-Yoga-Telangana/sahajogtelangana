import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { exactEmailMatch, normalizeEmail, requireAdminSession } from "@/lib/auth";
import { User } from "@/models/User";
import { VolunteerRequest } from "@/models/VolunteerRequest";
import { VolunteerProfile } from "@/models/VolunteerProfile";
import { notifyUser } from "@/lib/pushNotifications";
export const dynamic = "force-dynamic";

type RouteContext = { params: { id: string } };

export async function PATCH(request: NextRequest, { params }: RouteContext) {
  await connect();

  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 403 });
  }

  const body = await request.json();
  const action = String(body.action || "").trim();
  const requestRecord = await VolunteerRequest.findById(params.id);

  if (!requestRecord) {
    return NextResponse.json({ error: "Volunteer request not found" }, { status: 404 });
  }

  let userPromoted = false;
  let warning: string | undefined;

  if (action === "approve") {
    const normalizedEmail = normalizeEmail(requestRecord.email);

    await VolunteerProfile.findOneAndUpdate(
      { email: exactEmailMatch(normalizedEmail) },
      {
        $set: {
          name: requestRecord.name,
          email: normalizedEmail,
          phone: requestRecord.phone,
          city: requestRecord.city,
          ...(requestRecord.state ? { state: requestRecord.state } : {}),
          ...(Array.isArray(requestRecord.languages) && requestRecord.languages.length > 0
            ? { language: requestRecord.languages.join(", ") }
            : {}),
          interests: requestRecord.interests || [],
          roles: requestRecord.interests || [],
          availability: requestRecord.availability,
          staffingFocus: (requestRecord.interests || []).join(", "),
          notes: requestRecord.experience || "",
          isActive: true,
        },
      },
      { upsert: true, new: true }
    );

    const updatedUser = await User.findOneAndUpdate(
      { email: exactEmailMatch(normalizedEmail) },
      { $set: { role: "Volunteer", email: normalizedEmail } },
      { new: true }
    );

    userPromoted = Boolean(updatedUser);
    if (!updatedUser) {
      warning = `Approved volunteer profile for ${normalizedEmail}, but no matching User account was found to promote.`;
      console.warn("[admin/volunteer-requests] approval matchedCount=0 for email:", normalizedEmail);
    } else {
      console.info("[admin/volunteer-requests] promoted user to Volunteer:", normalizedEmail, String(updatedUser._id));
      await notifyUser({
        userId: String(updatedUser._id),
        type: "account_update",
        title: "Volunteer Access Approved!",
        body: "You now have Volunteer access in Sadhak to help follow up with seekers and create events.",
        data: { screen: "seekers" },
      });
    }

    requestRecord.status = "Approved";
    await requestRecord.save();
  } else if (action === "reject") {
    requestRecord.status = "Rejected";
    await requestRecord.save();

    const normalizedEmail = normalizeEmail(requestRecord.email);
    const matchingUser = normalizedEmail
      ? ((await User.findOne(
          { email: exactEmailMatch(normalizedEmail) },
          { _id: 1 }
        ).lean()) as { _id?: unknown } | null)
      : null;
    if (matchingUser?._id) {
      await notifyUser({
        userId: String(matchingUser._id),
        type: "account_update",
        title: "Volunteer Application Update",
        body: "Your volunteer application was reviewed. Contact your center coordinator for details.",
        data: { screen: "volunteer" },
      });
    }
  } else {
    return NextResponse.json({ error: "Unsupported action" }, { status: 400 });
  }

  return NextResponse.json(
    { status: 200, data: requestRecord, userPromoted, ...(warning ? { warning } : {}) },
    { status: 200 }
  );
}
