import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { Payment } from "@/models/Payment";
import { getPaymentReviewer, reviewerScope } from "@/lib/paymentAccess";
import { releaseExpiredPayments } from "@/lib/payments";
import { PAYMENT_STATUSES } from "@/lib/upi";

export const dynamic = "force-dynamic";

const TO_CHECK = ["pending", "problem"];

/** Payments list for Admins (all) and Volunteers (their own events). */
export async function GET(request: NextRequest) {
  const reviewer = await getPaymentReviewer(request);
  if (!reviewer) return NextResponse.json({ message: "Only Admins and Volunteers can see payments." }, { status: 403 });
  await connect();
  await releaseExpiredPayments();

  const { searchParams } = new URL(request.url);
  const view = searchParams.get("status") || "to-check";
  const query: Record<string, unknown> = { ...reviewerScope(reviewer) };
  if (view === "to-check") query.status = { $in: TO_CHECK };
  else if ((PAYMENT_STATUSES as readonly string[]).includes(view)) query.status = view;

  const eventId = searchParams.get("eventId");
  if (eventId) query.eventId = eventId;
  const q = (searchParams.get("q") || "").trim().slice(0, 60);
  if (q) {
    const pattern = new RegExp(q.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"), "i");
    query.$or = [{ code: pattern }, { utr: pattern }, { payerName: pattern }, { payerEmail: pattern }, { receiptNumber: pattern }];
  }

  const [payments, counts] = await Promise.all([
    Payment.find(query).sort({ updatedAt: -1 }).limit(200).lean(),
    Payment.aggregate([{ $match: reviewerScope(reviewer) }, { $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);

  const countByStatus: Record<string, number> = {};
  for (const row of counts) countByStatus[row._id] = row.count;

  return NextResponse.json({
    data: payments.map((p: any) => ({
      id: String(p._id),
      code: p.code,
      status: p.status,
      eventId: p.eventId,
      eventTitle: p.eventTitle,
      receiptNumber: p.receiptNumber,
      payerName: p.payerName,
      payerEmail: p.payerEmail,
      participants: p.participants,
      baseAmountPaise: p.baseAmountPaise,
      amountPaise: p.amountPaise,
      utr: p.utr,
      utrSource: p.utrSource,
      hasScreenshot: !!p.hasScreenshot,
      upiId: p.upiId || "",
      ownAccount: !!p.ownAccount,
      confirmSource: p.confirmSource,
      reviewedBy: p.reviewedBy,
      reviewNote: p.reviewNote,
      createdAt: p.createdAt,
      proofSubmittedAt: p.proofSubmittedAt || null,
      confirmedAt: p.confirmedAt || null,
    })),
    counts: { ...countByStatus, "to-check": TO_CHECK.reduce((sum, s) => sum + (countByStatus[s] || 0), 0) },
    canManageSettings: reviewer.role === "Admin",
  });
}
