import mongoose, { Schema } from "mongoose";

const eventRegistrationSchema = new Schema({
  eventId: {
    type: Schema.Types.String,
    required: [true, "Event ID is required."],
    trim: true,
  },
  eventTitle: {
    type: Schema.Types.String,
    required: [true, "Event title is required."],
    trim: true,
  },
  name: {
    type: Schema.Types.String,
    required: [true, "Name is required."],
    trim: true,
  },
  email: {
    type: Schema.Types.String,
    required: [true, "Email is required."],
    trim: true,
    lowercase: true,
    match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email address"],
  },
  state: {
    type: Schema.Types.String,
    required: [true, "State is required."],
    trim: true,
  },
  city: {
    type: Schema.Types.String,
    required: [true, "City is required."],
    trim: true,
  },
  age: {
    type: Schema.Types.Number,
    required: [true, "Age is required."],
  },
  transactionNumber: {
    type: Schema.Types.String,
    required: false,
    default: "",
    trim: true,
  },
  amountPaid: {
    type: Schema.Types.Number,
    required: [true, "Amount paid is required."],
  },
  bulkGroupId: {
    type: Schema.Types.String,
    required: false,
    default: "",
    trim: true,
  },
  receiptNumber: {
    type: Schema.Types.String,
    required: false,
    default: "",
    trim: true,
  },
  // UPI payments (events with "Collect payment via UPI"). Empty for older and free registrations.
  paymentStatus: {
    type: Schema.Types.String,
    required: false,
    default: "",
    trim: true,
  },
  paymentId: {
    type: Schema.Types.String,
    required: false,
    default: "",
    trim: true,
  },
  registeredAt: {
    type: Schema.Types.Date,
    default: Date.now,
  },
});

eventRegistrationSchema.index({ registeredAt: -1 });
eventRegistrationSchema.index({ eventId: 1, registeredAt: -1 });
eventRegistrationSchema.index({ email: 1, registeredAt: -1 });
eventRegistrationSchema.index({ receiptNumber: 1 });
eventRegistrationSchema.index({ bulkGroupId: 1 });

const existingEventRegistrationModel = mongoose.models.EventRegistration as any;

if (existingEventRegistrationModel) {
  existingEventRegistrationModel.schema.add({
    email: {
      type: Schema.Types.String,
      required: true,
      trim: true,
      lowercase: true,
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, "Please enter a valid email address"],
    },
    bulkGroupId: {
      type: Schema.Types.String,
      required: false,
      default: "",
      trim: true,
    },
    receiptNumber: {
      type: Schema.Types.String,
      required: false,
      default: "",
      trim: true,
    },
    paymentStatus: { type: Schema.Types.String, required: false, default: "", trim: true },
    paymentId: { type: Schema.Types.String, required: false, default: "", trim: true },
  });
}

export const EventRegistration =
  existingEventRegistrationModel ||
  mongoose.model("EventRegistration", eventRegistrationSchema);
