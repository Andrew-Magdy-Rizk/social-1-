import type { NextFunction, Request, Response } from 'express';
import type { ZodTypeAny } from 'zod';
export const validate = (schema: ZodTypeAny | { body?: ZodTypeAny; params?: ZodTypeAny; query?: ZodTypeAny }) => (req: Request, _res: Response, next: NextFunction) => {
  if ('parse' in schema) { const parsed = schema.parse({ body: req.body, params: req.params, query: req.query }); req.body = parsed.body; req.params = parsed.params; req.query = parsed.query; return next(); }
  if (schema.body) req.body = schema.body.parse(req.body); if (schema.params) req.params = schema.params.parse(req.params); if (schema.query) req.query = schema.query.parse(req.query); next();
};
