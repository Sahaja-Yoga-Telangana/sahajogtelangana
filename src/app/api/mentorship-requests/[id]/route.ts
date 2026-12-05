import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { getSessionFromRequest } from "@/lib/auth";
import { MentorshipRequest } from "@/models/MentorshipRequest";
import { YUVA_LIMITS } from "@/lib/yuva";

export const dynamic = "force-dynamic";

export async function PATCH(
  request: NextRequest,
  context: { params: Promise<{ id: string }> | { id: string } }
) {
  await connect();

  const session = await getSessionFromRequest(request);
  if (!session?.id) {
    return NextResponse.json({ message: "Please log in first." }, { status: 401 });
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
    if (String(doc.requesterId) !== String(session.id)) {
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

  // accept or decline (mentor only)
  if (String(doc.mentorId) !== String(session.id)) {
    return NextResponse.json(
      { message: "Only the mentor can respond to this request." },
      { status: 403 }
    );
  }

  const mentorNote = String(body.mentorNote || "").trim().slice(0, YUVA_LIMITS.mentorshipNote);
  const shareContact = action === "accept" ? Boolean(body.shareContact) : false;

  doc.status = action === "accept" ? "accepted" : "declined";
  doc.mentorNote = mentorNote;
  doc.shareContact = shareContact;
  doc.respondedAt = new Date();
  await doc.save();

  return NextResponse.json(
    {
      status: 200,
      message:
        action === "accept"
          ? "Request accepted. Thank you for guiding a fellow Yuva Shakti."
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
