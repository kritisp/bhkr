import mongoose from "mongoose";

import { logInfo } from "../lib/logger.ts";

export async function connectDatabase(mongoUri: string): Promise<void> {
  if (mongoose.connection.readyState === mongoose.ConnectionStates.connected) {
    return;
  }
  await mongoose.connect(mongoUri);
  logInfo("Connected to MongoDB");
}

export async function disconnectDatabase(): Promise<void> {
  if (mongoose.connection.readyState === mongoose.ConnectionStates.disconnected) {
    return;
  }
  await mongoose.disconnect();
}

export function isDatabaseConnected(): boolean {
  return mongoose.connection.readyState === mongoose.ConnectionStates.connected;
}
