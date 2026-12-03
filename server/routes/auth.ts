import crypto from "node:crypto";
import bcrypt from "bcrypt";
import type { Request, Response } from "express";
import { Router } from "express";
import { z } from "zod";

import type { ServerConfig } from "../config/env.ts";
import { asyncHandler } from "../lib/asyncHandler.ts";
import { logInfo } from "../lib/logger.ts";
import { serializeUser } from "../lib/serialize.ts";
import { createAuthMiddleware, getAuthUser, signStaffToken } from "../middleware/auth.ts";
import { StaffInviteModel } from "../models/StaffInvite.ts";
import { UserModel } from "../models/User.ts";

const BCRYPT_ROUNDS = 10;
const RESET_TOKEN_TTL_MS = 30 * 60 * 1000;

const credentialsSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

const registerSchema = z.object({
  email: z.email("Enter a valid email address"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

const forgotSchema = z.object({
  email: z.email("Enter a valid email address"),
});

const resetSchema = z.object({
  token: z.string().trim().min(1, "Reset token is required"),
  password: z.string().min(8, "Password must be at least 8 characters"),
});

function hashResetToken(token: string): string {
  return crypto.createHash("sha256").update(token, "utf8").digest("hex");
}

export function createAuthRouter(config: ServerConfig): Router {
  const router = Router();
  const { requireAuth } = createAuthMiddleware(config.jwtSecret);

  router.post(
    "/login",
    asyncHandler(async (req: Request, res: Response): Promise<void> => {
      const parsed = credentialsSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Invalid login details" });
        return;
      }

      const email = parsed.data.email.trim().toLowerCase();
      const user = await UserModel.findOne({ email });
      if (user === null) {
        res.status(401).json({ error: "Invalid email or password" });
        return;
      }

      const valid = await bcrypt.compare(parsed.data.password, user.password_hash);
      if (!valid) {
        res.status(401).json({ error: "Invalid email or password" });
        return;
      }

      const dto = serializeUser(user);
      const token = signStaffToken(dto, config.jwtSecret);
      res.json({ token, user: dto });
    }),
  );

  router.post(
    "/register",
    asyncHandler(async (req: Request, res: Response): Promise<void> => {
      const parsed = registerSchema.safeParse(req.body);
      if (!parsed.success) {
        res
          .status(400)
          .json({ error: parsed.error.issues[0]?.message ?? "Invalid registration details" });
        return;
      }

      const email = parsed.data.email.trim().toLowerCase();
      const invite = await StaffInviteModel.findOne({ email });
      if (invite === null) {
        res.status(403).json({
          error: "This email is not on the invited staff list. Ask an administrator for an invite.",
        });
        return;
      }

      const existing = await UserModel.findOne({ email });
      if (existing !== null) {
        res.status(409).json({
          error: "An account with this email already exists. Please sign in.",
        });
        return;
      }

      const passwordHash = await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS);
      const created = await UserModel.create({
        email,
        password_hash: passwordHash,
        role: "staff",
      });

      const dto = serializeUser(created);
      res.status(201).json({
        message: "Your invited staff account is ready. Sign in with your new password.",
        user: dto,
      });
    }),
  );

  router.get("/me", requireAuth, (_req: Request, res: Response): void => {
    const user = getAuthUser(res);
    if (user === null) {
      res.status(401).json({ error: "Unauthorized" });
      return;
    }
    res.json({ user });
  });

  router.post(
    "/forgot-password",
    asyncHandler(async (req: Request, res: Response): Promise<void> => {
      const parsed = forgotSchema.safeParse(req.body);
      if (!parsed.success) {
        res.status(400).json({ error: parsed.error.issues[0]?.message ?? "Enter a valid email" });
        return;
      }

      const genericMessage =
        "If that email has an account, instructions to choose a new password have been prepared.";

      // Production mode never exposes reset tokens in HTTP responses (SMTP or external mailer required).
      if (config.isProduction) {
        res.json({ message: genericMessage });
        return;
      }

      const email = parsed.data.email.trim().toLowerCase();
      const user = await UserModel.findOne({ email });
      if (user === null) {
        res.json({ message: genericMessage });
        return;
      }

      const rawToken = crypto.randomBytes(32).toString("hex");
      user.reset_token_hash = hashResetToken(rawToken);
      user.reset_token_expires_at = new Date(Date.now() + RESET_TOKEN_TTL_MS);
      await user.save();

      const devResetPath = `/reset-password?token=${rawToken}`;
      logInfo(`[DEV ONLY] Password reset path for ${email}: ${devResetPath}`);

      res.json({
        message: genericMessage,
        devResetToken: rawToken,
        devResetPath,
      });
    }),
  );

  router.post(
    "/reset-password",
    asyncHandler(async (req: Request, res: Response): Promise<void> => {
      const parsed = resetSchema.safeParse(req.body);
      if (!parsed.success) {
        res
          .status(400)
          .json({ error: parsed.error.issues[0]?.message ?? "Invalid password reset request" });
        return;
      }

      const tokenHash = hashResetToken(parsed.data.token);
      const user = await UserModel.findOne({
        reset_token_hash: tokenHash,
        reset_token_expires_at: { $gt: new Date() },
      });

      if (user === null) {
        res.status(400).json({ error: "This password reset link is invalid or has expired." });
        return;
      }

      user.password_hash = await bcrypt.hash(parsed.data.password, BCRYPT_ROUNDS);
      user.reset_token_hash = null;
      user.reset_token_expires_at = null;
      await user.save();

      const dto = serializeUser(user);
      const token = signStaffToken(dto, config.jwtSecret);
      res.json({ token, user: dto });
    }),
  );

  return router;
}
