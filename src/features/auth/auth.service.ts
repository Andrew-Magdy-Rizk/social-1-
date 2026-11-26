import crypto from "node:crypto";
import { promisify } from "node:util";
import jwt from "jsonwebtoken";
import { OAuth2Client } from "google-auth-library";
import { Types } from "mongoose";
import { AppError } from "../../shared/errors/app-error.js";
import { env } from "../../config/env.js";
import { UserModel } from "../users/user.model.js";
import { EmailChallengeRepository } from "./email-challenge.repository.js";
import { OAuthStateModel } from "./oauth-state.model.js";
import { SessionRepository } from "./session.repository.js";
import { MailerService } from '../../shared/services/mailer.js';

const scrypt = promisify(crypto.scrypt);
const digest = (value: string) => crypto.createHash("sha256").update(value).digest("hex");
const randomToken = () => crypto.randomBytes(32).toString("base64url");
const passwordHash = async (password: string) => { const salt = crypto.randomBytes(16).toString("hex"); return `${salt}:${(await scrypt(password, salt, 64) as Buffer).toString("hex")}`; };
const verifyPassword = async (password: string, stored: string) => { const [salt, key] = stored.split(":"); if (!salt || !key) return false; const derived = await scrypt(password, salt, 64) as Buffer; return crypto.timingSafeEqual(derived, Buffer.from(key, "hex")); };

export class AuthService {
  private readonly sessions = new SessionRepository();
  private readonly challenges = new EmailChallengeRepository();
  private readonly google = new OAuth2Client(env.GOOGLE_CLIENT_ID);
  private readonly mailer = new MailerService();
  async register(input: { email: string; username: string; displayName: string; password: string }) {
    const exists = await UserModel.exists({ $or: [{ email: input.email }, { username: input.username }] });
    if (exists) throw new AppError(409, "ACCOUNT_EXISTS", "Email or username is already in use");
    const user = await UserModel.create({ email: input.email, username: input.username, displayName: input.displayName, passwordHash: await passwordHash(input.password), privacy: "public" });
    await this.sendChallenge(user._id, user.email, "verify_email");
    return { id: user.id, email: user.email, username: user.username, displayName: user.displayName };
  }
  async verifyEmail(token: string) { const challenge = await this.challenges.consume(digest(token), "verify_email"); if (!challenge) throw new AppError(400, "INVALID_TOKEN", "Verification link is invalid or expired"); await UserModel.updateOne({ _id: challenge.userId }, { $set: { emailVerifiedAt: new Date() } }); }
  async resendVerification(email: string) { const user = await UserModel.findOne({ email }); if (user && !user.emailVerifiedAt) await this.sendChallenge(user._id, user.email, "verify_email"); }
  async login(email: string, password: string, meta: { ip?: string; userAgent?: string }) {
    const user = await UserModel.findOne({ email });
    if (!user || !user.passwordHash || !(await verifyPassword(password, user.passwordHash))) throw new AppError(401, "INVALID_CREDENTIALS", "Invalid email or password");
    if (!user.emailVerifiedAt) throw new AppError(403, "EMAIL_UNVERIFIED", "Verify your email before signing in");
    return this.createSession(user._id, meta);
  }
  async refresh(refreshToken: string) {
    const claims = this.verify(refreshToken, env.JWT_REFRESH_SECRET, "refresh") as { sub: string; sid: string };
    const oldHash = digest(refreshToken); const next = this.refreshJwt(claims.sub, claims.sid);
    const session = await this.sessions.rotate(claims.sid, oldHash, digest(next), new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86400000));
    if (!session) { await this.sessions.revoke(claims.sid); throw new AppError(401, "REFRESH_REUSED", "Refresh token is invalid or was already used"); }
    return this.tokens(claims.sub, session.id, next);
  }
  async logout(sessionId: string) { await this.sessions.revoke(sessionId); }
  async forgotPassword(email: string) { const user = await UserModel.findOne({ email }); if (user?.passwordHash) await this.sendChallenge(user._id, user.email, "reset_password"); }
  async resetPassword(token: string, password: string) { const challenge = await this.challenges.consume(digest(token), "reset_password"); if (!challenge) throw new AppError(400, "INVALID_TOKEN", "Reset link is invalid or expired"); await UserModel.updateOne({ _id: challenge.userId }, { $set: { passwordHash: await passwordHash(password) } }); await this.sessions.revokeAllForUser(challenge.userId.toString()); }
  async googleUrl(purpose: "signin" | "link", userId?: string, sessionId?: string) {
    if (!env.GOOGLE_CLIENT_ID || !env.GOOGLE_CLIENT_SECRET || !env.GOOGLE_REDIRECT_URI) throw new AppError(503, "GOOGLE_UNAVAILABLE", "Google OAuth is not configured");
    const state = randomToken(); const verifier = randomToken(); const challenge = crypto.createHash("sha256").update(verifier).digest("base64url");
    await OAuthStateModel.create({ stateHash: digest(state), codeVerifier: verifier, purpose, userId: userId ? new Types.ObjectId(userId) : null, sessionId: sessionId ? new Types.ObjectId(sessionId) : null, expiresAt: new Date(Date.now() + 600000) });
    const client = new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, env.GOOGLE_REDIRECT_URI);
    return client.generateAuthUrl({ access_type: "offline", scope: ["openid", "email", "profile"], state, code_challenge: challenge, code_challenge_method: "S256" as never, prompt: "select_account" });
  }
  async googleCallback(code: string, state: string) {
    const record = await OAuthStateModel.findOneAndUpdate({ stateHash: digest(state), usedAt: null, expiresAt: { $gt: new Date() } }, { $set: { usedAt: new Date() } }, { new: true });
    if (!record) throw new AppError(400, "INVALID_OAUTH_STATE", "OAuth state is invalid or expired");
    const client = new OAuth2Client(env.GOOGLE_CLIENT_ID, env.GOOGLE_CLIENT_SECRET, env.GOOGLE_REDIRECT_URI);
    const { tokens } = await client.getToken({ code, codeVerifier: record.codeVerifier }); if (!tokens.id_token) throw new AppError(401, "GOOGLE_ID_TOKEN_MISSING", "Google identity token is missing");
    const ticket = await this.google.verifyIdToken({ idToken: tokens.id_token, audience: env.GOOGLE_CLIENT_ID }); const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || !payload.email_verified) throw new AppError(401, "INVALID_GOOGLE_IDENTITY", "Google email must be verified");
    if (record.purpose === "link") { if (!record.userId || !record.sessionId || !(await this.sessions.findActive(record.sessionId.toString()))) throw new AppError(401, "SESSION_REVOKED", "Original session is no longer active"); const conflict = await UserModel.exists({ googleSub: payload.sub, _id: { $ne: record.userId } }); if (conflict) throw new AppError(409, "GOOGLE_ALREADY_LINKED", "Google account is linked to another user"); await UserModel.updateOne({ _id: record.userId }, { $set: { googleSub: payload.sub } }); return { linked: true }; }
    let user = await UserModel.findOne({ googleSub: payload.sub });
    if (!user) { if (await UserModel.exists({ email: payload.email.toLowerCase() })) throw new AppError(409, "GOOGLE_LINK_REQUIRED", "Sign in normally and link Google from account settings"); const base = (payload.email.split("@")[0] ?? "user").toLowerCase().replace(/[^a-z0-9_]/g, "_").slice(0, 24); let username = base.length >= 3 ? base : `user_${base}`; if (await UserModel.exists({ username })) username = `${username.slice(0, 23)}_${crypto.randomBytes(3).toString("hex")}`; user = await UserModel.create({ email: payload.email.toLowerCase(), username, displayName: payload.name?.slice(0, 80) || username, googleSub: payload.sub, emailVerifiedAt: new Date(), privacy: "public" }); }
    return this.createSession(user._id, {});
  }
  async assertActiveSession(sessionId: string) { if (!(await this.sessions.findActive(sessionId))) throw new AppError(401, "SESSION_REVOKED", "Session is no longer active"); }
  private async createSession(userId: Types.ObjectId, meta: { ip?: string; userAgent?: string }) { const session = await this.sessions.create({ userId, refreshTokenHash: "pending", expiresAt: new Date(Date.now() + env.REFRESH_TOKEN_TTL_DAYS * 86400000), ...meta }); const refresh = this.refreshJwt(userId.toString(), session.id); await this.sessions.setRefreshHash(session.id, digest(refresh)); return this.tokens(userId.toString(), session.id, refresh); }
  private refreshJwt(userId: string, sessionId: string) { return jwt.sign({ sub: userId, sid: sessionId, typ: "refresh", jti: randomToken() }, env.JWT_REFRESH_SECRET, { algorithm: "HS256", expiresIn: `${env.REFRESH_TOKEN_TTL_DAYS}d` }); }
  private tokens(userId: string, sessionId: string, refreshToken: string) { return { accessToken: jwt.sign({ sub: userId, sid: sessionId, typ: "access" }, env.JWT_ACCESS_SECRET, { algorithm: "HS256", expiresIn: `${env.ACCESS_TOKEN_TTL_MINUTES}m` }), refreshToken }; }
  private verify(token: string, secret: string, typ: "access" | "refresh") { try { const decoded = jwt.verify(token, secret, { algorithms: ["HS256"] }); if (typeof decoded === "string" || decoded.typ !== typ || typeof decoded.sub !== "string" || typeof decoded.sid !== "string") throw new Error(); return decoded; } catch { throw new AppError(401, "INVALID_TOKEN", "Token is invalid or expired"); } }
  private async sendChallenge(userId: Types.ObjectId, email: string, purpose: "verify_email" | "reset_password") { const token = randomToken(); await this.challenges.issue(userId, purpose, digest(token), new Date(Date.now() + 3600000)); const path = purpose === "verify_email" ? "/auth/verify-email" : "/auth/reset-password"; await this.mailer.sendLink(email, purpose === 'verify_email' ? 'Verify your email' : 'Reset your password', `${env.APP_URL}${path}?token=${token}`); }
}
