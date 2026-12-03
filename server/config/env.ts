import dotenv from "dotenv";

dotenv.config();

export interface ServerConfig {
  port: number;
  nodeEnv: string;
  isProduction: boolean;
  mongoUri: string;
  jwtSecret: string;
  corsOrigins: Array<string>;
  initialStaffEmail: string;
  initialStaffPassword: string;
  extraInvitedEmails: Array<string>;
}

const DEFAULT_DEV_MONGO_URI = "mongodb://127.0.0.1:27017/javashipped";
const DEFAULT_DEV_JWT_SECRET = "javashipped-dev-jwt-secret-change-in-production";

function parseCsv(value: string | undefined): Array<string> {
  if (value === undefined || value.trim() === "") {
    return [];
  }
  return value
    .split(",")
    .map((entry) => entry.trim())
    .filter((entry) => entry !== "");
}

export function loadConfig(): ServerConfig {
  const nodeEnv = process.env["NODE_ENV"] ?? "development";
  const isProduction = nodeEnv === "production";

  const mongoUri = process.env["MONGODB_URI"] ?? (isProduction ? "" : DEFAULT_DEV_MONGO_URI);
  if (mongoUri === "") {
    throw new Error("MONGODB_URI environment variable is required in production.");
  }

  const jwtSecret = process.env["JWT_SECRET"] ?? (isProduction ? "" : DEFAULT_DEV_JWT_SECRET);
  if (jwtSecret === "") {
    throw new Error("JWT_SECRET environment variable is required in production.");
  }

  const portRaw = Number(process.env["PORT"] ?? "5000");
  const port = Number.isFinite(portRaw) && portRaw > 0 ? portRaw : 5000;

  const configuredOrigins = parseCsv(process.env["CORS_ORIGIN"]).map((origin) =>
    origin.replace(/\/+$/u, ""),
  );
  const corsOrigins =
    configuredOrigins.length > 0
      ? configuredOrigins
      : ["http://localhost:5173", "http://localhost:3000", "http://127.0.0.1:5173"];

  const initialStaffEmail = (
    process.env["INITIAL_STAFF_EMAIL"] ?? "barista@javashipped.local"
  ).toLowerCase();
  const initialStaffPassword = process.env["INITIAL_STAFF_PASSWORD"] ?? "JavaShipped#2026";
  const extraInvitedEmails = parseCsv(process.env["STAFF_INVITE_EMAILS"]).map((email) =>
    email.toLowerCase(),
  );

  return {
    port,
    nodeEnv,
    isProduction,
    mongoUri,
    jwtSecret,
    corsOrigins,
    initialStaffEmail,
    initialStaffPassword,
    extraInvitedEmails,
  };
}
