import { z } from "zod";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
export const updateProfileSchema = z.object({ displayName: z.string().trim().min(1).max(80).optional(), username: z.string().trim().toLowerCase().regex(/^[a-z0-9_]{3,30}$/).optional(), bio: z.string().max(500).optional() }).refine(v => Object.keys(v).length > 0);
export const settingsSchema = z.object({ privacy: z.enum(["public", "private"]) });
export const userIdSchema = z.object({ userId: objectId });
export const requestIdSchema = z.object({ requestId: objectId });
export const decisionSchema = z.object({ decision: z.enum(["accept", "reject"]) });
export const paginationSchema = z.object({ page: z.coerce.number().int().min(1).default(1), limit: z.coerce.number().int().min(1).max(50).default(20) });
export const searchSchema = paginationSchema.extend({ q: z.string().trim().min(1).max(80) });
export type UpdateProfileDto = z.infer<typeof updateProfileSchema>;
export type PrivacyDto = z.infer<typeof settingsSchema>;
