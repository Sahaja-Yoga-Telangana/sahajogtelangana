import mongoose, { Schema, type Document, type Model } from "mongoose";

export type YuvaApplicationStatus = "Pending" | "Approved" | "Rejected";

export interface IYuvaApplicationAnswer {
  questionId: string;
  question: string;
  answer: string;
}

export interface IYuvaApplication extends Document {
  userId: mongoose.Types.ObjectId;
  name: string;
  email: string;
  city: string;
  center: string;
  whatsappNumber: string;
  answers: IYuvaApplicationAnswer[];
  status: YuvaApplicationStatus;
  reviewedBy: string;
  reviewedAt?: Date;
  reviewNote: string;
  createdAt: Date;
  updatedAt: Date;
}

const YuvaAnswerSchema = new Schema<IYuvaApplicationAnswer>(
  {
    questionId: { type: Schema.Types.String, required: true, trim: true },
    question: { type: Schema.Types.String, required: true, trim: true },
    answer: { type: Schema.Types.String, required: true, trim: true, maxlength: 800 },
  },
  { _id: false }
);

const YuvaApplicationSchema = new Schema<IYuvaApplication>(
  {
    userId: { type: Schema.Types.ObjectId, ref: "User", required: true, index: true },
    name: { type: Schema.Types.String, required: true, trim: true, maxlength: 100 },
    email: { type: Schema.Types.String, required: true, trim: true, lowercase: true, index: true },
    city: { type: Schema.Types.String, required: true, trim: true, maxlength: 80 },
    center: { type: Schema.Types.String, trim: true, maxlength: 100, default: "" },
    whatsappNumber: { type: Schema.Types.String, trim: true, maxlength: 20, default: "" },
    answers: { type: [YuvaAnswerSchema], required: true },
    status: {
      type: Schema.Types.String,
      enum: ["Pending", "Approved", "Rejected"],
      default: "Pending",
      index: true,
    },
    reviewedBy: { type: Schema.Types.String, trim: true, default: "" },
    reviewedAt: { type: Schema.Types.Date },
    reviewNote: { type: Schema.Types.String, trim: true, maxlength: 300, default: "" },
  },
  { timestamps: true }
);

YuvaApplicationSchema.index({ status: 1, createdAt: -1 });

export const YuvaApplication: Model<IYuvaApplication> =
  mongoose.models.YuvaApplication ||
  mongoose.model<IYuvaApplication>("YuvaApplication", YuvaApplicationSchema);

export default YuvaApplication;
