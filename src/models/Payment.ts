import mongoose, { Schema } from "mongoose";
import { PAYMENT_STATUSES } from "@/lib/upi";

/**
 * One UPI payment for one registration (a group registration pays once).
 * See src/lib/payments.ts for how payments are created, matched and confirmed.
 */
const paymentSchema = new Schema(
  {
    receiptNumber: { type: String, required: true, trim: true },
    eventId: { type: String, required: true, trim: true },
    eventTitle: { type: String, required: true, trim: true },
    /** The event's creator: Volunteers can check payments for their own events. */
    eventCreatedBy: { type: String, default: "", trim: true },
    payerName: { type: String, default: "", trim: true },
    payerEmail: { type: String, default: "", trim: true, lowercase: true },
    participants: { type: Number, default: 1 },

    /** Price before the unique paise were added. */
    baseAmountPaise: { type: Number, required: true },
    /** What the payer is asked to pay, e.g. 260037 for ₹2,600.37. Unique among open payments. */
    amountPaise: { type: Number, required: true },
    code: { type: String, required: true, trim: true },
    /** The UPI ID this payment was asked for. Empty on payments made before per-event IDs (the trust's). */
    upiId: { type: String, default: "", trim: true },
    payeeName: { type: String, default: "", trim: true },
    /** Paid to the event's own UPI ID, not the trust's: the trust's bank records can't confirm it. */
    ownAccount: { type: Boolean, default: false },
    /** Secret given to the payer so they (and only they) can view and update this payment. */
    accessKey: { type: String, required: true, select: false },

    status: { type: String, enum: PAYMENT_STATUSES, default: "awaiting" },
    /** True while this payment holds its amount (awaiting / pending / problem). */
    slotOpen: { type: Boolean, default: true },

    utr: { type: String, default: "", trim: true },
    /** Where the UTR came from: the UPI app, typed by the payer, the bank record or a reviewer. */
    utrSource: { type: String, enum: ["", "upi-app", "typed", "bank", "reviewer"], default: "" },
    screenshot: { type: String, default: "", select: false },
    hasScreenshot: { type: Boolean, default: false },
    proofSubmittedAt: { type: Date },

    confirmedAt: { type: Date },
    confirmSource: { type: String, enum: ["", "bank-statement", "bank-email", "bank-sms", "reviewer"], default: "" },
    reviewedBy: { type: String, default: "", trim: true },
    reviewNote: { type: String, default: "", trim: true },
    bankCreditId: { type: String, default: "" },

    pendingTicketSentAt: { type: Date },
    confirmedReceiptSentAt: { type: Date },
  },
  { timestamps: true }
);

paymentSchema.index({ code: 1 }, { unique: true });
paymentSchema.index({ receiptNumber: 1 });
paymentSchema.index({ status: 1, createdAt: -1 });
paymentSchema.index({ eventCreatedBy: 1, status: 1 });
// A UTR proves one payment only.
paymentSchema.index({ utr: 1 }, { unique: true, partialFilterExpression: { utr: { $type: "string", $gt: "" } } });
// No two open payments may ask for the same amount, or a bank credit couldn't tell them apart.
paymentSchema.index({ amountPaise: 1 }, { unique: true, partialFilterExpression: { slotOpen: true } });

export const Payment: any = mongoose.models.Payment || mongoose.model("Payment", paymentSchema);

/** A credit seen in the bank's records (statement upload, later bank alerts). */
const bankCreditSchema = new Schema(
  {
    utr: { type: String, required: true, trim: true },
    amountPaise: { type: Number, required: true },
    creditedOn: { type: String, default: "", trim: true },
    description: { type: String, default: "", trim: true },
    source: { type: String, enum: ["statement", "email", "sms"], default: "statement" },
    paymentId: { type: String, default: "" },
    addedBy: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

bankCreditSchema.index({ utr: 1 }, { unique: true });
bankCreditSchema.index({ paymentId: 1 });

export const BankCredit: any = mongoose.models.BankCredit || mongoose.model("BankCredit", bankCreditSchema);

/** Where payments go. One document, key "upi". */
const paymentSettingsSchema = new Schema(
  {
    key: { type: String, required: true, default: "upi" },
    upiId: { type: String, default: "", trim: true },
    payeeName: { type: String, default: "", trim: true },
    updatedBy: { type: String, default: "", trim: true },
  },
  { timestamps: true }
);

paymentSettingsSchema.index({ key: 1 }, { unique: true });

export const PaymentSettings: any =
  mongoose.models.PaymentSettings || mongoose.model("PaymentSettings", paymentSettingsSchema);
