import type { ErrorRequestHandler, RequestHandler } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../errors/app-error.js';
export const notFound: RequestHandler = (_req, _res, next) => next(new AppError(404, 'NOT_FOUND', 'Route not found'));
export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  if (err instanceof ZodError) return void res.status(400).json({ error: { code: 'VALIDATION_ERROR', message: 'Invalid request' }, details: err.flatten() });
  if (err instanceof AppError) return void res.status(err.statusCode).json({ error: { code: err.code, message: err.message }, ...(err.details ? { details: err.details } : {}) });
  if ((err as { name?: string }).name === 'MulterError') return void res.status((err as { code?: string }).code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ error: { code: 'UPLOAD_ERROR', message: err.message } });
  if ((err as { code?: number }).code === 11000) return void res.status(409).json({ error: { code: 'CONFLICT', message: 'Resource already exists' } });
  if (['JsonWebTokenError', 'TokenExpiredError'].includes((err as { name?: string }).name ?? '')) return void res.status(401).json({ error: { code: 'INVALID_TOKEN', message: 'Invalid or expired token' } });
  return void res.status(500).json({ error: { code: 'INTERNAL_ERROR', message: 'An unexpected error occurred' } });
};
