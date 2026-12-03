import bcrypt from "bcrypt";

import { connectDatabase, disconnectDatabase } from "./config/db.ts";
import { loadConfig } from "./config/env.ts";
import type { ServerConfig } from "./config/env.ts";
import { logError, logInfo } from "./lib/logger.ts";
import { DrinkModel } from "./models/Drink.ts";
import { UserModel } from "./models/User.ts";
import { INITIAL_DRINKS } from "./seedData.ts";

const BCRYPT_ROUNDS = 10;

export async function seedDatabase(config: ServerConfig = loadConfig()): Promise<void> {

  const existingDrinkCount = await DrinkModel.countDocuments();
  if (existingDrinkCount === 0) {
    await DrinkModel.insertMany([...INITIAL_DRINKS]);
    logInfo(`Seeded ${INITIAL_DRINKS.length} drinks`);
  } else {
    await Promise.all(
      INITIAL_DRINKS.map((drink) =>
        DrinkModel.updateOne({ name: drink.name }, { $setOnInsert: drink }, { upsert: true }),
      ),
    );
    logInfo("Verified drink catalog seed");
  }

  const existingStaff = await UserModel.findOne({ email: config.initialStaffEmail });
  if (existingStaff === null) {
    const passwordHash = await bcrypt.hash(config.initialStaffPassword, BCRYPT_ROUNDS);
    await UserModel.create({
      email: config.initialStaffEmail,
      password_hash: passwordHash,
      role: "staff",
    });
    logInfo(`Created initial staff account: ${config.initialStaffEmail}`);
  } else {
    logInfo(`Initial staff account already exists: ${config.initialStaffEmail}`);
  }
}

async function runSeedCli(): Promise<void> {
  const config = loadConfig();
  await connectDatabase(config.mongoUri);
  try {
    await seedDatabase();
  } finally {
    await disconnectDatabase();
  }
}

const isDirectEntry = process.argv[1] !== undefined && process.argv[1].endsWith("seed.ts");

if (isDirectEntry) {
  try {
    await runSeedCli();
  } catch (error_) {
    const message = error_ instanceof Error ? error_.message : String(error_);
    logError(`Seed failed: ${message}`);
    process.exitCode = 1;
  }
}
