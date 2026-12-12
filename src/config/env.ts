import { config } from "dotenv";
import { z } from "zod";

config();

const EnvSchema = z.object({
  L3_RPC: z.url().default("https://wattswap.novaims.unl.pt/"),
  L2_RPC: z.url().default("https://sepolia-rollup.arbitrum.io/rpc"),
  POLL_CRON: z.string().default("*/5 * * * *"),
});

export type Env = z.infer<typeof EnvSchema>;

let _env: Env | null = null;

export function getEnv(): Env {
  if (!_env) {
    const result = EnvSchema.safeParse(process.env);
    if (!result.success) {
      console.error("Invalid environment variables:");
      for (const issue of result.error.issues) {
        console.error(`  ${issue.path.join(".")}: ${issue.message}`);
      }
      process.exit(1);
    }
    _env = result.data;
  }
  return _env;
}
