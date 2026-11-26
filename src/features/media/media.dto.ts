import { z } from "zod";

export const avatarParamsSchema = z.object({ userId: z.string().regex(/^[a-f\d]{24}$/i, "Invalid user id") });
export type AvatarParamsDto = z.infer<typeof avatarParamsSchema>;

export interface AvatarResponseDto { avatarUrl: string; expiresIn: number }

export const allowedAvatarTypes = new Map<string, string>([
  ["image/jpeg", "jpg"], ["image/png", "png"], ["image/webp", "webp"],
]);

/** Inspects the binary signature; do not trust the multipart content type alone. */
export function detectImageType(buffer: Buffer): "image/jpeg" | "image/png" | "image/webp" | undefined {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return "image/jpeg";
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) return "image/png";
  if (buffer.length >= 12 && buffer.subarray(0, 4).toString("ascii") === "RIFF" && buffer.subarray(8, 12).toString("ascii") === "WEBP") return "image/webp";
  return undefined;
}
