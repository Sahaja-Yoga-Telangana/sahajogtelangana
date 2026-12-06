import mongoose, { Schema } from "mongoose";

const bhajanSchema = new Schema(
  {
    songKey: {
      type: Schema.Types.String,
      required: true,
      unique: true,
      trim: true,
    },
    bookKey: {
      type: Schema.Types.String,
      required: true,
      trim: true,
      index: true,
    },
    bookName: {
      type: Schema.Types.String,
      required: true,
      trim: true,
    },
    bookShort: {
      type: Schema.Types.String,
      trim: true,
      default: "",
    },
    lang: {
      type: Schema.Types.String,
      enum: ["hi", "en"],
      default: "hi",
      index: true,
    },
    priority: {
      type: Schema.Types.Number,
      default: 9,
    },
    title: {
      type: Schema.Types.String,
      required: true,
      trim: true,
    },
    altTitle: {
      type: Schema.Types.String,
      trim: true,
      default: "",
    },
    lyrics: {
      type: Schema.Types.String,
      default: "",
    },
    hasLyrics: {
      type: Schema.Types.Boolean,
      default: false,
      index: true,
    },
    printedPage: {
      type: Schema.Types.Number,
      default: null,
    },
    pdfPageStart: {
      type: Schema.Types.Number,
      default: null,
    },
    pdfPageEnd: {
      type: Schema.Types.Number,
      default: null,
    },
    groupId: {
      type: Schema.Types.String,
      default: null,
      index: true,
    },
    order: {
      type: Schema.Types.Number,
      default: 0,
    },
    searchText: {
      type: Schema.Types.String,
      default: "",
    },
  },
  { timestamps: true }
);

bhajanSchema.index({ bookKey: 1, priority: 1, order: 1 });
bhajanSchema.index({ printedPage: 1 });

export const Bhajan =
  mongoose.models.Bhajan || mongoose.model("Bhajan", bhajanSchema);
