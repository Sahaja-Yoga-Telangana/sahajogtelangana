import mongoose, { Schema } from "mongoose";
import { EVENT_TYPES } from "@/lib/eventTypes";
import { EVENT_STATES } from "@/lib/indianStates";

// Older events have no state/audience; readers resolve them via lib/eventAccess.
const stateField: any = {
  type: Schema.Types.String,
  enum: EVENT_STATES,
  required: false,
  trim: true,
};

const audienceField: any = {
  type: Schema.Types.String,
  enum: ["seekers", "yogis"],
  required: false,
};

const createdByField: any = {
  type: Schema.Types.ObjectId,
  ref: "User",
  required: false,
};

const eventTypeField: any = {
  type: Schema.Types.String,
  enum: EVENT_TYPES,
  required: [true, "Event type field is required."],
  default: "public_program",
  trim: true,
};

const eventSchema = new Schema({
  title: {
    type: Schema.Types.String,
    required: [true, "Title field is required."],
    trim: true,
  },
  description: {
    type: Schema.Types.String,
    required: [true, "Description field is required."],
    trim: true,
  },
  eventType: eventTypeField,
  date: {
    type: Schema.Types.Date,
    required: [true, "Date field is required."],
  },
  endDate: {
    type: Schema.Types.Date,
    required: false,
  },
  time: {
    type: Schema.Types.String,
    required: [true, "Time field is required."],
    trim: true,
  },
  location: {
    type: Schema.Types.String,
    required: [true, "Location field is required."],
    trim: true,
  },
  googleMapLink: {
    type: Schema.Types.String,
    required: false,
    trim: true,
  },
  contactDetails: {
    type: Schema.Types.String,
    required: false,
    trim: true,
  },
  priceBelow12: {
    type: Schema.Types.Number,
    required: false,
    default: 1000,
  },
  price12To24: {
    type: Schema.Types.Number,
    required: false,
    default: 1800,
  },
  price25AndAbove: {
    type: Schema.Types.Number,
    required: false,
    default: 2600,
  },
  image: {
    type: Schema.Types.String,
    required: false,
    trim: true,
  },
  qrImage: {
    type: Schema.Types.String,
    required: false,
    trim: true,
  },
  // Registrations pay through a UPI link/QR with a unique amount, and are confirmed against the bank.
  collectUpiPayment: {
    type: Schema.Types.Boolean,
    default: false,
  },
  // Optional: this event collects into its own UPI ID instead of the trust's (Admins only).
  upiId: { type: Schema.Types.String, required: false, trim: true, default: "" },
  upiPayeeName: { type: Schema.Types.String, required: false, trim: true, default: "" },
  isActive: {
    type: Schema.Types.Boolean,
    default: true,
  },
  state: stateField,
  audience: audienceField,
  createdBy: createdByField,
  createdByName: {
    type: Schema.Types.String,
    required: false,
    trim: true,
  },
  subscriberNotificationSentAt: {
    type: Schema.Types.Date,
    required: false,
  },
  createdAt: {
    type: Schema.Types.Date,
    default: Date.now,
  },
});

const existingEventModel = mongoose.models.Event as any;

if (existingEventModel) {
  existingEventModel.schema.add({
    eventType: eventTypeField,
    endDate: { type: Schema.Types.Date, required: false },
    googleMapLink: { type: Schema.Types.String, required: false, trim: true },
    contactDetails: { type: Schema.Types.String, required: false, trim: true },
    priceBelow12: { type: Schema.Types.Number, required: false, default: 1000 },
    price12To24: { type: Schema.Types.Number, required: false, default: 1800 },
    price25AndAbove: { type: Schema.Types.Number, required: false, default: 2600 },
    qrImage: { type: Schema.Types.String, required: false, trim: true },
    collectUpiPayment: { type: Schema.Types.Boolean, default: false },
    upiId: { type: Schema.Types.String, required: false, trim: true, default: "" },
    upiPayeeName: { type: Schema.Types.String, required: false, trim: true, default: "" },
    subscriberNotificationSentAt: { type: Schema.Types.Date, required: false },
    state: stateField,
    audience: audienceField,
    createdBy: createdByField,
    createdByName: { type: Schema.Types.String, required: false, trim: true },
  });
}

export const Event: any = existingEventModel || mongoose.model("Event", eventSchema);
