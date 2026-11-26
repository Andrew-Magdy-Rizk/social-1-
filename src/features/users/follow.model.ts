import { Schema, model, type InferSchemaType, type Types } from "mongoose";

const followSchema = new Schema({
  followerId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  followingId: { type: Schema.Types.ObjectId, ref: "User", required: true },
  status: { type: String, enum: ["pending", "accepted"], required: true },
}, { timestamps: true, versionKey: false });
followSchema.index({ followerId: 1, followingId: 1 }, { unique: true });
followSchema.index({ followingId: 1, status: 1, createdAt: -1 });
export type Follow = InferSchemaType<typeof followSchema>;
export type FollowRecord = Follow & { _id: Types.ObjectId; createdAt: Date; updatedAt: Date };
export const FollowModel = model("Follow", followSchema);
