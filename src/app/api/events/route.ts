import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { Event } from "@/models/Event";
import {
  audienceFilter,
  canCreateEvents,
  getEventActor,
  sanitizeEventInput,
  serializeEvent,
  stateFilter,
} from "@/lib/eventAccess";

import { notifyUsersForEvent } from "@/lib/pushNotifications";

export const dynamic = "force-dynamic";

export const revalidate = 60;

const MAX_LIMIT = 500;

connect();

function buildUpcomingQueryBoundary() {
  const currentDate = new Date();
  const currentDayStart = new Date(currentDate);
  currentDayStart.setHours(0, 0, 0, 0);
  return currentDayStart;
}

function upcomingEventQuery(currentDayStart: Date) {
  return {
    $or: [
      { endDate: { $gte: currentDayStart } },
      { endDate: { $exists: false }, date: { $gte: currentDayStart } },
      { endDate: null, date: { $gte: currentDayStart } },
    ],
  };
}

/**
 * GET /api/events
 *   ?limit=10           max events (capped at 500)
 *   &state=Telangana    only events in this state (+ online events); omit for all states
 *   &mine=true          only events created by the caller (Admin/Volunteer)
 *   &includePast=true   include finished events (Admin, or own events with mine=true)
 *   &includeInactive=true
 *
 * Seekers and guests only see "seekers" events; Yogi/Volunteer/Admin see all.
 */
export async function GET(request: NextRequest) {
  try {
    const actor = await getEventActor();
    const currentDayStart = buildUpcomingQueryBoundary();

    const { searchParams } = request.nextUrl;
    const parsedLimit = parseInt(searchParams.get("limit") || "10", 10);
    const limit = Number.isFinite(parsedLimit) && parsedLimit > 0 ? Math.min(parsedLimit, MAX_LIMIT) : 10;
    const includePast = searchParams.get("includePast") === "true";
    const includeInactive = searchParams.get("includeInactive") === "true";
    const mine = searchParams.get("mine") === "true";
    const state = searchParams.get("state")?.trim() || null;

    const isAdmin = actor?.role === "Admin";
    const canListOwn = mine && canCreateEvents(actor?.role);

    if (mine && !canListOwn) {
      return NextResponse.json({ status: 403, message: "Unauthorized" }, { status: 403 });
    }

    if ((includePast || includeInactive) && !isAdmin && !canListOwn) {
      return NextResponse.json({ status: 403, message: "Unauthorized" }, { status: 403 });
    }

    const clauses: Record<string, unknown>[] = [];

    if (!includeInactive) clauses.push({ isActive: true });
    if (!includePast) clauses.push(upcomingEventQuery(currentDayStart));
    if (canListOwn && actor) clauses.push({ createdBy: actor.id });

    const audience = audienceFilter(actor?.role);
    if (audience) clauses.push(audience);

    const byState = stateFilter(state);
    if (byState) clauses.push(byState);

    const query = clauses.length ? { $and: clauses } : {};

    const events = await Event.find(query).sort({ date: 1 }).limit(limit);

    return NextResponse.json({
      status: 200,
      message: "Events fetched successfully",
      data: events.map(serializeEvent),
    }, { status: 200 });
  } catch (error) {
    console.error("Error fetching events:", error);
    return NextResponse.json({
      status: 500,
      message: "Unable to fetch events right now.",
    }, { status: 500 });
  }
}

/** POST /api/events — Admins and Volunteers can create events. */
export async function POST(request: NextRequest) {
  try {
    const actor = await getEventActor();
    if (!actor || !canCreateEvents(actor.role)) {
      return NextResponse.json({
        status: 403,
        message: "Unauthorized: Only admins and volunteers can create events",
      }, { status: 403 });
    }

    const body = await request.json();
    const result = sanitizeEventInput(body, { isCreate: true, canSetPaymentAccount: actor?.role === "Admin" });
    if ("error" in result) {
      return NextResponse.json({ status: 400, message: result.error }, { status: 400 });
    }

    const newEvent = await Event.create({
      ...result.data,
      createdBy: actor.id,
      createdByName: actor.name || actor.email,
    });

    await notifyUsersForEvent(newEvent).catch((err) => {
      console.warn("Event creation push skipped:", err);
    });

    return NextResponse.json({
      status: 201,
      message: "Event created successfully",
      data: serializeEvent(newEvent),
    }, { status: 201 });
  } catch (error: any) {
    console.error("Error creating event:", error);
    if (error?.name === "ValidationError") {
      return NextResponse.json({ status: 400, message: error.message }, { status: 400 });
    }
    return NextResponse.json({
      status: 500,
      message: "Unable to create event right now.",
    }, { status: 500 });
  }
}
