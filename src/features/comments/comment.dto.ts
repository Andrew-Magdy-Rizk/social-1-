import { z } from 'zod';

const objectId = z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id');
export const postParamsSchema = z.object({ postId: objectId });
export const commentParamsSchema = z.object({ postId: objectId, commentId: objectId });
export const commentContentSchema = z.object({ content: z.string().trim().min(1).max(5000) }).strict();
export const commentPaginationSchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(20) });
export type CommentContentDto = z.infer<typeof commentContentSchema>;
export interface CommentResponseDto { id: string; postId: string; authorId: string; content: string; createdAt: Date; updatedAt: Date }
