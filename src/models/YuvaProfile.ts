import mongoose, { Schema } from "mongoose";

const yuvaProfileSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      unique: true,
      index: true,
    },
    fullName: {
      type: Schema.Types.String,
      required: [true, "Full name is required."],
      trim: true,
      maxlength: 80,
    },
    username: {
      type: Schema.Types.String,
      trim: true,
      lowercase: true,
      unique: true,
      sparse: true,
      match: [/^[a-z0-9._]{3,30}$/, "Username must be 3-30 lowercase letters, numbers, dot or underscore."],
    },
    avatarUrl: {
      type: Schema.Types.String,
      trim: true,
      default: "",
    },
    city: {
      type: Schema.Types.String,
      trim: true,
      default: "",
    },
    state: {
      type: Schema.Types.String,
      trim: true,
      default: "",
    },
    ageGroup: {
      type: Schema.Types.String,
      enum: ["", "12-17", "13-17", "18-24", "25-28", "25-30", "31+"],
      default: "",
    },
    studyingOrProfession: {
      type: Schema.Types.String,
      trim: true,
      maxlength: 100,
      default: "",
    },
    educationOrInstitution: {
      type: Schema.Types.String,
      trim: true,
      maxlength: 120,
      default: "",
    },
    center: {
      type: Schema.Types.String,
      trim: true,
      maxlength: 100,
      default: "",
      index: true,
    },
    whatsappNumber: {
      type: Schema.Types.String,
      trim: true,
      maxlength: 20,
      default: "",
    },
    skills: {
      type: [Schema.Types.String],
      default: [],
      validate: {
        validator: (v: string[]) => v.length <= 8,
        message: "You can choose up to 8 skills.",
      },
    },
    hobbies: {
      type: [Schema.Types.String],
      default: [],
      validate: {
        validator: (v: string[]) => v.length <= 8,
        message: "You can choose up to 8 hobbies.",
      },
    },
    languages: {
      type: [Schema.Types.String],
      default: [],
      validate: {
        validator: (v: string[]) => v.length <= 6,
        message: "You can choose up to 6 languages.",
      },
    },
    bio: {
      type: Schema.Types.String,
      trim: true,
      maxlength: 160,
      default: "",
    },
    isPublic: {
      type: Schema.Types.Boolean,
      default: false,
    },
    isModeratedHidden: {
      type: Schema.Types.Boolean,
      default: false,
    },
    moderationNote: {
      type: Schema.Types.String,
      trim: true,
      maxlength: 200,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

yuvaProfileSchema.index({ isPublic: 1, isModeratedHidden: 1, city: 1 });
yuvaProfileSchema.index({ skills: 1 });
yuvaProfileSchema.index({ languages: 1 });
yuvaProfileSchema.index({ hobbies: 1 });

export const YuvaProfile =
  mongoose.models.YuvaProfile ||
  mongoose.model("YuvaProfile", yuvaProfileSchema);
