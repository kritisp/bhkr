import type { NextFunction, Request, RequestHandler, Response } from "express";
import jwt from "jsonwebtoken";
import { z } from "zod";

import type { UserDto } from "../lib/serialize.ts";
import { UserModel } from "../models/User.ts";

const tokenPayloadSchema = z.object({
  sub: z.string().min(1),
  email: z.email(),
  role: z.literal("staff"),
});

const authLocalsSchema = z.object({
  authUser: z.object({
    id: z.string(),
    email: z.string(),
    role: z.literal("staff"),
  }),
});

export interface AuthMiddleware {
  requireAuth: RequestHandler;
  requireStaff: RequestHandler;
}

export function signStaffToken(user: UserDto, jwtSecret: string): string {
  return jwt.sign({ sub: user.id, email: user.email, role: user.role }, jwtSecret, {
    expiresIn: "7d",
  });
}

export function getAuthUser(res: Response): UserDto | null {
  const parsed = authLocalsSchema.safeParse(res.locals);
  if (!parsed.success) {
    return null;
  }
  return parsed.data.authUser;
}

function requireStaff(_req: Request, res: Response, next: NextFunction): void {
  const authUser = getAuthUser(res);
  if (authUser === null || authUser.role !== "staff") {
    res.status(403).json({ error: "Staff access is required" });
    return;
  }
  next();
}

async function verifyRequestAuth(
  req: Request,
  res: Response,
  next: NextFunction,
  jwtSecret: string,
): Promise<void> {
  try {
    const header = req.headers.authorization;
    if (header === undefined || !header.startsWith("Bearer ")) {
      res.status(401).json({ error: "Unauthorized: missing bearer token" });
      return;
    }

    const token = header.slice("Bearer ".length).trim();
    if (token === "") {
      res.status(401).json({ error: "Unauthorized: empty token" });
      return;
    }

    let decoded: string | jwt.JwtPayload;
    try {
      decoded = jwt.verify(token, jwtSecret);
    } catch {
      res.status(401).json({ error: "Unauthorized: invalid or expired token" });
      return;
    }

    const parsed = tokenPayloadSchema.safeParse(decoded);
    if (!parsed.success) {
      res.status(401).json({ error: "Unauthorized: malformed token claims" });
      return;
    }

    const user = await UserModel.findById(parsed.data.sub);
    if (user === null) {
      res.status(401).json({ error: "Unauthorized: account not found" });
      return;
    }

    res.locals["authUser"] = {
      id: user.id,
      email: user.email,
      role: user.role,
    };
    next();
  } catch (error_) {
    next(error_);
  }
}

export function createAuthMiddleware(jwtSecret: string): AuthMiddleware {
  const requireAuth: RequestHandler = (req: Request, res: Response, next: NextFunction): void => {
    void verifyRequestAuth(req, res, next, jwtSecret);
  };

  return { requireAuth, requireStaff };
}
