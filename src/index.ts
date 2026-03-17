import { config } from "dotenv";
config();

import cron from "node-cron";
import { getEnv } from "./config/env.js";
import { collectAndStore } from "./services/collector.js";
import { closeDb, getSnapshotCount } from "./services/storage.js";

async function main(): Promise<void> {
  const env = getEnv();
  console.log("[Monitor] Nova Cidade orbit-monitor starting...");
  console.log(`[Monitor] L3 RPC: ${env.L3_RPC}`);
  console.log(`[Monitor] L2 RPC: ${env.L2_RPC}`);

  // Single run
  if (process.argv.includes("--once")) {
    await collectAndStore();
    const count = getSnapshotCount();
    console.log(`[Monitor] Total snapshots in DB: ${count}`);
    closeDb();
    process.exit(0);
  }

  // Daemon mode
  console.log(`[Monitor] Scheduling poll: ${env.POLL_CRON}`);
  cron.schedule(env.POLL_CRON, () => {
    collectAndStore().catch((error) => {
      console.error("[Monitor] Collection error:", error);
    });
  });

  // Run immediately on startup
  console.log("[Monitor] Running initial collection...");
  await collectAndStore();

  console.log("[Monitor] Daemon running. Waiting for next poll...");
}

process.on("SIGINT", () => {
  console.log("\n[Monitor] Shutting down...");
  closeDb();
  process.exit(0);
});

process.on("SIGTERM", () => {
  console.log("\n[Monitor] Shutting down...");
  closeDb();
  process.exit(0);
});

main().catch((error) => {
  console.error("[Monitor] Fatal error:", error);
  closeDb();
  process.exit(1);
});
