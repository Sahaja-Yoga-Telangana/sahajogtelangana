import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { getUpiSettings, publicPayment, submitPaymentProof } from "@/lib/payments";

export const dynamic = "force-dynamic";

/**
 * The payer says they've paid: the UTR (filled in by the app from the UPI app's result, or typed)
 * and/or a screenshot. Emails a "payment to be confirmed" ticket and confirms at once if the bank
 * credit is already known.
 */
export async function POST(request: NextRequest, { params }: { params: { id: string } }) {
  const raw = await request.text();
  if (raw.length > 2_200_000) return NextResponse.json({ message: "The screenshot is too large. Please crop it." }, { status: 413 });
  let body: any;
  try {
    body = JSON.parse(raw || "{}");
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }
  await connect();
  const result = await submitPaymentProof(params.id, String(body.key || ""), {
    utr: body.utr ? String(body.utr) : undefined,
    screenshot: body.screenshot ? String(body.screenshot) : undefined,
    source: body.source === "upi-app" ? "upi-app" : "typed",
  });
  if ("error" in result) return NextResponse.json({ message: result.error }, { status: result.status });
  return NextResponse.json({ data: publicPayment(result.payment, await getUpiSettings()) });
}
