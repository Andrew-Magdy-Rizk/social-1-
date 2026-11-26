import { Schema, model, type InferSchemaType } from "mongoose";

const emailChallengeSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      required: true,
      index: true,
      ref: "User",
    },
    purpose: {
      type: String,
      required: true,
      enum: ["verify_email", "reset_password"],
    },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);
emailChallengeSchema.index({ userId: 1, purpose: 1, usedAt: 1 });
export type EmailChallenge = InferSchemaType<typeof emailChallengeSchema>;
export const EmailChallengeModel = model(
  "EmailChallenge",
  emailChallengeSchema,
);
