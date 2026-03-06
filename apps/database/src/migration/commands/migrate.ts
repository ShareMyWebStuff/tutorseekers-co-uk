import { logError, logInfo, logSuccess, truncateErrorMessage, toErrorMessage } from "../../logger.js";
import { readDeployFile } from "../deployFile.js";
import { resolveMigrationSqlPaths } from "../paths.js";
import { ensureDeployTable, getDeployRecord, saveDeployRecord } from "../deployTable.js";
import { runSqlFile } from "../runSql.js";

export async function runMigrateCommand(): Promise<void> {
  await ensureDeployTable();

  const deployEntries = await readDeployFile();
  if (deployEntries.length === 0) {
    logInfo("No deploy rows found in src/migration/database-deploy.txt.");
    return;
  }

  for (const entry of deployEntries) {
    if (!entry.shouldInstall) {
      logInfo(`[${entry.deployId}] Skipping row because Install flag is not "Y".`);
      continue;
    }

    const sqlPaths = resolveMigrationSqlPaths(entry);
    const existingRecord = await getDeployRecord(entry.deployId);

    if (existingRecord?.status === "S") {
      logInfo(`[${entry.deployId}] Already applied successfully. Skipping.`);
      continue;
    }

    const startedAt = new Date();
    const mode = existingRecord?.status === "F" ? "retry" : "apply";

    logInfo(
      `[${entry.deployId}] ${mode} install ${sqlPaths.installRelativePath} (uninstall: ${sqlPaths.uninstallRelativePath})`
    );

    try {
      const statementCount = await runSqlFile(sqlPaths.installPath);
      const finishedAt = new Date();

      await saveDeployRecord({
        deployId: entry.deployId,
        type: entry.type,
        group: entry.group,
        name: entry.name,
        action: entry.action,
        status: "S",
        startedAt,
        finishedAt,
        errorMessage: null,
        installPath: sqlPaths.installRelativePath,
        uninstallPath: sqlPaths.uninstallRelativePath
      });

      logSuccess(`[${entry.deployId}] Success (${statementCount} SQL statements).`);
    } catch (error) {
      const finishedAt = new Date();
      const errorMessage = truncateErrorMessage(toErrorMessage(error));

      await saveDeployRecord({
        deployId: entry.deployId,
        type: entry.type,
        group: entry.group,
        name: entry.name,
        action: entry.action,
        status: "F",
        startedAt,
        finishedAt,
        errorMessage,
        installPath: sqlPaths.installRelativePath,
        uninstallPath: sqlPaths.uninstallRelativePath
      });

      logError(`[${entry.deployId}] Failed. ${errorMessage}`);
      throw new Error(`Migration stopped at deployId ${entry.deployId}.`);
    }
  }

  logSuccess("Migration run completed.");
}
