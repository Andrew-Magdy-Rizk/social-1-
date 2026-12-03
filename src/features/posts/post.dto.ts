import { z } from 'zod';

export const postIdSchema = z.object({ postId: z.string().regex(/^[a-f\d]{24}$/i, 'Invalid id') });
export const postContentSchema = z.object({ content: z.string().trim().min(1) }).strict();
export const postPaginationSchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(20) });
export type PostContentDto = z.infer<typeof postContentSchema>;
export interface PostResponseDto { id: string; authorId: string; content: string; createdAt: Date; updatedAt: Date }
