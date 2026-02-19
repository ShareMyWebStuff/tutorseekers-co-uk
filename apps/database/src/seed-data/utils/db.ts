import type { DbRow } from "@acme/db";

import type { SeedDb } from "../types.js";

type TableExistsRow = DbRow & { count: number };

export async function tableExists(db: SeedDb, tableName: string): Promise<boolean> {
  const rows = await db.query<TableExistsRow>(
    `
      SELECT COUNT(*) AS count
      FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = ?
    `,
    [tableName]
  );

  return (rows[0]?.count ?? 0) > 0;
}

export async function truncateIfExists(db: SeedDb, tableName: string): Promise<boolean> {
  const exists = await tableExists(db, tableName);
  if (!exists) {
    return false;
  }

  await db.query(`TRUNCATE TABLE \`${tableName.replace(/`/g, "``")}\``);
  return true;
}

