import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { PaymentSettings } from "@/models/Payment";
import { getPaymentReviewer } from "@/lib/paymentAccess";
import { isValidUpiId } from "@/lib/upi";

export const dynamic = "force-dynamic";

/** Volunteers see whether UPI is set up (for the event form); Admins see and change the details. */
export async function GET(request: NextRequest) {
  const reviewer = await getPaymentReviewer(request);
  if (!reviewer) return NextResponse.json({ message: "Not allowed." }, { status: 403 });
  await connect();
  const settings = await PaymentSettings.findOne({ key: "upi" }).lean();
  const configured = !!settings?.upiId;
  if (reviewer.role !== "Admin") return NextResponse.json({ data: { configured } });
  return NextResponse.json({
    data: { configured, upiId: settings?.upiId || "", payeeName: settings?.payeeName || "", updatedBy: settings?.updatedBy || "", updatedAt: settings?.updatedAt || null },
  });
}

export async function PUT(request: NextRequest) {
  const reviewer = await getPaymentReviewer(request);
  if (!reviewer || reviewer.role !== "Admin") {
    return NextResponse.json({ message: "Only Admins can change where payments go." }, { status: 403 });
  }
  const body = await request.json().catch(() => ({}));
  const upiId = String(body.upiId || "").trim();
  const payeeName = String(body.payeeName || "").trim().slice(0, 60);
  if (!isValidUpiId(upiId)) return NextResponse.json({ message: "Enter a valid UPI ID, like trustname@hdfcbank." }, { status: 400 });
  if (!payeeName) return NextResponse.json({ message: "Enter the account name payers will see." }, { status: 400 });
  await connect();
  const settings = await PaymentSettings.findOneAndUpdate(
    { key: "upi" },
    { $set: { upiId, payeeName, updatedBy: reviewer.name } },
    { upsert: true, new: true }
  ).lean();
  return NextResponse.json({ data: { configured: true, upiId: settings.upiId, payeeName: settings.payeeName } });
}
