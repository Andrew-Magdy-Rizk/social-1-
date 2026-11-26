import { z } from "zod";

const email = z
  .string()
  .trim()
  .email()
  .max(254)
  .transform((v) => v.toLowerCase());
export const registerSchema = z.object({
  email,
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,30}$/),
  displayName: z.string().trim().min(1).max(80),
  password: z.string().min(12).max(128),
});
export const loginSchema = z.object({
  email,
  password: z.string().min(1).max(128),
});
export const tokenSchema = z.object({ token: z.string().min(20).max(2048) });
export const refreshSchema = z.object({
  refreshToken: z.string().min(20).max(4096),
});
export const forgotSchema = z.object({ email });
export const resetSchema = tokenSchema.extend({
  password: z.string().min(12).max(128),
});
export const googleCallbackSchema = z.object({
  code: z.string().min(1),
  state: z.string().min(20),
});
export type RegisterDto = z.infer<typeof registerSchema>;
