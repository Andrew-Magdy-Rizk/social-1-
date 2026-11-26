import type { NextFunction, Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env.js';
import { AppError } from '../errors/app-error.js';
import { SessionModel } from '../../features/auth/session.model.js';
type AccessClaims = jwt.JwtPayload & { sub: string; sid: string; typ: 'access' };
async function authenticate(req: Request, required: boolean): Promise<void> {
  const header = req.header('authorization');
  if (!header) { if (required) throw new AppError(401, 'UNAUTHENTICATED', 'Authentication is required'); return; }
  if (!header.startsWith('Bearer ')) throw new AppError(401, 'INVALID_TOKEN', 'Bearer token required');
  const claims = jwt.verify(header.slice(7), env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] }) as AccessClaims;
  if (claims.typ !== 'access' || !claims.sub || !claims.sid) throw new AppError(401, 'INVALID_TOKEN', 'Invalid access token');
  const session = await SessionModel.exists({ _id: claims.sid, userId: claims.sub, revokedAt: null, expiresAt: { $gt: new Date() } });
  if (!session) throw new AppError(401, 'SESSION_REVOKED', 'Session is no longer active');
  req.auth = { userId: claims.sub, sessionId: claims.sid };
}
const make = (required: boolean) => async (req: Request, _res: Response, next: NextFunction) => { try { await authenticate(req, required); next(); } catch (e) { next(e); } };
export const requireAuth = make(true); export const optionalAuth = make(false);
