import { Types } from "mongoose";
import { EmailChallengeModel } from "./email-challenge.model.js";

export class EmailChallengeRepository {
  async issue(
    userId: Types.ObjectId,
    purpose: "verify_email" | "reset_password",
    tokenHash: string,
    expiresAt: Date,
  ) {
    await EmailChallengeModel.updateMany(
      { userId, purpose, usedAt: null },
      { $set: { usedAt: new Date() } },
    );
    return EmailChallengeModel.create({
      userId,
      purpose,
      tokenHash,
      expiresAt,
    });
  }
  consume(tokenHash: string, purpose: "verify_email" | "reset_password") {
    return EmailChallengeModel.findOneAndUpdate(
      { tokenHash, purpose, usedAt: null, expiresAt: { $gt: new Date() } },
      { $set: { usedAt: new Date() } },
      { new: true },
    );
  }
}
