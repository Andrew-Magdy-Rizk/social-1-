import type { NextFunction, Request, Response } from "express";
import { AppError } from "../../shared/errors/app-error.js";
import type { MediaService } from "./media.service.js";

export class MediaController {
  public constructor(private readonly media: MediaService) {}

  uploadAvatar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.auth) throw new AppError(401, "UNAUTHENTICATED", "Authentication is required");
      if (!req.file) throw new AppError(400, "AVATAR_REQUIRED", "An avatar file is required");
      const avatar = await this.media.uploadAvatar(req.auth.userId, req.file);
      res.status(200).json({ data: avatar });
    } catch (error) { next(error); }
  };

  getAvatar = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    try {
      const userId = Array.isArray(req.params.userId) ? req.params.userId[0] : req.params.userId;
      if (!userId) throw new AppError(400, "VALIDATION_ERROR", "Invalid user id");
      const avatar = await this.media.getAvatar(req.auth?.userId, userId);
      res.set("Cache-Control", "no-store").status(200).json({ data: avatar });
    } catch (error) { next(error); }
  };
}
