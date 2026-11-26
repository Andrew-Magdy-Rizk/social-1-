import { Router } from "express";
import type { AuthController } from "./auth.controller.js";
import { requireAuth } from "../../shared/middleware/auth.middleware.js";
import { rateLimit } from "../../shared/middleware/rate-limit.js";
import { validate } from "../../shared/middleware/validate.js";
import {
  forgotSchema,
  googleCallbackSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
  resetSchema,
  tokenSchema,
} from "./auth.dto.js";

export const createAuthRouter = (controller: AuthController) => {
  const router = Router();
  router.post(
    "/register",
    rateLimit("register", 5, 3600),
    validate({ body: registerSchema }),
    controller.register,
  );
  router.post(
    "/verify-email",
    validate({ body: tokenSchema }),
    controller.verifyEmail,
  );
  router.post(
    "/resend-verification",
    rateLimit("resend-verification", 5, 3600),
    validate({ body: forgotSchema }),
    controller.resendVerification,
  );
  router.post(
    "/login",
    rateLimit("login", 10, 900),
    validate({ body: loginSchema }),
    controller.login,
  );
  router.post(
    "/refresh",
    validate({ body: refreshSchema }),
    controller.refresh,
  );
  router.post("/logout", requireAuth, controller.logout);
  router.post(
    "/forgot-password",
    rateLimit("forgot-password", 5, 3600),
    validate({ body: forgotSchema }),
    controller.forgotPassword,
  );
  router.post(
    "/reset-password",
    validate({ body: resetSchema }),
    controller.resetPassword,
  );
  router.get("/google", controller.googleStart);
  router.post("/google/link", requireAuth, controller.googleLink);
  router.get(
    "/google/callback",
    validate({ query: googleCallbackSchema }),
    controller.googleCallback,
  );
  return router;
};
