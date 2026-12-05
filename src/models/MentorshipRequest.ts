import mongoose, { Schema, type Document, type Model } from "mongoose";
import { YUVA_LIMITS } from "@/lib/yuva";

export type MentorshipStatus = "pending" | "accepted" | "declined" | "cancelled";

export interface IMentorshipRequest extends Document {
  requesterId: mongoose.Types.ObjectId;
  mentorId: mongoose.Types.ObjectId;
  mentorUsername: string;
  topic: string;
  message: string;
  status: MentorshipStatus;
  mentorNote: string;
  shareContact: boolean;
  respondedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

const MentorshipRequestSchema = new Schema<IMentorshipRequest>(
  {
    requesterId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    mentorId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    mentorUsername: {
      type: Schema.Types.String,
      required: true,
      trim: true,
      lowercase: true,
      maxlength: 30,
    },
    topic: {
      type: Schema.Types.String,
      required: true,
      trim: true,
      maxlength: YUVA_LIMITS.mentorshipTopic,
    },
    message: {
      type: Schema.Types.String,
      trim: true,
      maxlength: YUVA_LIMITS.mentorshipMessage,
      default: "",
    },
    status: {
      type: Schema.Types.String,
      enum: ["pending", "accepted", "declined", "cancelled"],
      default: "pending",
      index: true,
    },
    mentorNote: {
      type: Schema.Types.String,
      trim: true,
      maxlength: YUVA_LIMITS.mentorshipNote,
      default: "",
    },
    shareContact: {
      type: Schema.Types.Boolean,
      default: false,
    },
    respondedAt: {
      type: Schema.Types.Date,
    },
  },
  {
    timestamps: true,
  }
);

MentorshipRequestSchema.index(
  { requesterId: 1, mentorId: 1 },
  {
    unique: true,
    partialFilterExpression: { status: "pending" },
  }
);
MentorshipRequestSchema.index({ mentorId: 1, status: 1, createdAt: -1 });
MentorshipRequestSchema.index({ requesterId: 1, status: 1, createdAt: -1 });

export const MentorshipRequest: Model<IMentorshipRequest> =
  mongoose.models.MentorshipRequest ||
  mongoose.model<IMentorshipRequest>("MentorshipRequest", MentorshipRequestSchema);

export default MentorshipRequest;
