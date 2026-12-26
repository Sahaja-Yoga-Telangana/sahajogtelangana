import mongoose, { Schema } from "mongoose";

export type ErrorSource = "api" | "web" | "app";
export type ErrorSeverity = "critical" | "high" | "medium" | "low";
export type ErrorCategory =
  | "db"
  | "smtp"
  | "auth"
  | "payment"
  | "api"
  | "ui"
  | "network"
  | "ocr"
  | "other";
export type ErrorStatus = "open" | "acknowledged" | "resolved";

const errorEventSchema = new Schema(
  {
    fingerprint: {
      type: Schema.Types.String,
      required: true,
      unique: true,
      index: true,
    },
    source: {
      type: Schema.Types.String,
      enum: ["api", "web", "app"],
      required: true,
      index: true,
    },
    severity: {
      type: Schema.Types.String,
      enum: ["critical", "high", "medium", "low"],
      required: true,
      index: true,
    },
    category: {
      type: Schema.Types.String,
      enum: ["db", "smtp", "auth", "payment", "api", "ui", "network", "ocr", "other"],
      required: true,
      default: "other",
    },
    title: {
      type: Schema.Types.String,
      required: true,
      maxLength: 180,
    },
    message: {
      type: Schema.Types.String,
      required: true,
      maxLength: 600,
    },
    route: {
      type: Schema.Types.String,
      default: "unknown",
      maxLength: 180,
    },
    statusCode: {
      type: Schema.Types.Number,
      required: false,
    },
    appVersion: {
      type: Schema.Types.String,
      required: false,
      maxLength: 40,
    },
    platform: {
      type: Schema.Types.String,
      required: false,
      maxLength: 30,
    },
    sampleStack: {
      type: Schema.Types.String,
      required: false,
      maxLength: 2000,
    },
    totalCount: {
      type: Schema.Types.Number,
      default: 1,
    },
    // Sliding 2-hour window of hit timestamps (capped to 200 entries)
    windowHits: {
      type: [Schema.Types.Date],
      default: [],
    },
    // Anonymized/hashed user identifiers from recent hits (capped to 100 entries)
    userKeys: {
      type: [Schema.Types.String],
      default: [],
    },
    dailyBucket: {
      type: Schema.Types.String,
      default: "",
    },
    dailyCount: {
      type: Schema.Types.Number,
      default: 1,
    },
    status: {
      type: Schema.Types.String,
      enum: ["open", "acknowledged", "resolved"],
      default: "open",
      index: true,
    },
    firstSeen: {
      type: Schema.Types.Date,
      default: Date.now,
    },
    lastSeen: {
      type: Schema.Types.Date,
      default: Date.now,
      index: true,
    },
    lastAlertedAt: {
      type: Schema.Types.Date,
      required: false,
    },
    lastAlertCount: {
      type: Schema.Types.Number,
      default: 0,
    },
    alertCount: {
      type: Schema.Types.Number,
      default: 0,
    },
    // TTL index auto-cleans stale error groups after 30 days of inactivity
    expiresAt: {
      type: Schema.Types.Date,
      required: true,
      index: { expireAfterSeconds: 0 },
    },
  },
  {
    timestamps: false,
  }
);

errorEventSchema.index({ status: 1, severity: 1, lastSeen: -1 });

const existingErrorEventModel = mongoose.models.ErrorEvent as any;

export const ErrorEvent =
  existingErrorEventModel || mongoose.model("ErrorEvent", errorEventSchema);
