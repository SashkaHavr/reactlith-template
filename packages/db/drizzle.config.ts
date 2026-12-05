import { existsSync } from "node:fs";
import { loadEnvFile } from "node:process";

import { defineConfig } from "drizzle-kit";
import { Effect, Redacted } from "effect";

import { DBConfig } from "@reactlith-template/config/db";

const devLocalEnvFile = new URL(".env.development.local", import.meta.url);
if (existsSync(devLocalEnvFile)) {
  loadEnvFile(devLocalEnvFile);
}

const devEnvFile = new URL(".env.development", import.meta.url);
if (existsSync(devEnvFile)) {
  loadEnvFile(devEnvFile);
}

const config = await Effect.runPromise(DBConfig.make);

export default defineConfig({
  out: "./drizzle",
  schema: "./src/schema/index.ts",
  dialect: "postgresql",
  dbCredentials: { url: Redacted.value(config.databaseUrl) },
});
