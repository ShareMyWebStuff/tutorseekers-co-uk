"use server";

import { query, type DbRow } from "@acme/db";

type SerializableValue =
  | string
  | number
  | boolean
  | null
  | SerializableValue[]
  | { [key: string]: SerializableValue };

function serializeValue(value: unknown): SerializableValue {
  if (value === null || value === undefined) {
    return null;
  }

  if (typeof value === "bigint") {
    return value.toString();
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Buffer.isBuffer(value)) {
    return value.toString("base64");
  }

  if (Array.isArray(value)) {
    return value.map(serializeValue);
  }

  if (typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>).map(([key, item]) => [
      key,
      serializeValue(item)
    ]);

    return Object.fromEntries(entries);
  }

  if (typeof value === "string" || typeof value === "number" || typeof value === "boolean") {
    return value;
  }

  return String(value);
}

export type DatabaseDeployRow = Record<string, SerializableValue>;

export async function getDatabaseDeployRows(): Promise<DatabaseDeployRow[]> {
  const rows = await query<DbRow>("SELECT * FROM _database_deploy;");
  return rows.map((row) => serializeValue(row) as DatabaseDeployRow);
}