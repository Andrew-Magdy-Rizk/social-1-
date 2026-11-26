import { Types } from "mongoose";
import { SessionModel } from "./session.model.js";

export class SessionRepository {
  create(input: {
    userId: Types.ObjectId;
    refreshTokenHash: string;
    expiresAt: Date;
    userAgent?: string;
    ip?: string;
  }) {
    return SessionModel.create(input);
  }
  findActive(id: string) {
    return SessionModel.findOne({
      _id: id,
      revokedAt: null,
      expiresAt: { $gt: new Date() },
    });
  }
  async rotate(
    id: string,
    expectedHash: string,
    nextHash: string,
    expiresAt: Date,
  ) {
    return SessionModel.findOneAndUpdate(
      {
        _id: id,
        refreshTokenHash: expectedHash,
        revokedAt: null,
        expiresAt: { $gt: new Date() },
      },
      {
        $set: { refreshTokenHash: nextHash, expiresAt, replacedAt: new Date() },
      },
      { new: true },
    );
  }
  revoke(id: string) {
    return SessionModel.updateOne(
      { _id: id, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }
  setRefreshHash(id: string, refreshTokenHash: string) {
    return SessionModel.updateOne({ _id: id }, { $set: { refreshTokenHash } });
  }
  revokeAllForUser(userId: string) {
    return SessionModel.updateMany(
      { userId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
  }
}
