import { Router } from 'express';
import { requireAuth } from '../../shared/middleware/auth.middleware.js';
import { validate } from '../../shared/middleware/validate.js';
import { CommentController } from './comment.controller.js';
import { postParamsSchema, commentParamsSchema, commentContentSchema, commentPaginationSchema } from './comment.dto.js';

export const commentRouter = Router();
const controller = new CommentController();
commentRouter.use(requireAuth);
commentRouter.post('/:postId/comments', validate({ params: postParamsSchema, body: commentContentSchema }), controller.create);
commentRouter.get('/:postId/comments', validate({ params: postParamsSchema, query: commentPaginationSchema }), controller.list);
commentRouter.get('/:postId/comments/:commentId', validate({ params: commentParamsSchema }), controller.get);
commentRouter.patch('/:postId/comments/:commentId', validate({ params: commentParamsSchema, body: commentContentSchema }), controller.update);
commentRouter.delete('/:postId/comments/:commentId', validate({ params: commentParamsSchema }), controller.delete);
