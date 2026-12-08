/**
 * UPI payment helpers shared by the server and the browser. No database access here.
 *
 * How a payment is proven: the bank's own record (statement line, alert) shows a credit with a
 * 12-digit UTR and an amount. A payment is confirmed only when our record matches one, or when an
 * admin/volunteer confirms it by hand. Each open payment gets a unique amount in paise
 * (₹2,600.37) so a bank credit can be matched even when the payer never gives us the UTR.
 */

export const PAYMENT_STATUSES = ["awaiting", "pending", "confirmed", "problem", "rejected", "expired"] as const;
export type PaymentStatus = (typeof PAYMENT_STATUSES)[number];

/** Statuses that still hold their unique amount and can be matched to a bank credit. */
export const OPEN_PAYMENT_STATUSES: PaymentStatus[] = ["awaiting", "pending", "problem"];

/** An unpaid ("awaiting") payment releases its amount after this long. */
export const AWAITING_EXPIRY_HOURS = 48;

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  awaiting: "Awaiting payment",
  pending: "Payment to be confirmed",
  confirmed: "Confirmed",
  problem: "Payment being checked",
  rejected: "Payment not received",
  expired: "Payment window closed",
};

export function paymentStatusLabel(status?: string | null): string {
  if (!status) return "Confirmed";
  return PAYMENT_STATUS_LABELS[status as PaymentStatus] || "Confirmed";
}

/** A UTR (also called RRN / UPI reference number) is 12 digits. Spaces and dashes are ignored. */
export function normalizeUtr(value: unknown): string {
  return String(value ?? "").replace(/[\s-]/g, "").trim();
}

export function isValidUtr(value: unknown): boolean {
  return /^\d{12}$/.test(normalizeUtr(value));
}

export function isValidUpiId(value: unknown): boolean {
  return /^[a-zA-Z0-9._-]{2,256}@[a-zA-Z][a-zA-Z0-9]{1,63}$/.test(String(value ?? "").trim());
}

export function rupeesToPaise(rupees: number): number {
  return Math.round(Number(rupees || 0) * 100);
}

/** ₹2,600 or ₹2,600.37 */
export function formatPaise(paise: number): string {
  const hasPaise = paise % 100 !== 0;
  return `₹${(paise / 100).toLocaleString("en-IN", {
    minimumFractionDigits: hasPaise ? 2 : 0,
    maximumFractionDigits: 2,
  })}`;
}

/** Amount as UPI expects it: "2600.37" */
export function paiseToUpiAmount(paise: number): string {
  return (paise / 100).toFixed(2);
}

/**
 * Picks the paise (1–99) to add to a base amount so the total differs from every open payment.
 * `taken` holds the full amounts (in paise) already in use. Returns null when all 99 are taken.
 */
export function pickUniqueAmount(baseAmountPaise: number, taken: Iterable<number>, random: () => number = Math.random): number | null {
  const used = new Set(taken);
  const free: number[] = [];
  for (let extra = 1; extra <= 99; extra++) {
    if (!used.has(baseAmountPaise + extra)) free.push(baseAmountPaise + extra);
  }
  if (free.length === 0) return null;
  return free[Math.floor(random() * free.length)];
}

const CODE_ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O, 1/I

/** Short code shown to the payer and put in the UPI note, e.g. "SYT-4K7Q". */
export function makePaymentCode(random: () => number = Math.random): string {
  let code = "";
  for (let i = 0; i < 4; i++) code += CODE_ALPHABET[Math.floor(random() * CODE_ALPHABET.length)];
  return `SYT-${code}`;
}

/** Standard UPI deep link. Opens GPay/PhonePe/Paytm/BHIM with everything filled in. */
export function buildUpiLink(input: {
  upiId: string;
  payeeName: string;
  amountPaise: number;
  note: string;
  reference?: string;
}): string {
  const params: [string, string][] = [
    ["pa", input.upiId.trim()],
    ["pn", input.payeeName.trim() || "Sahaja Yoga"],
    ["am", paiseToUpiAmount(input.amountPaise)],
    ["cu", "INR"],
    ["tn", input.note.slice(0, 50)],
  ];
  if (input.reference) params.push(["tr", input.reference]);
  return `upi://pay?${params.map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join("&")}`;
}

export type UpiAppResult = {
  status: "success" | "submitted" | "failure" | "unknown";
  utr: string;
  txnId: string;
};

/**
 * Parses what an Android UPI app hands back after an intent payment, e.g.
 * "txnId=AXI123&responseCode=00&Status=SUCCESS&txnRef=SYT-4K7Q&ApprovalRefNo=431298765012".
 * Keys vary in case between apps. This is the payer's phone talking: it fills in the UTR,
 * but only a bank record confirms the payment.
 */
export function parseUpiAppResponse(raw: unknown): UpiAppResult {
  const text = String(raw ?? "").trim();
  const fields: Record<string, string> = {};
  for (const part of text.split("&")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const key = part.slice(0, eq).trim().toLowerCase();
    let value = part.slice(eq + 1).trim();
    try {
      value = decodeURIComponent(value);
    } catch {
      // keep raw
    }
    fields[key] = value;
  }
  const statusText = (fields.status || "").toLowerCase();
  const status: UpiAppResult["status"] =
    statusText === "success"
      ? "success"
      : statusText === "submitted" || statusText === "pending"
        ? "submitted"
        : statusText === "failure" || statusText === "failed"
          ? "failure"
          : "unknown";
  const candidates = [fields.approvalrefno, fields.rrn, fields.utr, fields.txnid].map(normalizeUtr);
  const utr = candidates.find((value) => isValidUtr(value)) || "";
  return { status, utr, txnId: fields.txnid || "" };
}
