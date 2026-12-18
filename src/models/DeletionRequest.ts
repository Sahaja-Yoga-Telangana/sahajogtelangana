import mongoose, { Schema } from "mongoose";

const deletionRequestSchema = new Schema(
  {
    ticketId: {
      type: String,
      required: true,
      unique: true,
      index: true,
    },
    requestType: {
      type: String,
      enum: ["account", "data"],
      default: "account",
      required: true,
    },
    appName: {
      type: String,
      default: "Sadhak",
    },
    packageName: {
      type: String,
      default: "org.sahajayoga.telangana",
    },
    name: {
      type: String,
      required: true,
      trim: true,
      maxlength: 120,
    },
    contact: {
      type: String,
      required: true,
      trim: true,
      maxlength: 160,
    },
    dataCategories: {
      type: [String],
      default: [],
    },
    reason: {
      type: String,
      default: "",
      trim: true,
      maxlength: 1000,
    },
    status: {
      type: String,
      enum: ["pending", "in_progress", "completed", "rejected"],
      default: "pending",
    },
  },
  { timestamps: true }
);

export const DeletionRequest =
  mongoose.models.DeletionRequest ||
  mongoose.model("DeletionRequest", deletionRequestSchema);
