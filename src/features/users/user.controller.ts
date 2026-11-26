import type { NextFunction, Request, Response } from "express";
import { UserService } from "./user.service.js";
import { decisionSchema, paginationSchema, requestIdSchema, searchSchema, settingsSchema, updateProfileSchema, userIdSchema } from "./user.dto.js";

type AuthRequest = Request & { auth?: { userId: string } };
export class UserController {
  constructor(private readonly service = new UserService()) {}
  private user(req: AuthRequest) { if (!req.auth) throw new Error("Authentication middleware missing"); return req.auth.userId; }
  me = async (req: AuthRequest, res: Response, next: NextFunction) => { try { res.json({ data: await this.service.getMe(this.user(req)) }); } catch (e) { next(e); } };
  updateMe = async (req: AuthRequest, res: Response, next: NextFunction) => { try { res.json({ data: await this.service.updateProfile(this.user(req), updateProfileSchema.parse(req.body)) }); } catch (e) { next(e); } };
  settings = async (req: AuthRequest, res: Response, next: NextFunction) => { try { res.json({ data: await this.service.updatePrivacy(this.user(req), settingsSchema.parse(req.body)) }); } catch (e) { next(e); } };
  profile = async (req: AuthRequest, res: Response, next: NextFunction) => { try { const { userId } = userIdSchema.parse(req.params); res.json({ data: await this.service.getProfile(req.auth?.userId, userId) }); } catch (e) { next(e); } };
  follow = async (req: AuthRequest, res: Response, next: NextFunction) => { try { const { userId } = userIdSchema.parse(req.params); res.json({ data: await this.service.follow(this.user(req), userId) }); } catch (e) { next(e); } };
  unfollow = async (req: AuthRequest, res: Response, next: NextFunction) => { try { const { userId } = userIdSchema.parse(req.params); await this.service.unfollow(this.user(req), userId); res.status(204).end(); } catch (e) { next(e); } };
  requests = async (req: AuthRequest, res: Response, next: NextFunction) => { try { const p = paginationSchema.parse(req.query); res.json({ data: await this.service.requests(this.user(req), p.page, p.limit) }); } catch (e) { next(e); } };
  decide = async (req: AuthRequest, res: Response, next: NextFunction) => { try { const { requestId } = requestIdSchema.parse(req.params); const { decision } = decisionSchema.parse(req.body); await this.service.decide(this.user(req), requestId, decision); res.status(204).end(); } catch (e) { next(e); } };
  search = async (req: AuthRequest, res: Response, next: NextFunction) => { try { const q = searchSchema.parse(req.query); res.json({ data: await this.service.search(this.user(req), q.q, q.page, q.limit) }); } catch (e) { next(e); } };
  suggestions = async (req: AuthRequest, res: Response, next: NextFunction) => { try { const p = paginationSchema.parse(req.query); res.json({ data: await this.service.suggestions(this.user(req), p.page, p.limit) }); } catch (e) { next(e); } };
}
