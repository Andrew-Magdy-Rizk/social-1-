import { Router } from 'express';
import { requireAuth } from '../../shared/middleware/auth.middleware.js';
import { validate } from '../../shared/middleware/validate.js';
import { PostController } from './post.controller.js';
import { postContentSchema, postIdSchema, postPaginationSchema } from './post.dto.js';

export const postRouter = Router();
const controller = new PostController();
postRouter.use(requireAuth);
postRouter.post('/', validate({ body: postContentSchema }), controller.create);
postRouter.get('/', validate({ query: postPaginationSchema }), controller.list);
postRouter.get('/:postId', validate({ params: postIdSchema }), controller.get);
postRouter.patch('/:postId', validate({ params: postIdSchema, body: postContentSchema }), controller.update);
postRouter.delete('/:postId', validate({ params: postIdSchema }), controller.delete);
