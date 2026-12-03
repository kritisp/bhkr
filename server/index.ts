import { createApp } from "./app.ts";
import { connectDatabase } from "./config/db.ts";
import { loadConfig } from "./config/env.ts";
import { logError, logInfo } from "./lib/logger.ts";
import { seedDatabase } from "./seed.ts";

async function startServer(): Promise<void> {
  const config = loadConfig();
  await connectDatabase(config.mongoUri);

  // Ensure initial catalog & staff invites exist on first boot in fresh databases.
  if (process.env["AUTO_SEED"] !== "false") {
    await seedDatabase();
  }

  const app = createApp(config);
  app.listen(config.port, () => {
    logInfo(`API listening on port ${config.port} (${config.nodeEnv})`);
  });
}

try {
  await startServer();
} catch (error_) {
  const message = error_ instanceof Error ? error_.message : String(error_);
  logError(`Failed to start server: ${message}`);
  process.exitCode = 1;
}
