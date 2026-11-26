import { Schema, model } from "mongoose";

const oauthStateSchema = new Schema(
  {
    stateHash: { type: String, required: true, unique: true },
    codeVerifier: { type: String, required: true },
    purpose: { type: String, required: true, enum: ["signin", "link"] },
    userId: { type: Schema.Types.ObjectId, default: null, ref: "User" },
    sessionId: { type: Schema.Types.ObjectId, default: null, ref: "Session" },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    usedAt: { type: Date, default: null },
  },
  { timestamps: true, versionKey: false },
);
export const OAuthStateModel = model("OAuthState", oauthStateSchema);
