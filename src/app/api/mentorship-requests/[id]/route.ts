import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { getYuvaActor } from "@/lib/yuvaAccess";
import { MentorshipRequest } from "@/models/MentorshipRequest";
import { YUVA_LIMITS } from "@/lib/yuva";
import { notifyUser } from "@/lib/pushNotifications";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  await connect();

  const actor = await getYuvaActor(request);
  if (!actor) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
  }
  if (!actor.allowed) {
    return NextResponse.json(
      { message: "Yuva Shakti approval is required to respond to mentorship requests." },
      { status: 403 }
    );
  }

  const resolvedParams = await context.params;
  const id = String(resolvedParams?.id || "").trim();
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ message: "Invalid request ID." }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const action = String(body.action || "").trim().toLowerCase();
  if (!["accept", "decline", "cancel"].includes(action)) {
    return NextResponse.json({ message: "Invalid action." }, { status: 400 });
  }

  const doc = await MentorshipRequest.findById(id);
  if (!doc) {
    return NextResponse.json({ message: "Request not found." }, { status: 404 });
  }

  if (doc.status !== "pending") {
    return NextResponse.json(
      { message: "This request has already been handled." },
      { status: 400 }
    );
  }

  if (action === "cancel") {
    if (String(doc.requesterId) !== String(actor.id)) {
      return NextResponse.json(
        { message: "Only the requester can cancel this request." },
        { status: 403 }
      );
    }
    doc.status = "cancelled";
    doc.respondedAt = new Date();
    await doc.save();

    return NextResponse.json(
      {
        status: 200,
        message: "Request cancelled.",
        request: {
          id: String(doc._id),
          status: doc.status,
          respondedAt: doc.respondedAt.toISOString(),
        },
      },
      { status: 200 }
    );
  }

  if (String(doc.mentorId) !== String(actor.id)) {
    return NextResponse.json(
      { message: "Only the mentor can respond to this request." },
      { status: 403 }
    );
  }

  const mentorNote = String(body.mentorNote || "").trim().slice(0, YUVA_LIMITS.mentorshipNote);
  // Mutual contact details (email + WhatsApp) share upon acceptance by default unless explicitly opted out.
  const shareContact =
    action === "accept"
      ? body.shareContact === undefined
        ? true
        : Boolean(body.shareContact)
      : false;

  doc.status = action === "accept" ? "accepted" : "declined";
  doc.mentorNote = mentorNote;
  doc.shareContact = shareContact;
  doc.respondedAt = new Date();
  await doc.save();

  await notifyUser({
    userId: String(doc.requesterId),
    type: action === "accept" ? "mentorship_accepted" : "mentorship_declined",
    title:
      action === "accept"
        ? "Yuva Connect Request Accepted"
        : "Yuva Connect Request Update",
    body:
      action === "accept"
        ? `${actor.name || "Your mentor"} accepted your guidance request on ${doc.topic}. Open Connections to connect.`
        : `${actor.name || "The mentor"} could not take up your request on ${doc.topic} right now.`,
    data: {
      screen: "mentorship",
      subMode: action === "accept" ? "connections" : "requests",
      requestId: String(doc._id),
    },
  });

  return NextResponse.json(
    {
      status: 200,
      message:
        action === "accept"
          ? "Request accepted. You can now connect directly."
          : "Request declined.",
      request: {
        id: String(doc._id),
        status: doc.status,
        mentorNote: doc.mentorNote,
        shareContact: doc.shareContact,
        respondedAt: doc.respondedAt.toISOString(),
      },
    },
    { status: 200 }
  );
}
