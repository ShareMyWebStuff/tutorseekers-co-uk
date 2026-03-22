import { createPool, type Pool, type ResultSetHeader, type RowDataPacket } from "mysql2/promise";

type DbConfig = {
  host: string;
  user: string;
  password: string;
  database: string;
  port: number;
};

type QueryParam = string | number | boolean | Date | null;
export type DbRow = RowDataPacket & Record<string, unknown>;

declare global {
  var __acmeDbPool: Pool | undefined;
}

const globalForDb = globalThis as typeof globalThis & {
  __acmeDbPool?: Pool;
};

let pool: Pool | null = globalForDb.__acmeDbPool ?? null;

const SKIP_ENV_VALIDATION =
  process.env.SKIP_ENV_VALIDATION === "1" ||
  process.env.SKIP_ENV_VALIDATION?.toLowerCase() === "true";

const BUILD_FALLBACKS: Record<string, string> = {
  DB_HOST: "127.0.0.1",
  DB_USER: "build",
  DB_PASSWORD: "build",
  DB_DATABASE: "build",
  DB_NAME: "build",
  DB_PORT: "3306"
};

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    if (SKIP_ENV_VALIDATION) {
      return BUILD_FALLBACKS[name] ?? `__MISSING_${name}__`;
    }
    throw new Error(`[db] Missing required environment variable: ${name}`);
  }
  return value;
}

function parseDbPort(rawValue: string): number {
  const port = Number.parseInt(rawValue, 10);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    if (SKIP_ENV_VALIDATION) {
      return 3306;
    }
    throw new Error(`[db] Invalid DB_PORT: "${rawValue}". Expected an integer between 1 and 65535.`);
  }
  return port;
}

function resolveDatabaseName(): string {
  const database = process.env.DB_DATABASE?.trim() || process.env.DB_NAME?.trim();
  if (!database || database.length === 0) {
    if (SKIP_ENV_VALIDATION) {
      return BUILD_FALLBACKS.DB_DATABASE;
    }
    throw new Error("[db] Missing required environment variable: DB_DATABASE (or DB_NAME)");
  }
  return database;
}

function readConfigFromEnv(): DbConfig {
  return {
    host: requireEnv("DB_HOST"),
    user: requireEnv("DB_USER"),
    password: requireEnv("DB_PASSWORD"),
    database: resolveDatabaseName(),
    port: parseDbPort(requireEnv("DB_PORT"))
  };
}

function assertServerRuntime(): void {
  if (typeof window !== "undefined") {
    throw new Error("[db] Database connector must only be used on the server.");
  }
}

function setSharedPool(nextPool: Pool | null): void {
  pool = nextPool;
  if (nextPool) {
    globalForDb.__acmeDbPool = nextPool;
    return;
  }

  delete globalForDb.__acmeDbPool;
}

export function getPool(): Pool {
  assertServerRuntime();

  if (pool) {
    return pool;
  }

  const config = readConfigFromEnv();

  const nextPool = createPool({
    host: config.host,
    user: config.user,
    password: config.password,
    database: config.database,
    port: config.port,
    waitForConnections: true,
    connectionLimit: 10,
    queueLimit: 0,
    decimalNumbers: true,
    namedPlaceholders: false,
    timezone: "Z"
  });

  // Next.js dev can re-evaluate server modules during HMR. Keep one pool per process.
  setSharedPool(nextPool);
  return nextPool;
}

export async function query<T extends DbRow = DbRow>(
  sql: string,
  params: QueryParam[] = []
): Promise<T[]> {
  const [rows] = await getPool().query<T[]>(sql, params);
  return rows;
}

export async function execute(
  sql: string,
  params: QueryParam[] = []
): Promise<ResultSetHeader> {
  const [result] = await getPool().execute<ResultSetHeader>(sql, params);
  return result;
}

export async function closePool(): Promise<void> {
  if (!pool) {
    return;
  }

  await pool.end();
  setSharedPool(null);
}

export type { QueryParam };
