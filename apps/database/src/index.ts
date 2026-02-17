import { closePool } from "@acme/db";

import { runDeleteCommand } from "./commands/delete.js";
import { runMigrateCommand } from "./commands/migrate.js";
import { runResetCommand } from "./commands/reset.js";
import { loadRootEnvFile } from "./env.js";
import { logError, logInfo, toErrorMessage } from "./logger.js";

type SupportedCommand = "migrate" | "delete" | "reset";

function printUsage(): void {
  logInfo("Usage: node dist/index.js <migrate|delete|reset> [--force]");
}

function toSupportedCommand(value: string | undefined): SupportedCommand | null {
  if (value === "migrate" || value === "delete" || value === "reset") {
    return value;
  }

  return null;
}

async function runCli(argv: string[]): Promise<number> {
  await loadRootEnvFile();

  const [rawCommand, ...flagList] = argv;
  const command = toSupportedCommand(rawCommand);
  const flags = new Set(flagList);

  if (!command) {
    printUsage();
    return 1;
  }

  switch (command) {
    case "migrate":
      await runMigrateCommand();
      return 0;
    case "delete":
      await runDeleteCommand();
      return 0;
    case "reset":
      await runResetCommand({ force: flags.has("--force") });
      return 0;
    default:
      printUsage();
      return 1;
  }
}

let exitCode = 0;

try {
  exitCode = await runCli(process.argv.slice(2));
} catch (error) {
  logError(toErrorMessage(error));
  exitCode = 1;
}

try {
  await closePool();
} catch (error) {
  logError(`Failed to close DB pool: ${toErrorMessage(error)}`);
  exitCode = 1;
}

process.exitCode = exitCode;
