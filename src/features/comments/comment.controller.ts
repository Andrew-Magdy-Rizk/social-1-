import type { NextFunction, Request, Response } from 'express';
import { CommentService } from './comment.service.js';
import type { CommentContentDto } from './comment.dto.js';

export class CommentController {
  constructor(private readonly service = new CommentService()) {}
  create = async (req: Request, res: Response, next: NextFunction) => { try { const { postId } = req.params as { postId: string }; const { content } = req.body as CommentContentDto; res.status(201).json({ data: await this.service.create(postId, req.auth!.userId, content) }); } catch (error) { next(error); } };
  list = async (req: Request, res: Response, next: NextFunction) => { try { const { postId } = req.params as { postId: string }; const page = Number(req.query.page); const limit = Number(req.query.limit); res.json({ data: await this.service.list(postId, req.auth!.userId, page, limit) }); } catch (error) { next(error); } };
  get = async (req: Request, res: Response, next: NextFunction) => { try { const { postId, commentId } = req.params as { postId: string; commentId: string }; res.json({ data: await this.service.get(postId, commentId, req.auth!.userId) }); } catch (error) { next(error); } };
  update = async (req: Request, res: Response, next: NextFunction) => { try { const { postId, commentId } = req.params as { postId: string; commentId: string }; const { content } = req.body as CommentContentDto; res.json({ data: await this.service.update(postId, commentId, req.auth!.userId, content) }); } catch (error) { next(error); } };
  delete = async (req: Request, res: Response, next: NextFunction) => { try { const { postId, commentId } = req.params as { postId: string; commentId: string }; await this.service.delete(postId, commentId, req.auth!.userId); res.status(204).end(); } catch (error) { next(error); } };
}
