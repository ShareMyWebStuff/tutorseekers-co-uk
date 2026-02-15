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

let pool: Pool | null = null;

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value || value.trim().length === 0) {
    throw new Error(`[db] Missing required environment variable: ${name}`);
  }
  return value;
}

function parseDbPort(rawValue: string): number {
  const port = Number.parseInt(rawValue, 10);
  if (!Number.isInteger(port) || port <= 0 || port > 65535) {
    throw new Error(`[db] Invalid DB_PORT: "${rawValue}". Expected an integer between 1 and 65535.`);
  }
  return port;
}

function readConfigFromEnv(): DbConfig {
  return {
    host: requireEnv("DB_HOST"),
    user: requireEnv("DB_USER"),
    password: requireEnv("DB_PASSWORD"),
    database: requireEnv("DB_DATABASE"),
    port: parseDbPort(requireEnv("DB_PORT"))
  };
}

function assertServerRuntime(): void {
  if (typeof window !== "undefined") {
    throw new Error("[db] Database connector must only be used on the server.");
  }
}

export function getPool(): Pool {
  assertServerRuntime();

  if (pool) {
    return pool;
  }

  const config = readConfigFromEnv();

  pool = createPool({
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

  return pool;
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
  pool = null;
}

export type { QueryParam };