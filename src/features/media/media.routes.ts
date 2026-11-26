import { Router } from "express";
import multer from "multer";
import type { MediaController } from "./media.controller.js";
import { requireAuth, optionalAuth } from "../../shared/middleware/auth.middleware.js";

const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

export function createMediaRouter(controller: MediaController): Router {
  const router = Router();
  router.put("/users/me/avatar", requireAuth, upload.single("avatar"), controller.uploadAvatar);
  router.get("/users/:userId/avatar", optionalAuth, controller.getAvatar);
  return router;
}
