import type { Response } from 'express';
export const ok = <T>(res: Response, data: T, status = 200, meta?: Record<string, unknown>) => res.status(status).json(meta ? { data, meta } : { data });
export const noContent = (res: Response) => res.status(204).end();
