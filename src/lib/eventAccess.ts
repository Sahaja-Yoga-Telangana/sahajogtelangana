import { getRequiredSession, exactEmailMatch } from "@/lib/auth";
import { connect } from "@/database/mongo.config";
import { User } from "@/models/User";
import { isValidUpiId } from "@/lib/upi";
import { hasFeatureAccess, normalizeRole, UserRole } from "@/lib/roles";
import { DEFAULT_EVENT_STATE, ONLINE_STATE, isEventState } from "@/lib/indianStates";
import { isEventType } from "@/lib/eventTypes";

/**
 * Who an event is for.
 * - seekers: open to everyone (seekers and Sahaja Yogis)
 * - yogis:   Sahaja Yogis only (roles Yogi, Volunteer, Admin)
 */
export const EVENT_AUDIENCES = ["seekers", "yogis"] as const;
export type EventAudience = (typeof EVENT_AUDIENCES)[number];

export const EVENT_AUDIENCE_LABELS: Record<EventAudience, string> = {
  seekers: "Open to seekers",
  yogis: "Sahaja Yogis only",
};

export function isEventAudience(value: unknown): value is EventAudience {
  return EVENT_AUDIENCES.includes(value as EventAudience);
}

/** Events created before the audience field existed: public programs were open to all, everything else was logged-in only. */
export function defaultAudienceFor(eventType?: string | null): EventAudience {
  return eventType === "public_program" ? "seekers" : "yogis";
}

export function resolveAudience(event: { audience?: string | null; eventType?: string | null }): EventAudience {
  return isEventAudience(event.audience) ? event.audience : defaultAudienceFor(event.eventType);
}

export function resolveState(event: { state?: string | null }): string {
  return event.state ? event.state : DEFAULT_EVENT_STATE;
}

export type EventActor = {
  id: string;
  email: string;
  name?: string | null;
  role: UserRole | null;
};

/**
 * The signed-in caller (website cookie or app Bearer token), with the role read
 * fresh from the database so promotions apply without logging out.
 */
export async function getEventActor(): Promise<EventActor | null> {
  const session = await getRequiredSession();
  if (!session?.user?.email) return null;

  await connect();
  const user = (await User.findOne(
    { email: exactEmailMatch(session.user.email) },
    { _id: 1, role: 1, name: 1, email: 1 }
  ).lean()) as any;

  if (!user) return null;

  return {
    id: String(user._id),
    email: user.email,
    name: user.name ?? session.user.name ?? null,
    role: normalizeRole(user.role),
  };
}

export function canSeeYogiEvents(role?: string | null) {
  const normalized = normalizeRole(role);
  return normalized === "Admin" || normalized === "Volunteer" || normalized === "Yogi";
}

export function canCreateEvents(role?: string | null) {
  const normalized = normalizeRole(role);
  return normalized === "Admin" || normalized === "Volunteer";
}

export function canManageEvent(actor: EventActor | null, event: { createdBy?: unknown }) {
  if (!actor) return false;
  if (actor.role === "Admin") return true;
  return actor.role === "Volunteer" && !!event.createdBy && String(event.createdBy) === actor.id;
}

export function canAttendEvent(role: string | null | undefined, event: { audience?: string | null; eventType?: string | null }) {
  return resolveAudience(event) === "seekers" || canSeeYogiEvents(role);
}

/** Mongo filter: only events this viewer may see. */
export function audienceFilter(role?: string | null): Record<string, unknown> | null {
  if (canSeeYogiEvents(role)) return null;
  return {
    $or: [
      { audience: "seekers" },
      { audience: null, eventType: "public_program" },
    ],
  };
}

/** Mongo filter: events in a state, plus online events. Legacy events without a state count as Telangana. */
export function stateFilter(state?: string | null): Record<string, unknown> | null {
  if (!state) return null;
  const clauses: Record<string, unknown>[] = [{ state }, { state: ONLINE_STATE }];
  if (state === DEFAULT_EVENT_STATE) {
    clauses.push({ state: null }, { state: "" });
  }
  return { $or: clauses };
}

/** Adds resolved state/audience so clients never have to guess for legacy events. */
export function serializeEvent(event: any) {
  const plain = typeof event?.toObject === "function" ? event.toObject() : event;
  return {
    ...plain,
    state: resolveState(plain),
    audience: resolveAudience(plain),
  };
}

const EDITABLE_FIELDS = [
  "title",
  "description",
  "eventType",
  "date",
  "endDate",
  "time",
  "location",
  "googleMapLink",
  "contactDetails",
  "priceBelow12",
  "price12To24",
  "price25AndAbove",
  "image",
  "qrImage",
  "collectUpiPayment",
  "upiId",
  "upiPayeeName",
  "isActive",
  "state",
  "audience",
] as const;

/**
 * Whitelists client input. Ownership fields are never taken from the body.
 * Returns an error string for invalid state/audience/eventType.
 */
export function sanitizeEventInput(
  body: Record<string, any>,
  { isCreate, canSetPaymentAccount = false }: { isCreate: boolean; canSetPaymentAccount?: boolean }
) {
  const data: Record<string, any> = {};
  for (const field of EDITABLE_FIELDS) {
    if (body[field] !== undefined) data[field] = body[field];
  }

  // Only Admins choose where an event's money goes; anyone else's value is ignored.
  if (!canSetPaymentAccount) {
    delete data.upiId;
    delete data.upiPayeeName;
  } else {
    if (data.upiId !== undefined) {
      data.upiId = String(data.upiId || "").trim();
      if (data.upiId && !isValidUpiId(data.upiId)) {
        return { error: "Enter a valid UPI ID for this event, like centre@axisbank, or leave it empty." as const };
      }
    }
    if (data.upiPayeeName !== undefined) data.upiPayeeName = String(data.upiPayeeName || "").trim().slice(0, 60);
  }

  if (isCreate || data.eventType !== undefined) {
    data.eventType = data.eventType || "public_program";
    if (!isEventType(data.eventType)) {
      return { error: "Invalid event type." as const };
    }
  }

  if (data.collectUpiPayment !== undefined) {
    data.collectUpiPayment = data.collectUpiPayment === true || data.collectUpiPayment === "true";
  }

  if (isCreate || data.endDate !== undefined) {
    data.endDate = data.endDate || undefined;
  }

  if (isCreate || data.state !== undefined) {
    data.state = data.state || DEFAULT_EVENT_STATE;
    if (!isEventState(data.state)) {
      return { error: "Please choose a valid state." as const };
    }
  }

  if (isCreate || data.audience !== undefined) {
    data.audience = data.audience || defaultAudienceFor(data.eventType);
    if (!isEventAudience(data.audience)) {
      return { error: "Please choose who the event is for." as const };
    }
  }

  return { data };
}
