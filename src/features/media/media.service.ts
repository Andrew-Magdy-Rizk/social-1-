import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand, S3Client } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { randomUUID } from "node:crypto";
import type { UserRepository } from "../users/user.repository.js";
import { AppError } from "../../shared/errors/app-error.js";
import { allowedAvatarTypes, detectImageType, type AvatarResponseDto } from "./media.dto.js";

export class MediaService {
  public constructor(
    private readonly users: UserRepository,
    private readonly s3: S3Client,
    private readonly bucket: string,
  ) {}

  async uploadAvatar(ownerId: string, file: Express.Multer.File): Promise<AvatarResponseDto> {
    const mime = detectImageType(file.buffer);
    if (!mime || !allowedAvatarTypes.has(mime)) throw new AppError(415, "UNSUPPORTED_MEDIA_TYPE", "Avatar must be a JPEG, PNG, or WebP image");
    const extension = allowedAvatarTypes.get(mime)!;
    const objectKey = `avatars/${ownerId}/${randomUUID()}.${extension}`;
    await this.s3.send(new PutObjectCommand({ Bucket: this.bucket, Key: objectKey, Body: file.buffer, ContentType: mime, CacheControl: "private, no-store" }));
    let oldKey: string | undefined;
    try {
      oldKey = await this.users.setAvatarObjectKey(ownerId, objectKey);
    } catch (error) {
      await this.deleteQuietly(objectKey);
      throw error;
    }
    if (oldKey && oldKey !== objectKey) await this.deleteQuietly(oldKey);
    return this.signObject(objectKey);
  }

  async getAvatar(viewerId: string | undefined, userId: string): Promise<AvatarResponseDto> {
    const user = await this.users.findById(userId);
    if (!user || !user.avatarObjectKey) throw new AppError(404, "AVATAR_NOT_FOUND", "Avatar not found");
    const permitted = await this.users.canViewProfile(viewerId, userId);
    if (!permitted) throw new AppError(404, "AVATAR_NOT_FOUND", "Avatar not found");
    return this.signObject(user.avatarObjectKey);
  }

  private async signObject(key: string): Promise<AvatarResponseDto> {
    const expiresIn = 60;
    const avatarUrl = await getSignedUrl(this.s3, new GetObjectCommand({ Bucket: this.bucket, Key: key }), { expiresIn });
    return { avatarUrl, expiresIn };
  }

  private async deleteQuietly(key: string): Promise<void> {
    try { await this.s3.send(new DeleteObjectCommand({ Bucket: this.bucket, Key: key })); } catch { /* orphan cleanup may be retried by ops */ }
  }
}
