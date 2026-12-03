import type { NextFunction, Request, Response } from 'express';
import { PostService } from './post.service.js';
import { postIdSchema, postPaginationSchema } from './post.dto.js';

export class PostController {
  constructor(private readonly service = new PostService()) {}
  create = async (req: Request, res: Response, next: NextFunction) => { try { res.status(201).json({ data: await this.service.create(req.auth!.userId, req.body.content) }); } catch (e) { next(e); } };
  list = async (req: Request, res: Response, next: NextFunction) => { try { const { page, limit } = postPaginationSchema.parse(req.query); res.json({ data: await this.service.list(req.auth!.userId, page, limit) }); } catch (e) { next(e); } };
  get = async (req: Request, res: Response, next: NextFunction) => { try { const { postId } = postIdSchema.parse(req.params); res.json({ data: await this.service.get(postId, req.auth!.userId) }); } catch (e) { next(e); } };
  update = async (req: Request, res: Response, next: NextFunction) => { try { const { postId } = postIdSchema.parse(req.params); res.json({ data: await this.service.update(postId, req.auth!.userId, req.body.content) }); } catch (e) { next(e); } };
  delete = async (req: Request, res: Response, next: NextFunction) => { try { const { postId } = postIdSchema.parse(req.params); await this.service.delete(postId, req.auth!.userId); res.status(204).end(); } catch (e) { next(e); } };
}
