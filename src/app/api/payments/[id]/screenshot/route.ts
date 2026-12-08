import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { Payment } from "@/models/Payment";
import { canReviewPayment, getPaymentReviewer } from "@/lib/paymentAccess";

export const dynamic = "force-dynamic";

/** The payer's screenshot, for reviewers only. */
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  const reviewer = await getPaymentReviewer(request);
  if (!reviewer) return NextResponse.json({ message: "Not allowed." }, { status: 403 });
  if (!/^[a-f0-9]{24}$/i.test(params.id)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  await connect();
  const payment = await Payment.findById(params.id).select("+screenshot eventCreatedBy").lean();
  if (!payment || !canReviewPayment(reviewer, payment)) return NextResponse.json({ message: "Not found." }, { status: 404 });
  return NextResponse.json({ data: { screenshot: payment.screenshot || "" } });
}
