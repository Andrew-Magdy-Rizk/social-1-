import { Types } from "mongoose";
import { UserModel, type User, type UserRecord } from "./user.model.js";

export class UserRepository {
  findById(id: string) { return UserModel.findById(id).lean<UserRecord | null>(); }
  findByEmail(email: string) { return UserModel.findOne({ email }).lean<UserRecord | null>(); }
  findByUsername(username: string) { return UserModel.findOne({ username }).lean<UserRecord | null>(); }
  create(data: Partial<User>) { return UserModel.create(data); }
  update(id: string, data: Partial<User>) { return UserModel.findByIdAndUpdate(id, data, { new: true }).lean<UserRecord | null>(); }
  async setAvatarObjectKey(id: string, avatarObjectKey: string) { const user = await UserModel.findByIdAndUpdate(id, { avatarObjectKey }, { new: false }).lean<UserRecord | null>(); if (!user) throw new Error('User not found'); return user.avatarObjectKey ?? undefined; }
  async canViewProfile(viewerId: string | undefined, targetId: string) { const user = await this.findById(targetId); if (!user) return false; if (user.privacy === 'public' || viewerId === targetId) return true; if (!viewerId) return false; const { FollowModel } = await import('./follow.model.js'); return !!await FollowModel.exists({ followerId: viewerId, followingId: targetId, status: 'accepted' }); }
  search(prefix: string, skip: number, limit: number, excludeId: string) {
    const safe = prefix.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return UserModel.find({ _id: { $ne: new Types.ObjectId(excludeId) }, $or: [{ username: new RegExp(`^${safe}`, "i") }, { displayName: new RegExp(`^${safe}`, "i") }] }).sort({ username: 1, _id: 1 }).skip(skip).limit(limit).lean<UserRecord[]>();
  }
  suggestions(excludeIds: Types.ObjectId[], limit: number, skip: number) { return UserModel.find({ _id: { $nin: excludeIds }, privacy: "public" }).sort({ createdAt: -1, _id: -1 }).skip(skip).limit(limit).lean<UserRecord[]>(); }
}
