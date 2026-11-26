import type { Request, Response, NextFunction } from "express";
import { AuthService } from "./auth.service.js";

export class AuthController {
  constructor(private readonly service = new AuthService()) {}
  register = async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.status(201).json({ data: await this.service.register(req.body) });
    } catch (e) {
      next(e);
    }
  };
  verifyEmail = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.service.verifyEmail(req.body.token);
      res.status(204).send();
    } catch (e) {
      next(e);
    }
  };
  resendVerification = async (
    req: Request,
    res: Response,
    next: NextFunction,
  ) => {
    try {
      await this.service.resendVerification(req.body.email);
      res.status(202).json({ data: { accepted: true } });
    } catch (e) {
      next(e);
    }
  };
  login = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const tokens = await this.service.login(
        req.body.email,
        req.body.password,
        { ip: req.ip, userAgent: req.get("user-agent") },
      );
      res.set("Cache-Control", "no-store").json({ data: tokens });
    } catch (e) {
      next(e);
    }
  };
  refresh = async (req: Request, res: Response, next: NextFunction) => {
    try {
      res
        .set("Cache-Control", "no-store")
        .json({ data: await this.service.refresh(req.body.refreshToken) });
    } catch (e) {
      next(e);
    }
  };
  logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.service.logout(req.auth!.sessionId);
      res.status(204).send();
    } catch (e) {
      next(e);
    }
  };
  forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.service.forgotPassword(req.body.email);
      res.status(202).json({ data: { accepted: true } });
    } catch (e) {
      next(e);
    }
  };
  resetPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
      await this.service.resetPassword(req.body.token, req.body.password);
      res.status(204).send();
    } catch (e) {
      next(e);
    }
  };
  googleStart = async (_req: Request, res: Response, next: NextFunction) => {
    try {
      res.redirect(302, await this.service.googleUrl("signin"));
    } catch (e) {
      next(e);
    }
  };
  googleLink = async (req: Request, res: Response, next: NextFunction) => {
    try {
      res.json({
        data: {
          url: await this.service.googleUrl(
            "link",
            req.auth!.userId,
            req.auth!.sessionId,
          ),
        },
      });
    } catch (e) {
      next(e);
    }
  };
  googleCallback = async (req: Request, res: Response, next: NextFunction) => {
    try {
      const result = await this.service.googleCallback(
        String(req.query.code),
        String(req.query.state),
      );
      res.set("Cache-Control", "no-store").json({ data: result });
    } catch (e) {
      next(e);
    }
  };
}
