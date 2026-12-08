import crypto from "crypto";
import { Payment, BankCredit, PaymentSettings } from "@/models/Payment";
import { EventRegistration } from "@/models/EventRegistration";
import { sendRegistrationEmail } from "@/utils/mailer";
import {
  AWAITING_EXPIRY_HOURS,
  OPEN_PAYMENT_STATUSES,
  buildUpiLink,
  isValidUpiId,
  isValidUtr,
  makePaymentCode,
  normalizeUtr,
  pickUniqueAmount,
  type PaymentStatus,
} from "@/lib/upi";

/**
 * Server side of UPI payments. Flow:
 *  1. Registration on an event with collectUpiPayment creates an "awaiting" Payment with a unique amount.
 *  2. The payer pays through the UPI link/QR, then the app or the payer sends the UTR (and/or a
 *     screenshot): "pending", and they're emailed a "payment to be confirmed" ticket.
 *  3. A bank credit (statement upload now, bank alerts later) with the same UTR, or the same unique
 *     amount, confirms it. Anything that doesn't add up becomes "problem" for an admin/volunteer.
 */

export type UpiSettings = { upiId: string; payeeName: string };

export async function getUpiSettings(): Promise<UpiSettings | null> {
  const settings = await PaymentSettings.findOne({ key: "upi" }).lean();
  if (!settings?.upiId) return null;
  return { upiId: settings.upiId, payeeName: settings.payeeName || "Sahaja Yoga" };
}

export type PaymentAccount = UpiSettings & { ownAccount: boolean };

type UpiEvent = { collectUpiPayment?: boolean; upiId?: string; upiPayeeName?: string; title?: string } | null | undefined;

/** Where an event's payments go: its own UPI ID if it has one, else the trust's. */
export function paymentAccountFor(event: UpiEvent, settings: UpiSettings | null): PaymentAccount | null {
  const own = String(event?.upiId || "").trim();
  if (own && isValidUpiId(own)) {
    return {
      upiId: own,
      payeeName: String(event?.upiPayeeName || "").trim() || settings?.payeeName || "Sahaja Yoga",
      ownAccount: true,
    };
  }
  return settings?.upiId ? { ...settings, ownAccount: false } : null;
}

export function isUpiCollectionOn(event: UpiEvent, settings: UpiSettings | null) {
  return !!event?.collectUpiPayment && !!paymentAccountFor(event, settings);
}

function siteUrl() {
  return (process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_SITE_URL || "https://www.sahajayogatelangana.org").replace(/\/$/, "");
}

export function paymentPageUrl(payment: { _id: unknown }, accessKey: string) {
  return `${siteUrl()}/pay/${String(payment._id)}?key=${encodeURIComponent(accessKey)}`;
}

/** What the payer (or the app) sees. Never includes the screenshot or the access key. */
export function publicPayment(payment: any, trustSettings: UpiSettings | null) {
  // Payments remember the UPI ID they were asked for; older ones went to the trust's.
  const settings: UpiSettings | null = payment.upiId
    ? { upiId: payment.upiId, payeeName: payment.payeeName || trustSettings?.payeeName || "Sahaja Yoga" }
    : trustSettings;
  return {
    id: String(payment._id),
    code: payment.code,
    status: payment.status as PaymentStatus,
    eventId: payment.eventId,
    eventTitle: payment.eventTitle,
    receiptNumber: payment.receiptNumber,
    payerName: payment.payerName,
    participants: payment.participants,
    baseAmountPaise: payment.baseAmountPaise,
    amountPaise: payment.amountPaise,
    utr: payment.utr || "",
    hasScreenshot: !!payment.hasScreenshot,
    ownAccount: !!payment.ownAccount,
    upiId: settings?.upiId || "",
    payeeName: settings?.payeeName || "",
    upiLink:
      settings && payment.slotOpen
        ? buildUpiLink({
            upiId: settings.upiId,
            payeeName: settings.payeeName,
            amountPaise: payment.amountPaise,
            note: `${payment.code} ${payment.eventTitle}`,
            reference: payment.code,
          })
        : "",
    createdAt: payment.createdAt,
    confirmedAt: payment.confirmedAt || null,
  };
}

/** Unpaid payments give their amount back after AWAITING_EXPIRY_HOURS. */
export async function releaseExpiredPayments(now = new Date()) {
  const cutoff = new Date(now.getTime() - AWAITING_EXPIRY_HOURS * 60 * 60 * 1000);
  const expired = await Payment.find({ status: "awaiting", slotOpen: true, createdAt: { $lt: cutoff } }, { receiptNumber: 1 }).lean();
  if (expired.length === 0) return 0;
  await Payment.updateMany({ _id: { $in: expired.map((p: any) => p._id) } }, { $set: { status: "expired", slotOpen: false } });
  await EventRegistration.updateMany(
    { receiptNumber: { $in: expired.map((p: any) => p.receiptNumber) }, paymentStatus: "awaiting" },
    { $set: { paymentStatus: "expired" } }
  );
  return expired.length;
}

export async function createPayment(input: {
  event: any;
  receiptNumber: string;
  baseAmountPaise: number;
  payerName: string;
  payerEmail: string;
  participants: number;
}) {
  await releaseExpiredPayments();
  const account = paymentAccountFor(input.event, await getUpiSettings());
  if (!account) throw new Error("UPI payments aren't set up for this event yet.");
  const accessKey = crypto.randomBytes(18).toString("base64url");

  for (let attempt = 0; attempt < 6; attempt++) {
    const taken = await Payment.find(
      { slotOpen: true, amountPaise: { $gt: input.baseAmountPaise, $lt: input.baseAmountPaise + 100 } },
      { amountPaise: 1 }
    ).lean();
    const amountPaise = pickUniqueAmount(
      input.baseAmountPaise,
      taken.map((p: any) => p.amountPaise)
    );
    if (amountPaise === null) {
      throw new Error("Too many payments of this amount are open right now. Please try again in a little while.");
    }
    try {
      const payment = await Payment.create({
        receiptNumber: input.receiptNumber,
        eventId: String(input.event._id),
        eventTitle: input.event.title,
        eventCreatedBy: input.event.createdBy ? String(input.event.createdBy) : "",
        payerName: input.payerName,
        payerEmail: input.payerEmail,
        participants: input.participants,
        baseAmountPaise: input.baseAmountPaise,
        amountPaise,
        code: makePaymentCode(),
        accessKey,
        upiId: account.upiId,
        payeeName: account.payeeName,
        ownAccount: account.ownAccount,
      });
      return { payment, accessKey };
    } catch (error: any) {
      if (error?.code === 11000) continue; // amount or code taken at the same moment; pick again
      throw error;
    }
  }
  throw new Error("Couldn't start the payment. Please try again.");
}

async function syncRegistrations(payment: any) {
  await EventRegistration.updateMany(
    { receiptNumber: payment.receiptNumber, paymentId: String(payment._id) },
    { $set: { paymentStatus: payment.status, transactionNumber: payment.utr || "" } }
  );
}

async function sendTicket(payment: any, kind: "pending" | "confirmed") {
  const registrations = await EventRegistration.find({ paymentId: String(payment._id) }).sort({ registeredAt: 1 }).lean();
  if (registrations.length === 0) return;
  const first: any = registrations[0];
  const accessKeyDoc = await Payment.findById(payment._id).select("+accessKey").lean();
  try {
    await sendRegistrationEmail({
      ...first,
      _id: String(first._id),
      email: first.email,
      receiptNumber: payment.receiptNumber,
      transactionNumber: payment.utr || "",
      paymentStatus: kind === "confirmed" ? "confirmed" : "pending",
      amountDue: payment.amountPaise / 100,
      paymentLink: accessKeyDoc?.accessKey ? paymentPageUrl(payment, accessKeyDoc.accessKey) : undefined,
      registrations:
        registrations.length > 1
          ? registrations.map((r: any) => ({ ...r, _id: String(r._id) }))
          : undefined,
    });
    await Payment.updateOne(
      { _id: payment._id },
      { $set: kind === "confirmed" ? { confirmedReceiptSentAt: new Date() } : { pendingTicketSentAt: new Date() } }
    );
  } catch (error) {
    console.error("[payments] could not email ticket", error);
  }
}

async function setStatus(payment: any, update: Record<string, unknown>) {
  Object.assign(payment, update);
  await Payment.updateOne({ _id: payment._id }, { $set: update });
  await syncRegistrations(payment);
}

async function confirm(payment: any, details: { source: string; by?: string; note?: string; credit?: any }) {
  await setStatus(payment, {
    status: "confirmed",
    slotOpen: false,
    confirmedAt: new Date(),
    confirmSource: details.source,
    reviewedBy: details.by || payment.reviewedBy || "",
    reviewNote: details.note ?? payment.reviewNote ?? "",
    bankCreditId: details.credit ? String(details.credit._id) : payment.bankCreditId || "",
    ...(details.credit && !payment.utr ? { utr: details.credit.utr, utrSource: "bank" } : {}),
  });
  if (details.credit) {
    await BankCredit.updateOne({ _id: details.credit._id }, { $set: { paymentId: String(payment._id) } });
  }
  if (!payment.confirmedReceiptSentAt) await sendTicket(payment, "confirmed");
}

async function markProblem(payment: any, note: string) {
  await setStatus(payment, { status: "problem", reviewNote: note });
}

/** Tries to confirm one payment against bank credits we already have. */
async function matchPaymentAgainstCredits(payment: any) {
  if (!OPEN_PAYMENT_STATUSES.includes(payment.status)) return;
  // Paid into the event's own account: the trust's bank records say nothing about it.
  if (payment.ownAccount) return;
  if (payment.utr) {
    const credit = await BankCredit.findOne({ utr: payment.utr }).lean();
    if (!credit) return;
    if (credit.paymentId && credit.paymentId !== String(payment._id)) {
      await markProblem(payment, "This transaction ID was already used for another payment.");
    } else if (credit.amountPaise === payment.amountPaise || credit.amountPaise === payment.baseAmountPaise) {
      await confirm(payment, { source: credit.source === "statement" ? "bank-statement" : `bank-${credit.source}`, credit });
    } else {
      await markProblem(payment, `The bank shows ₹${(credit.amountPaise / 100).toFixed(2)} for this transaction ID, not ₹${(payment.amountPaise / 100).toFixed(2)}.`);
    }
    return;
  }
  const credit = await BankCredit.findOne({ amountPaise: payment.amountPaise, paymentId: "" }).lean();
  if (credit && credit.createdAt >= payment.createdAt) {
    await confirm(payment, { source: credit.source === "statement" ? "bank-statement" : `bank-${credit.source}`, credit });
  }
}

export type CreditMatch = "confirmed" | "problem" | "unmatched" | "already";

/** Records one bank credit and confirms the payment it belongs to, if any. */
export async function recordBankCredit(input: {
  utr: string;
  amountPaise: number;
  creditedOn?: string;
  description?: string;
  source: "statement" | "email" | "sms";
  addedBy?: string;
}): Promise<CreditMatch> {
  const utr = normalizeUtr(input.utr);
  if (!isValidUtr(utr) || !(input.amountPaise > 0)) return "unmatched";

  let credit = await BankCredit.findOne({ utr }).lean();
  if (credit?.paymentId) return "already";
  if (!credit) {
    try {
      credit = (
        await BankCredit.create({
          utr,
          amountPaise: input.amountPaise,
          creditedOn: input.creditedOn || "",
          description: (input.description || "").slice(0, 140),
          source: input.source,
          addedBy: input.addedBy || "",
        })
      ).toObject();
    } catch (error: any) {
      if (error?.code !== 11000) throw error;
      credit = await BankCredit.findOne({ utr }).lean();
      if (!credit || credit.paymentId) return "already";
    }
  }

  // 1. Someone already gave us this UTR.
  const byUtr = await Payment.findOne({ utr });
  if (byUtr) {
    if (byUtr.status === "confirmed") return "already";
    if (byUtr.ownAccount) {
      if (byUtr.status !== "problem") {
        await markProblem(byUtr, `This transaction reached the trust's account, but this event collects into ${byUtr.upiId}. Check where it was paid.`);
      }
      return "problem";
    }
    await matchPaymentAgainstCredits(byUtr);
    return byUtr.status === "confirmed" ? "confirmed" : "problem";
  }

  // 2. The unique amount points at exactly one open payment.
  const byAmount = await Payment.findOne({
    slotOpen: true,
    amountPaise: input.amountPaise,
    status: { $in: OPEN_PAYMENT_STATUSES },
    ownAccount: { $ne: true },
  });
  if (byAmount) {
    if (byAmount.utr && byAmount.utr !== utr) {
      await markProblem(
        byAmount,
        `A payment of this exact amount arrived with transaction ID ${utr}, but the payer gave ${byAmount.utr}. Check which is right.`
      );
      return "problem";
    }
    await confirm(byAmount, { source: input.source === "statement" ? "bank-statement" : `bank-${input.source}`, credit });
    return "confirmed";
  }

  return "unmatched";
}

/**
 * The payer (or the app, from the UPI app's result) sends proof: a UTR and/or a screenshot.
 * Returns an error message for the payer, or the updated payment.
 */
export async function submitPaymentProof(
  paymentId: string,
  accessKey: string,
  proof: { utr?: string; screenshot?: string; source?: "upi-app" | "typed" }
): Promise<{ error: string; status: number } | { payment: any }> {
  const payment = await findPaymentForPayer(paymentId, accessKey);
  if (!payment) return { error: "Payment not found.", status: 404 };
  if (payment.status === "confirmed") return { payment };
  if (payment.status === "rejected") {
    return { error: "This payment was marked as not received. Please contact the event team.", status: 409 };
  }

  const update: Record<string, unknown> = {};
  const utr = normalizeUtr(proof.utr);
  if (utr) {
    if (!isValidUtr(utr)) return { error: "The transaction ID (UTR) is the 12-digit number in your UPI app.", status: 400 };
    const usedBy = await Payment.findOne({ utr, _id: { $ne: payment._id } }, { _id: 1 }).lean();
    if (usedBy) return { error: "This transaction ID was already used for another registration.", status: 409 };
    if (payment.utr !== utr) {
      update.utr = utr;
      update.utrSource = proof.source === "upi-app" ? "upi-app" : "typed";
    }
  }
  if (proof.screenshot) {
    if (!/^data:image\/(png|jpe?g|webp);base64,/.test(proof.screenshot)) {
      return { error: "The screenshot must be a PNG, JPG or WebP image.", status: 400 };
    }
    if (proof.screenshot.length > 2_000_000) return { error: "The screenshot is too large. Please crop it.", status: 413 };
    update.screenshot = proof.screenshot;
    update.hasScreenshot = true;
  }
  if (!update.utr && !update.screenshot && !payment.utr && !payment.hasScreenshot) {
    return { error: "Please add the transaction ID or a screenshot of the payment.", status: 400 };
  }

  if (payment.status === "awaiting" || payment.status === "expired") {
    update.status = "pending";
    update.slotOpen = true;
  }
  update.proofSubmittedAt = new Date();

  // Re-opening an expired payment needs its amount back; if someone took it, keep the amount check to reviewers.
  try {
    await setStatus(payment, update);
  } catch (error: any) {
    if (error?.code !== 11000) throw error;
    if (update.utr && (await Payment.exists({ utr: update.utr, _id: { $ne: payment._id } }))) {
      return { error: "This transaction ID was already used for another registration.", status: 409 };
    }
    await setStatus(payment, { ...update, slotOpen: false, status: "problem", reviewNote: "Paid after the payment window closed." });
  }

  await matchPaymentAgainstCredits(payment);
  if (payment.status !== "confirmed" && !payment.pendingTicketSentAt) await sendTicket(payment, "pending");
  return { payment };
}

export async function reviewPayment(
  payment: any,
  action: "confirm" | "reject",
  reviewer: { name: string },
  note: string,
  utr?: string
): Promise<{ error: string; status: number } | { payment: any }> {
  if (action === "confirm") {
    const cleanUtr = normalizeUtr(utr);
    if (cleanUtr && cleanUtr !== payment.utr) {
      if (!isValidUtr(cleanUtr)) return { error: "A transaction ID is 12 digits.", status: 400 };
      if (await Payment.exists({ utr: cleanUtr, _id: { $ne: payment._id } })) {
        return { error: "This transaction ID is already used by another payment.", status: 409 };
      }
      await setStatus(payment, { utr: cleanUtr, utrSource: "reviewer" });
    }
    await confirm(payment, { source: "reviewer", by: reviewer.name, note });
    return { payment };
  }
  await setStatus(payment, {
    status: "rejected",
    slotOpen: false,
    reviewedBy: reviewer.name,
    reviewNote: note,
  });
  return { payment };
}

function safeEqual(a: string, b: string) {
  const left = Buffer.from(String(a));
  const right = Buffer.from(String(b));
  return left.length === right.length && crypto.timingSafeEqual(left, right);
}

export async function findPaymentForPayer(paymentId: string, accessKey: string) {
  if (!/^[a-f0-9]{24}$/i.test(paymentId)) return null;
  const payment = await Payment.findById(paymentId).select("+accessKey");
  if (!payment || !accessKey || !safeEqual(payment.accessKey, accessKey)) return null;
  return payment;
}
