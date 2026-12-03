import cors from "cors";
import type { Express, NextFunction, Request, Response } from "express";
import express from "express";

import { isDatabaseConnected } from "./config/db.ts";
import type { ServerConfig } from "./config/env.ts";
import { logError } from "./lib/logger.ts";
import { createAnalyticsRouter } from "./routes/analytics.ts";
import { createAuthRouter } from "./routes/auth.ts";
import { createDrinksRouter } from "./routes/drinks.ts";
import { createOrdersRouter } from "./routes/orders.ts";

export function createApp(config: ServerConfig): Express {
  const app = express();

  app.use(
    cors({
      origin: config.corsOrigins,
      credentials: false,
      methods: ["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
      allowedHeaders: ["Content-Type", "Authorization"],
    }),
  );

  app.use(express.json());

  app.get("/", (_req: Request, res: Response): void => {
    res.json({
      service: "javashipped-api",
      status: "ok",
      health: "/api/health",
    });
  });

  app.get("/api/health", (_req: Request, res: Response): void => {
    res.json({
      status: "ok",
      database: isDatabaseConnected() ? "connected" : "disconnected",
      environment: config.nodeEnv,
    });
  });

  app.use("/api/analytics", createAnalyticsRouter(config));
  app.use("/api/auth", createAuthRouter(config));
  app.use("/api/drinks", createDrinksRouter());
  app.use("/api/orders", createOrdersRouter(config));

  app.use("/api/{*splat}", (_req: Request, res: Response): void => {
    res.status(404).json({ error: "API route not found" });
  });

  app.use((err: Error, _req: Request, res: Response, _next: NextFunction): void => {
    logError(err.message);
    res.status(500).json({ error: "Internal server error" });
  });

  return app;
}
