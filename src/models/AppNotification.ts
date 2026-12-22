import mongoose, { Schema } from "mongoose";

const appNotificationSchema = new Schema({
  userId: {
    type: Schema.Types.ObjectId,
    ref: "User",
    required: true,
    index: true,
  },
  type: {
    type: Schema.Types.String,
    enum: [
      "mentorship_request",
      "mentorship_accepted",
      "mentorship_declined",
      "event_reminder",
      "announcement",
      "account_update",
      "streak_milestone",
      "system",
    ],
    default: "system",
  },
  title: {
    type: Schema.Types.String,
    required: true,
    trim: true,
    maxlength: 140,
  },
  body: {
    type: Schema.Types.String,
    required: true,
    trim: true,
    maxlength: 400,
  },
  data: {
    type: Schema.Types.Mixed,
    default: {},
  },
  read: {
    type: Schema.Types.Boolean,
    default: false,
  },
  createdAt: {
    type: Schema.Types.Date,
    default: Date.now,
    index: true,
  },
});

appNotificationSchema.index({ userId: 1, createdAt: -1 });
appNotificationSchema.index({ userId: 1, read: 1 });

export const AppNotification =
  mongoose.models.AppNotification ||
  mongoose.model("AppNotification", appNotificationSchema);
