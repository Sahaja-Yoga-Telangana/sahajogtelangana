import mongoose from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { getSessionFromRequest } from "@/lib/auth";
import { Event } from "@/models/Event";
import { buildEventAttendeesWorkbook, canExportEventAttendees } from "@/lib/eventExport";

export const dynamic = "force-dynamic";

type RouteContext = { params: { id: string } };

export async function GET(request: NextRequest, { params }: RouteContext) {
  try {
    await connect();

    const session = await getSessionFromRequest(request);
    if (!session?.email) {
      return NextResponse.json({ message: "Please log in first." }, { status: 401 });
    }

    const id = String(params.id || "").trim();
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return NextResponse.json({ message: "Event not found." }, { status: 404 });
    }

    const event = (await Event.findById(id).lean()) as any;
    if (!event) {
      return NextResponse.json({ message: "Event not found." }, { status: 404 });
    }

    const allowed = await canExportEventAttendees(session, event);
    if (!allowed) {
      return NextResponse.json(
        { message: "Only admins, event creators, or the event requester can download this sheet." },
        { status: 403 }
      );
    }

    const { buffer, filename } = await buildEventAttendeesWorkbook(event);

    return new NextResponse(new Uint8Array(buffer), {
      status: 200,
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    console.error("Failed to export event attendees:", error);
    return NextResponse.json({ message: "Failed to generate Excel export." }, { status: 500 });
  }
}
