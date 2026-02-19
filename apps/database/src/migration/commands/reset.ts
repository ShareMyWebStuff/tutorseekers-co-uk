import { execute, query, type DbRow } from "@acme/db";

import { logInfo, logSuccess, logWarn, toErrorMessage } from "../../logger.js";
import { ensureDeployTable, getCurrentDatabaseName } from "../deployTable.js";
import { quoteIdentifier } from "../runSql.js";
import { runMigrateCommand } from "./migrate.js";

type ResetOptions = {
  force: boolean;
};

type NamedRow = DbRow & { name: string };
type RoutineRow = DbRow & { ROUTINE_NAME: string; ROUTINE_TYPE: "PROCEDURE" | "FUNCTION" };

async function runResetStatement(sql: string): Promise<void> {
  try {
    await execute(sql);
    return;
  } catch (error) {
    const errorMessage = toErrorMessage(error).toLowerCase();
    const unsupportedPreparedStatement =
      errorMessage.includes("prepared statement protocol") ||
      errorMessage.includes("this command is not supported in the prepared statement protocol");

    if (!unsupportedPreparedStatement) {
      throw error;
    }
  }

  await query(sql);
}

async function dropViews(schemaName: string): Promise<void> {
  const views = await query<NamedRow>(
    `
      SELECT TABLE_NAME AS name
      FROM information_schema.VIEWS
      WHERE TABLE_SCHEMA = ?
      ORDER BY TABLE_NAME ASC
    `,
    [schemaName]
  );

  for (const view of views) {
    const sql = `DROP VIEW IF EXISTS ${quoteIdentifier(view.name)}`;
    await runResetStatement(sql);
    logInfo(`Dropped view ${view.name}`);
  }
}

async function dropRoutines(schemaName: string): Promise<void> {
  const routines = await query<RoutineRow>(
    `
      SELECT ROUTINE_NAME, ROUTINE_TYPE
      FROM information_schema.ROUTINES
      WHERE ROUTINE_SCHEMA = ?
        AND ROUTINE_TYPE IN ('PROCEDURE', 'FUNCTION')
      ORDER BY ROUTINE_TYPE ASC, ROUTINE_NAME ASC
    `,
    [schemaName]
  );

  for (const routine of routines) {
    const sql = `DROP ${routine.ROUTINE_TYPE} IF EXISTS ${quoteIdentifier(routine.ROUTINE_NAME)}`;
    await runResetStatement(sql);
    logInfo(`Dropped ${routine.ROUTINE_TYPE.toLowerCase()} ${routine.ROUTINE_NAME}`);
  }
}

async function dropTables(schemaName: string): Promise<void> {
  const tables = await query<NamedRow>(
    `
      SELECT TABLE_NAME AS name
      FROM information_schema.TABLES
      WHERE TABLE_SCHEMA = ?
        AND TABLE_TYPE = 'BASE TABLE'
      ORDER BY TABLE_NAME ASC
    `,
    [schemaName]
  );

  await runResetStatement("SET FOREIGN_KEY_CHECKS = 0");

  try {
    for (const table of tables) {
      const sql = `DROP TABLE IF EXISTS ${quoteIdentifier(table.name)}`;
      await runResetStatement(sql);
      logInfo(`Dropped table ${table.name}`);
    }
  } finally {
    await runResetStatement("SET FOREIGN_KEY_CHECKS = 1");
  }
}

async function wipeSchema(): Promise<void> {
  const schemaName = await getCurrentDatabaseName();
  logWarn(`Reset will wipe schema "${schemaName}".`);

  await dropViews(schemaName);
  await dropRoutines(schemaName);
  await dropTables(schemaName);
}

export async function runResetCommand(options: ResetOptions): Promise<void> {
  if (process.env.NODE_ENV === "production") {
    throw new Error("Refusing to run reset in NODE_ENV=production.");
  }

  if (!options.force) {
    throw new Error("Reset requires --force.");
  }

  await ensureDeployTable();

  logWarn("Destructive operation confirmed. Starting reset.");
  await wipeSchema();
  logInfo("Schema wipe complete. Re-running migrations from deploy file.");

  await runMigrateCommand();
  logSuccess("Reset completed.");
}

