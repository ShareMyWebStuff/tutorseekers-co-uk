import { logError, logInfo, logSuccess, toErrorMessage } from "../../logger.js";
import { ensureDeployTable, getLastDeployRecord, removeDeployRecord } from "../deployTable.js";
import { resolveStoredMigrationPath } from "../paths.js";
import { runSqlFile } from "../runSql.js";

export async function runDeleteCommand(): Promise<void> {
  await ensureDeployTable();

  const lastDeployRecord = await getLastDeployRecord();
  if (!lastDeployRecord) {
    logInfo("No tracked migration found in _database_deploy. Nothing to delete.");
    return;
  }

  const uninstallPath = resolveStoredMigrationPath(lastDeployRecord.uninstallPath);

  logInfo(
    `[${lastDeployRecord.deployId}] Rolling back last migration (status=${lastDeployRecord.status}) using ${lastDeployRecord.uninstallPath}`
  );

  try {
    const statementCount = await runSqlFile(uninstallPath);
    await removeDeployRecord(lastDeployRecord.deployId);
    logSuccess(
      `[${lastDeployRecord.deployId}] Delete completed (${statementCount} SQL statements). Record removed from _database_deploy.`
    );
  } catch (error) {
    const message = toErrorMessage(error);
    logError(`[${lastDeployRecord.deployId}] Delete failed. ${message}`);
    throw new Error("Delete command failed. _database_deploy row was not removed.");
  }
}

