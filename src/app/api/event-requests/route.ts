import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { EventRequest } from "@/models/EventRequest";
import { getSessionFromRequest, normalizeEmail, exactEmailMatch } from "@/lib/auth";
import { sendAdminNotification } from "@/config/mail";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  try {
    await connect();

    const session = await getSessionFromRequest(request);
    if (!session?.email) {
      return NextResponse.json({ error: "Please log in first." }, { status: 401 });
    }

    const normalizedEmail = normalizeEmail(session.email);
    const items = await EventRequest.find(
      { email: exactEmailMatch(normalizedEmail) },
      {
        _id: 1,
        eventName: 1,
        location: 1,
        proposedStartDate: 1,
        time: 1,
        status: 1,
        approvedEventId: 1,
        adminNotes: 1,
        createdAt: 1,
      }
    )
      .sort({ createdAt: -1 })
      .limit(50)
      .lean();

    return NextResponse.json({ status: 200, data: items }, { status: 200 });
  } catch (error) {
    console.error("Failed to load user event requests:", error);
    return NextResponse.json({ error: "Failed to load your event requests." }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  try {
    await connect();

    const session = await getSessionFromRequest(request);
    if (!session?.email) {
      return NextResponse.json({ error: "Please log in first." }, { status: 401 });
    }

    const body = await request.json();
    const {
      eventName,
      description,
      eventType,
      proposedStartDate,
      proposedEndDate,
      time,
      location,
      googleMapLink,
      contactDetails,
      priceBelow12,
      price12To24,
      price25AndAbove,
      image,
      qrImage,
      state,
      audience,
      additionalNotes,
    } = body;

    if (!eventName || !proposedStartDate || !time || !location) {
      return NextResponse.json({ error: "Event name, date, time, and location are required." }, { status: 400 });
    }

    const eventRequest = await EventRequest.create({
      name: session.name || "",
      email: normalizeEmail(session.email),
      eventName,
      description: description || "",
      eventType: eventType || "",
      state: state || "",
      audience: audience || "",
      proposedStartDate: new Date(proposedStartDate),
      ...(proposedEndDate ? { proposedEndDate: new Date(proposedEndDate) } : {}),
      time,
      location,
      googleMapLink: googleMapLink || "",
      contactDetails: contactDetails || "",
      ...(priceBelow12 !== undefined ? { priceBelow12: Number(priceBelow12) || 0 } : {}),
      ...(price12To24 !== undefined ? { price12To24: Number(price12To24) || 0 } : {}),
      ...(price25AndAbove !== undefined ? { price25AndAbove: Number(price25AndAbove) || 0 } : {}),
      image: image || "",
      qrImage: qrImage || "",
      additionalNotes: additionalNotes || "",
      status: "Pending",
    });

    const html = `
      <h2>New Event Request</h2>
      <p>An event request was submitted for admin review.</p>
      <table style="border-collapse:collapse;">
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Requested By</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${eventRequest.name || "-"}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Email</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${eventRequest.email}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Event Name</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${eventRequest.eventName}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Type</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${eventRequest.eventType || "-"}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Proposed Date</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${new Date(eventRequest.proposedStartDate).toLocaleDateString()}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Time</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${eventRequest.time}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Location</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${eventRequest.location}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Description</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${eventRequest.description || "-"}</td></tr>
        <tr><td style="padding:6px 10px;border:1px solid #ddd;"><strong>Notes</strong></td><td style="padding:6px 10px;border:1px solid #ddd;">${eventRequest.additionalNotes || "-"}</td></tr>
      </table>
    `;

    await sendAdminNotification("New Event Request", html);

    return NextResponse.json(
      { message: "Event request submitted successfully. It will be reviewed by an admin.", data: { id: eventRequest._id } },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to submit event request:", error);
    return NextResponse.json({ error: "Failed to submit event request." }, { status: 500 });
  }
}
