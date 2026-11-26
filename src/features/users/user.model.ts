import { Schema, model, type InferSchemaType, type Types } from "mongoose";

const userSchema = new Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    username: {
      type: String,
      required: true,
      unique: true,
      trim: true,
      lowercase: true,
    },
    displayName: { type: String, required: true, trim: true, maxlength: 80 },
    bio: { type: String, default: "", maxlength: 500 },
    passwordHash: { type: String },
    emailVerifiedAt: { type: Date },
    privacy: { type: String, enum: ["public", "private"], default: "public" },
    avatarObjectKey: { type: String },
    googleSub: { type: String },
  },
  { timestamps: true, versionKey: false },
);
userSchema.index(
  { googleSub: 1 },
  { unique: true, partialFilterExpression: { googleSub: { $type: "string" } } },
);
userSchema.index({ displayName: 1 });
export type User = InferSchemaType<typeof userSchema>;
export type UserRecord = User & {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
};
export const UserModel = model("User", userSchema);
