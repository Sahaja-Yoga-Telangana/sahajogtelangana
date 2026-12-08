import { getSessionFromRequest } from "@/lib/auth";
import { normalizeRole } from "@/lib/roles";

export type PaymentReviewer = { id: string; name: string; email: string; role: "Admin" | "Volunteer" };

/** Admins review every payment; Volunteers only payments for events they created. */
export async function getPaymentReviewer(request: Request): Promise<PaymentReviewer | null> {
  const session = await getSessionFromRequest(request);
  const role = normalizeRole(session?.role);
  if (!session || (role !== "Admin" && role !== "Volunteer")) return null;
  return { id: String(session.id), name: session.name || session.email, email: session.email, role };
}

export function reviewerScope(reviewer: PaymentReviewer): Record<string, unknown> {
  return reviewer.role === "Admin" ? {} : { eventCreatedBy: reviewer.id };
}

export function canReviewPayment(reviewer: PaymentReviewer | null, payment: { eventCreatedBy?: string }) {
  if (!reviewer) return false;
  return reviewer.role === "Admin" || (!!payment.eventCreatedBy && payment.eventCreatedBy === reviewer.id);
}
