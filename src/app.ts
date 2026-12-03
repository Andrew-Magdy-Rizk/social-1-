import express from "express";
import cors from "cors";
import { env } from "./config/env.js";
import { createAuthRouter } from "./features/auth/auth.routes.js";
import { AuthController } from "./features/auth/auth.controller.js";
import { userRouter } from "./features/users/user.routes.js";
import { createMediaRouter } from "./features/media/media.routes.js";
import { MediaController } from "./features/media/media.controller.js";
import { MediaService } from "./features/media/media.service.js";
import { UserRepository } from "./features/users/user.repository.js";
import { s3, s3Bucket } from "./config/s3.js";
import { errorHandler, notFound } from "./shared/middleware/error-handler.js";
import { postRouter } from "./features/posts/post.routes.js";
import { commentRouter } from "./features/comments/comment.routes.js";
export const createApp = () => {
  const app = express();
  app.disable("x-powered-by");
  app.use(
    cors({
      origin: env.CORS_ORIGINS.split(",").map((x) => x.trim()),
      methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    }),
  );
  app.use(express.json({ limit: "100kb" }));
  app.get("/health", (_req, res) => res.json({ data: { status: "ok" } }));
  app.use("/api/v1/auth", createAuthRouter(new AuthController()));
  app.use("/api/v1/users", userRouter);
  app.use(
    "/api/v1",
    createMediaRouter(
      new MediaController(
        new MediaService(new UserRepository(), s3, s3Bucket ?? ""),
      ),
    ),
  );
  app.use("/api/v1/posts", commentRouter);
  app.use("/api/v1/posts", postRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
};
