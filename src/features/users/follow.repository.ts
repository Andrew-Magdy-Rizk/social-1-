import { Types } from "mongoose";
import { FollowModel, type Follow, type FollowRecord } from "./follow.model.js";

export class FollowRepository {
  find(followerId: string, followingId: string) { return FollowModel.findOne({ followerId, followingId }).lean<FollowRecord | null>(); }
  async create(followerId: string, followingId: string, status: "pending" | "accepted") { return FollowModel.create({ followerId, followingId, status }); }
  remove(followerId: string, followingId: string) { return FollowModel.deleteOne({ followerId, followingId }); }
  incoming(userId: string, skip: number, limit: number) { return FollowModel.find({ followingId: userId, status: "pending" }).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean<FollowRecord[]>(); }
  async decide(id: string, ownerId: string, accepted: boolean) { return accepted ? FollowModel.findOneAndUpdate({ _id: id, followingId: ownerId, status: "pending" }, { status: "accepted" }, { new: true }).lean<FollowRecord | null>() : FollowModel.findOneAndDelete({ _id: id, followingId: ownerId, status: "pending" }).lean<FollowRecord | null>(); }
  accepted(followerId: string, followingId: string) { return FollowModel.exists({ followerId, followingId, status: "accepted" }); }
  async relatedIds(userId: string) { const rows = await FollowModel.find({ followerId: userId }, { followingId: 1 }).lean<Follow[]>(); return rows.map(r => r.followingId as Types.ObjectId); }
}
