import { NextRequest, NextResponse } from "next/server";
import { connect } from "@/database/mongo.config";
import { getPaymentReviewer } from "@/lib/paymentAccess";
import { parseStatementFile } from "@/lib/bankStatement";
import { recordBankCredit, releaseExpiredPayments, type CreditMatch } from "@/lib/payments";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

/**
 * Admin uploads the bank statement (CSV/Excel from net banking). Each credit with a UTR is
 * stored and matched: by UTR to a payment the payer told us about, or by its unique amount.
 */
export async function POST(request: NextRequest) {
  const reviewer = await getPaymentReviewer(request);
  if (!reviewer || reviewer.role !== "Admin") {
    return NextResponse.json({ message: "Only Admins can upload bank statements." }, { status: 403 });
  }
  const raw = await request.text();
  if (raw.length > 4_400_000) return NextResponse.json({ message: "The file is too large. Download a shorter date range." }, { status: 413 });
  let body: any;
  try {
    body = JSON.parse(raw || "{}");
  } catch {
    return NextResponse.json({ message: "Invalid request." }, { status: 400 });
  }
  const dataUrl = String(body.file || "");
  const base64 = dataUrl.includes(",") ? dataUrl.slice(dataUrl.indexOf(",") + 1) : dataUrl;
  if (!base64) return NextResponse.json({ message: "Choose the statement file." }, { status: 400 });

  const parsed = parseStatementFile(Buffer.from(base64, "base64"));
  if (parsed.error) return NextResponse.json({ message: parsed.error }, { status: 400 });

  await connect();
  await releaseExpiredPayments();
  const tally: Record<CreditMatch, number> = { confirmed: 0, problem: 0, unmatched: 0, already: 0 };
  for (const credit of parsed.credits) {
    const result = await recordBankCredit({ ...credit, source: "statement", addedBy: reviewer.name });
    tally[result]++;
  }

  return NextResponse.json({
    data: {
      creditsRead: parsed.credits.length,
      withoutUtr: parsed.skipped,
      ...tally,
    },
  });
}
