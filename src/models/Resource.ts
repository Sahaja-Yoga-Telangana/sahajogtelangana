import mongoose, { Schema } from "mongoose";

const resourceSchema = new Schema(
  {
    slug: {
      type: Schema.Types.String,
      required: true,
      unique: true,
      trim: true,
    },
    driveId: {
      type: Schema.Types.String,
      trim: true,
      index: true,
    },
    category: {
      type: Schema.Types.String,
      required: true,
      trim: true,
      index: true,
    },
    title: {
      type: Schema.Types.String,
      required: true,
      trim: true,
    },
    description: {
      type: Schema.Types.String,
      trim: true,
      default: "",
    },
    url: {
      type: Schema.Types.String,
      required: true,
      trim: true,
    },
    downloadUrl: {
      type: Schema.Types.String,
      trim: true,
      default: "",
    },
    type: {
      type: Schema.Types.String,
      enum: ["pdf", "video", "image", "doc", "presentation", "link", "drive-folder"],
      default: "pdf",
      index: true,
    },
    mimeType: {
      type: Schema.Types.String,
      trim: true,
      default: "",
    },
    fileSize: {
      type: Schema.Types.String,
      trim: true,
    },
    fileSizeBytes: {
      type: Schema.Types.Number,
    },
    language: {
      type: Schema.Types.String,
      trim: true,
      default: "English",
    },
    tags: {
      type: [Schema.Types.String],
      default: [],
    },
    sourceFolder: {
      type: Schema.Types.String,
      trim: true,
      default: "admin",
    },
    order: {
      type: Schema.Types.Number,
      default: 9999,
    },
    isActive: {
      type: Schema.Types.Boolean,
      default: true,
      index: true,
    },
  },
  { timestamps: true }
);

export const Resource =
  mongoose.models.Resource || mongoose.model("Resource", resourceSchema);
