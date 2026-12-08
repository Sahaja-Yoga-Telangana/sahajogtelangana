import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import { connect } from "@/database/mongo.config";
import { Event } from "@/models/Event";
import {
  canAttendEvent,
  canManageEvent,
  getEventActor,
  sanitizeEventInput,
  serializeEvent,
} from "@/lib/eventAccess";
import { canExportEventAttendees } from "@/lib/eventExport";
import { getUpiSettings, isUpiCollectionOn } from "@/lib/payments";
export const dynamic = "force-dynamic";

connect();

type RouteContext = { params: { id: string } };

function buildUpcomingBoundary() {
  const currentDate = new Date();
  const currentDayStart = new Date(currentDate);
  currentDayStart.setHours(0, 0, 0, 0);
  return currentDayStart;
}

function isUpcomingEvent(event: { date: string | Date; endDate?: string | Date | null }, currentDayStart: Date) {
  const endDate = event.endDate ? new Date(event.endDate) : null;
  if (endDate && !Number.isNaN(endDate.getTime())) {
    return endDate >= currentDayStart;
  }

  const startDate = new Date(event.date);
  return !Number.isNaN(startDate.getTime()) && startDate >= currentDayStart;
}

function notFound() {
  return NextResponse.json({ status: 404, message: "Event not found" }, { status: 404 });
}

async function findEvent(id: string) {
  if (!mongoose.Types.ObjectId.isValid(id)) return null;
  return Event.findById(id);
}

export async function GET(_request: NextRequest, { params }: RouteContext) {
  try {
    const actor = await getEventActor();
    const event = await findEvent(params.id);
    if (!event) return notFound();

    // Owners and admins can always open their events (including past/inactive ones).
    if (!canManageEvent(actor, event)) {
      if (!canAttendEvent(actor?.role, event)) {
        // Signed-in seekers get a clear reason; guests get a plain 404 so the event isn't advertised.
        if (actor) {
          return NextResponse.json({
            status: 403,
            message: "This event is for Sahaja Yogis only.",
          }, { status: 403 });
        }
        return notFound();
      }

      // Guests only see active, upcoming events. Signed-in users can still open
      // past events (e.g. for receipts), as before.
      const isAllowedPublicly =
        event.isActive !== false && isUpcomingEvent(event, buildUpcomingBoundary());
      if (!actor && !isAllowedPublicly) {
        return notFound();
      }
    }

    const canExportAttendees = await canExportEventAttendees(actor, event);
    // True when registrations pay through the UPI flow (the event's switch is on and a UPI ID is set).
    const upiPaymentReady = event.collectUpiPayment ? isUpiCollectionOn(event, await getUpiSettings()) : false;

    return NextResponse.json({
      status: 200,
      message: "Event fetched successfully",
      data: {
        ...serializeEvent(event),
        canExportAttendees,
        upiPaymentReady,
      },
    }, { status: 200 });
  } catch (error) {
    console.error("Error fetching event:", error);
    return NextResponse.json({
      status: 500,
      message: "Unable to fetch event right now.",
    }, { status: 500 });
  }
}

/** PUT — Admins can edit any event; Volunteers only events they created. */
export async function PUT(request: NextRequest, { params }: RouteContext) {
  try {
    const actor = await getEventActor();
    const existing = await findEvent(params.id);
    if (!existing) return notFound();

    if (!canManageEvent(actor, existing)) {
      return NextResponse.json({
        status: 403,
        message: "Unauthorized: You can only edit events you created",
      }, { status: 403 });
    }

    const body = await request.json();
    const result = sanitizeEventInput(body, { isCreate: false, canSetPaymentAccount: actor?.role === "Admin" });
    if ("error" in result) {
      return NextResponse.json({ status: 400, message: result.error }, { status: 400 });
    }

    const updatedEvent = await Event.findByIdAndUpdate(
      params.id,
      { $set: result.data },
      { new: true, runValidators: true }
    );

    if (!updatedEvent) return notFound();

    return NextResponse.json({
      status: 200,
      message: "Event updated successfully",
      data: serializeEvent(updatedEvent),
    }, { status: 200 });
  } catch (error: any) {
    console.error("Error updating event:", error);
    if (error?.name === "ValidationError") {
      return NextResponse.json({ status: 400, message: error.message }, { status: 400 });
    }
    return NextResponse.json({
      status: 500,
      message: "Unable to update event right now.",
    }, { status: 500 });
  }
}

/** DELETE — Admins can delete any event; Volunteers only events they created. */
export async function DELETE(_request: NextRequest, { params }: RouteContext) {
  try {
    const actor = await getEventActor();
    const existing = await findEvent(params.id);
    if (!existing) return notFound();

    if (!canManageEvent(actor, existing)) {
      return NextResponse.json({
        status: 403,
        message: "Unauthorized: You can only delete events you created",
      }, { status: 403 });
    }

    await Event.findByIdAndDelete(params.id);

    return NextResponse.json({
      status: 200,
      message: "Event deleted successfully",
    }, { status: 200 });
  } catch (error) {
    console.error("Error deleting event:", error);
    return NextResponse.json({
      status: 500,
      message: "Unable to delete event right now.",
    }, { status: 500 });
  }
}
