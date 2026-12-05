import * as XLSX from "xlsx";
import { exactEmailMatch, normalizeEmail } from "@/lib/auth";
import { EventRequest } from "@/models/EventRequest";
import { EventRegistration } from "@/models/EventRegistration";
import { Seeker } from "@/models/Seeker";
import { escapeRegex } from "@/lib/yuva";

export async function canExportEventAttendees(
  actor: { id?: string | null; email?: string | null; role?: string | null } | null,
  event: { _id: any; title?: string | null; createdBy?: any }
): Promise<boolean> {
  if (!actor?.email) return false;
  if (String(actor.role || "").trim().toLowerCase() === "admin") return true;
  if (event.createdBy && actor.id && String(event.createdBy) === String(actor.id)) {
    return true;
  }

  const normalizedEmail = normalizeEmail(actor.email);
  const titleRegex = event.title ? new RegExp(`^${escapeRegex(event.title)}$`, "i") : null;

  const orConditions: any[] = [{ approvedEventId: event._id }];
  if (titleRegex) {
    orConditions.push({ eventName: titleRegex });
  }

  const matchedRequest = await EventRequest.findOne(
    {
      email: exactEmailMatch(normalizedEmail),
      status: "Approved",
      $or: orConditions,
    },
    { _id: 1 }
  ).lean();

  return Boolean(matchedRequest);
}

export async function buildEventAttendeesWorkbook(event: {
  _id: any;
  title: string;
}): Promise<{ buffer: Buffer; filename: string; registrationsCount: number; seekersCount: number }> {
  const eventIdStr = String(event._id);
  const titleRegex = event.title ? new RegExp(`^${escapeRegex(event.title)}$`, "i") : null;

  const [registrations, seekers] = await Promise.all([
    EventRegistration.find({ eventId: eventIdStr }).sort({ registeredAt: -1 }).lean(),
    titleRegex
      ? Seeker.find({ eventInterest: titleRegex }).sort({ addedAt: -1 }).lean()
      : [],
  ]);

  const regRows = (registrations as any[]).map((r) => ({
    Name: r.name || "",
    Email: r.email || "",
    City: r.city || "",
    State: r.state || "",
    Age: r.age ?? "",
    "Amount Paid": r.amountPaid ?? 0,
    "Transaction Number": r.transactionNumber || "",
    "Receipt Number": r.receiptNumber || "",
    "Registered At": r.registeredAt ? new Date(r.registeredAt).toISOString().slice(0, 10) : "",
  }));

  const seekerRows = (seekers as any[]).map((s) => ({
    Name: s.name || "",
    Phone: s.phone || "",
    Email: s.email || "",
    City: s.city || "",
    "Preferred Language": s.preferredLanguage || "",
    "Follow-up Status": s.followUpStatus || "",
    "Seeker Phase": s.seekerPhase || "",
    Event: s.eventInterest || event.title || "",
    "Added By": s.addedBy || "",
    "Added At": s.addedAt ? new Date(s.addedAt).toISOString().slice(0, 10) : "",
  }));

  const wb = XLSX.utils.book_new();
  const regSheet = XLSX.utils.json_to_sheet(
    regRows.length > 0 ? regRows : [{ Note: "No registrations recorded for this event yet." }]
  );
  const seekerSheet = XLSX.utils.json_to_sheet(
    seekerRows.length > 0 ? seekerRows : [{ Note: "No seekers recorded for this event yet." }]
  );

  XLSX.utils.book_append_sheet(wb, regSheet, "Registrations");
  XLSX.utils.book_append_sheet(wb, seekerSheet, "Seekers");

  const buffer = XLSX.write(wb, { type: "buffer", bookType: "xlsx" }) as Buffer;
  const slug =
    String(event.title || "event")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/(^-|-$)/g, "") || "event";

  return {
    buffer,
    filename: `${slug}-seekers-registrations.xlsx`,
    registrationsCount: regRows.length,
    seekersCount: seekerRows.length,
  };
}
