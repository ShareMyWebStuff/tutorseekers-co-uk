import { createConnection } from "mysql2/promise";

import { logInfo } from "./logger.js";

function requireEnv(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`[database] Missing required environment variable: ${name}`);
  }
  return value;
}

function resolveDatabaseName(): string {
  const dbName = process.env.DB_DATABASE?.trim() || process.env.DB_NAME?.trim();
  if (!dbName) {
    throw new Error("[database] Missing DB_DATABASE (or DB_NAME).");
  }
  return dbName;
}

function parsePort(rawPort: string): number {
  const parsed = Number.parseInt(rawPort, 10);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    throw new Error(`[database] Invalid DB_PORT: "${rawPort}".`);
  }
  return parsed;
}

function quoteIdentifier(identifier: string): string {
  return `\`${identifier.replace(/`/g, "``")}\``;
}

export async function ensureDatabaseExists(): Promise<void> {
  const host = requireEnv("DB_HOST");
  const user = requireEnv("DB_USER");
  const password = requireEnv("DB_PASSWORD");
  const port = parsePort(process.env.DB_PORT?.trim() || "3306");
  const dbName = resolveDatabaseName();

  const connection = await createConnection({
    host,
    user,
    password,
    port
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS ${quoteIdentifier(
        dbName
      )} CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci`
    );
  } finally {
    await connection.end();
  }

  process.env.DB_DATABASE = dbName;
  process.env.DB_NAME = dbName;
  logInfo(`Ensured database "${dbName}" exists.`);
}
