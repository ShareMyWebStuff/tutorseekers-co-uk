import { execute, query, type DbRow } from "@acme/db";

import type { DeployRecord, SaveDeployRecordInput } from "./types.js";

const DEPLOY_TABLE_NAME = "_database_deploy";

type DeployRecordRow = DbRow & DeployRecord;
type DeployColumnRow = DbRow & { columnName: string };

async function getDeployTableColumns(): Promise<Set<string>> {
  const rows = await query<DeployColumnRow>(
    `
      SELECT COLUMN_NAME AS columnName
      FROM information_schema.COLUMNS
      WHERE TABLE_SCHEMA = DATABASE()
        AND TABLE_NAME = ?
    `,
    [DEPLOY_TABLE_NAME]
  );

  return new Set(rows.map((row) => row.columnName.toLowerCase()));
}

async function addMissingColumn(
  existingColumns: Set<string>,
  columnName: string,
  definitionSql: string
): Promise<void> {
  if (existingColumns.has(columnName.toLowerCase())) {
    return;
  }

  await execute(
    `ALTER TABLE \`${DEPLOY_TABLE_NAME}\` ADD COLUMN \`${columnName}\` ${definitionSql}`
  );
  existingColumns.add(columnName.toLowerCase());
}

export async function ensureDeployTable(): Promise<void> {
  await execute(`
    CREATE TABLE IF NOT EXISTS \`${DEPLOY_TABLE_NAME}\` (
      \`appliedOrder\` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
      \`deployId\` BIGINT NOT NULL,
      \`type\` VARCHAR(32) NOT NULL,
      \`group\` VARCHAR(64) NOT NULL,
      \`name\` VARCHAR(255) NOT NULL,
      \`action\` VARCHAR(255) NOT NULL,
      \`status\` CHAR(1) NOT NULL,
      \`startedAt\` DATETIME(3) NOT NULL,
      \`finishedAt\` DATETIME(3) NULL,
      \`errorMessage\` TEXT NULL,
      \`installPath\` VARCHAR(1024) NOT NULL,
      \`uninstallPath\` VARCHAR(1024) NOT NULL,
      PRIMARY KEY (\`deployId\`),
      UNIQUE KEY \`uq_database_deploy_appliedOrder\` (\`appliedOrder\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  const existingColumns = await getDeployTableColumns();

  if (!existingColumns.has("deployid")) {
    throw new Error(
      `[database] Existing ${DEPLOY_TABLE_NAME} table is missing required deployId column.`
    );
  }

  await addMissingColumn(existingColumns, "type", "VARCHAR(32) NOT NULL DEFAULT ''");
  await addMissingColumn(existingColumns, "group", "VARCHAR(64) NOT NULL DEFAULT ''");
  await addMissingColumn(existingColumns, "name", "VARCHAR(255) NOT NULL DEFAULT ''");
  await addMissingColumn(existingColumns, "action", "VARCHAR(255) NOT NULL DEFAULT ''");
  await addMissingColumn(existingColumns, "status", "CHAR(1) NOT NULL DEFAULT 'F'");
  await addMissingColumn(
    existingColumns,
    "startedAt",
    "DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)"
  );
  await addMissingColumn(existingColumns, "finishedAt", "DATETIME(3) NULL");
  await addMissingColumn(existingColumns, "errorMessage", "TEXT NULL");
  await addMissingColumn(existingColumns, "installPath", "VARCHAR(1024) NOT NULL DEFAULT ''");
  await addMissingColumn(existingColumns, "uninstallPath", "VARCHAR(1024) NOT NULL DEFAULT ''");
}

export async function getDeployRecord(deployId: number): Promise<DeployRecord | null> {
  const rows = await query<DeployRecordRow>(
    `
      SELECT
        NULL AS appliedOrder,
        deployId,
        type,
        \`group\`,
        name,
        action,
        status,
        startedAt,
        finishedAt,
        errorMessage,
        installPath,
        uninstallPath
      FROM \`${DEPLOY_TABLE_NAME}\`
      WHERE deployId = ?
      LIMIT 1
    `,
    [deployId]
  );

  return rows[0] ?? null;
}

export async function saveDeployRecord(record: SaveDeployRecordInput): Promise<void> {
  const existing = await getDeployRecord(record.deployId);

  if (existing) {
    await execute(
      `
        UPDATE \`${DEPLOY_TABLE_NAME}\`
        SET
          type = ?,
          \`group\` = ?,
          name = ?,
          action = ?,
          status = ?,
          startedAt = ?,
          finishedAt = ?,
          errorMessage = ?,
          installPath = ?,
          uninstallPath = ?
        WHERE deployId = ?
      `,
      [
        record.type,
        record.group,
        record.name,
        record.action,
        record.status,
        record.startedAt,
        record.finishedAt,
        record.errorMessage,
        record.installPath,
        record.uninstallPath,
        record.deployId
      ]
    );

    return;
  }

  await execute(
    `
      INSERT INTO \`${DEPLOY_TABLE_NAME}\`
      (
        deployId,
        type,
        \`group\`,
        name,
        action,
        status,
        startedAt,
        finishedAt,
        errorMessage,
        installPath,
        uninstallPath
      )
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `,
    [
      record.deployId,
      record.type,
      record.group,
      record.name,
      record.action,
      record.status,
      record.startedAt,
      record.finishedAt,
      record.errorMessage,
      record.installPath,
      record.uninstallPath
    ]
  );
}

export async function getLastDeployRecord(): Promise<DeployRecord | null> {
  const rows = await query<DeployRecordRow>(
    `
      SELECT
        NULL AS appliedOrder,
        deployId,
        type,
        \`group\`,
        name,
        action,
        status,
        startedAt,
        finishedAt,
        errorMessage,
        installPath,
        uninstallPath
      FROM \`${DEPLOY_TABLE_NAME}\`
      ORDER BY COALESCE(finishedAt, startedAt) DESC, deployId DESC
      LIMIT 1
    `
  );

  return rows[0] ?? null;
}

export async function removeDeployRecord(deployId: number): Promise<void> {
  await execute(`DELETE FROM \`${DEPLOY_TABLE_NAME}\` WHERE deployId = ?`, [deployId]);
}

export async function getCurrentDatabaseName(): Promise<string> {
  const rows = await query<DbRow & { databaseName: string | null }>(
    "SELECT DATABASE() AS databaseName"
  );

  const databaseName = rows[0]?.databaseName ?? null;
  if (!databaseName) {
    throw new Error("[database] No active database selected. Check DB_DATABASE in .env.");
  }

  return databaseName;
}
