import { Types } from "mongoose";
import { AppError } from "../../shared/errors/app-error.js";
import { UserRepository } from "./user.repository.js";
import { FollowRepository } from "./follow.repository.js";
import type { PrivacyDto, UpdateProfileDto } from "./user.dto.js";
import type { UserRecord } from "./user.model.js";

type Cache = { get(key: string): Promise<string | null>; set(key: string, value: string, ttl: number): Promise<void>; delete(key: string): Promise<void> };
export class UserService {
  constructor(private readonly users = new UserRepository(), private readonly follows = new FollowRepository(), private readonly cache?: Cache) {}
  private key(id: string) { return `user:public:${id}`; }
  private card(u: UserRecord) { return { id: String(u._id), username: u.username, displayName: u.displayName, privacy: u.privacy }; }
  private full(u: UserRecord) { return { ...this.card(u), bio: u.bio, avatarObjectKey: u.avatarObjectKey }; }
  async getProfile(viewerId: string | undefined, targetId: string) {
    if (!viewerId) { const cached = await this.cache?.get(this.key(targetId)); if (cached) return JSON.parse(cached) as ReturnType<UserService['full']>; }
    const target = await this.users.findById(targetId); if (!target) throw new AppError(404, "USER_NOT_FOUND", "User not found");
    if (viewerId === targetId) return { ...this.full(target), email: target.email, emailVerifiedAt: target.emailVerifiedAt };
    const permitted = target.privacy === "public" || (!!viewerId && await this.follows.accepted(viewerId, targetId));
    if (!permitted) return this.card(target);
    const response = this.full(target);
    if (!viewerId && target.privacy === 'public') await this.cache?.set(this.key(targetId), JSON.stringify(response), 60);
    return response;
  }
  async getMe(id: string) { return this.getProfile(id, id); }
  async updateProfile(id: string, dto: UpdateProfileDto) {
    if (dto.username) { const existing = await this.users.findByUsername(dto.username); if (existing && String(existing._id) !== id) throw new AppError(409, "USERNAME_TAKEN", "Username is already in use"); }
    const user = await this.users.update(id, dto); if (!user) throw new AppError(404, "USER_NOT_FOUND", "User not found"); await this.cache?.delete(this.key(id)); return this.getMe(id);
  }
  async updatePrivacy(id: string, dto: PrivacyDto) { const u = await this.users.update(id, dto); if (!u) throw new AppError(404, "USER_NOT_FOUND", "User not found"); await this.cache?.delete(this.key(id)); return this.getMe(id); }
  async follow(followerId: string, targetId: string) {
    if (followerId === targetId) throw new AppError(400, "SELF_FOLLOW", "Cannot follow yourself");
    const target = await this.users.findById(targetId); if (!target) throw new AppError(404, "USER_NOT_FOUND", "User not found");
    const exists = await this.follows.find(followerId, targetId); if (exists) return { status: exists.status };
    try { const relation = await this.follows.create(followerId, targetId, target.privacy === "private" ? "pending" : "accepted"); return { status: relation.status }; }
    catch { const relation = await this.follows.find(followerId, targetId); if (relation) return { status: relation.status }; throw new AppError(409, "FOLLOW_CONFLICT", "Follow request conflicted"); }
  }
  async unfollow(followerId: string, targetId: string) { await this.follows.remove(followerId, targetId); }
  async requests(ownerId: string, page: number, limit: number) { const rows = await this.follows.incoming(ownerId, (page - 1) * limit, limit); return { items: rows.map(r => ({ id: String(r._id), followerId: String(r.followerId), createdAt: r.createdAt })), page, limit }; }
  async decide(ownerId: string, id: string, decision: "accept" | "reject") { const result = await this.follows.decide(id, ownerId, decision === "accept"); if (!result) throw new AppError(404, "FOLLOW_REQUEST_NOT_FOUND", "Follow request not found"); }
  async search(viewerId: string, q: string, page: number, limit: number) { const users = await this.users.search(q.toLowerCase(), (page - 1) * limit, limit, viewerId); return { items: await Promise.all(users.map(u => this.getProfile(viewerId, String(u._id)))), page, limit }; }
  async suggestions(viewerId: string, page: number, limit: number) { const related = await this.follows.relatedIds(viewerId); related.push(new Types.ObjectId(viewerId)); const users = await this.users.suggestions(related, limit, (page - 1) * limit); return { items: users.map(u => this.card(u)), page, limit }; }
  async mayView(viewerId: string | undefined, targetId: string) { const u = await this.users.findById(targetId); return !!u && (u.privacy === "public" || viewerId === targetId || (!!viewerId && !!await this.follows.accepted(viewerId, targetId))); }
}
