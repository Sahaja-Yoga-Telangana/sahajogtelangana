import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { Payment } from "@/models/Payment";
import { canReviewPayment, getPaymentReviewer } from "@/lib/paymentAccess";
import { reviewPayment } from "@/lib/payments";

export const dynamic = "force-dynamic";

/** Admin (any event) or the event's Volunteer confirms or rejects a payment by hand. */
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const reviewer = await getPaymentReviewer(request);
  if (!reviewer) return NextResponse.json({ message: "Only Admins and Volunteers can review payments." }, { status: 403 });
  if (!/^[a-f0-9]{24}$/i.test(params.id)) return NextResponse.json({ message: "Payment not found." }, { status: 404 });
  await connect();
  const payment = await Payment.findById(params.id);
  if (!payment) return NextResponse.json({ message: "Payment not found." }, { status: 404 });
  if (!canReviewPayment(reviewer, payment)) {
    return NextResponse.json({ message: "You can only review payments for events you created." }, { status: 403 });
  }

  const body = await request.json().catch(() => ({}));
  const action = body.action === "confirm" ? "confirm" : body.action === "reject" ? "reject" : null;
  if (!action) return NextResponse.json({ message: "Choose confirm or reject." }, { status: 400 });
  const note = String(body.note || "").trim().slice(0, 300);
  if (action === "reject" && !note) {
    return NextResponse.json({ message: "Please add a short note saying why." }, { status: 400 });
  }

  const result = await reviewPayment(payment, action, { name: reviewer.name }, note, body.utr ? String(body.utr) : undefined);
  if ("error" in result) return NextResponse.json({ message: result.error }, { status: result.status });
  return NextResponse.json({ data: { id: String(payment._id), status: payment.status, utr: payment.utr } });
}
