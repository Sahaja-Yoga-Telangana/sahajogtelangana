import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { findPaymentForPayer, getUpiSettings, publicPayment, releaseExpiredPayments } from "@/lib/payments";

export const dynamic = "force-dynamic";

/** The payer's view of their payment (needs the key from the registration response or email link). */
export async function GET(request: NextRequest, { params }: { params: { id: string } }) {
  await connect();
  await releaseExpiredPayments();
  const key = new URL(request.url).searchParams.get("key") || "";
  const payment = await findPaymentForPayer(params.id, key);
  if (!payment) return NextResponse.json({ message: "Payment not found." }, { status: 404 });
  return NextResponse.json({ data: publicPayment(payment, await getUpiSettings()) });
}
