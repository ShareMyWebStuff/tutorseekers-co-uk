import { closePool } from "@acme/db";

import { ensureDatabaseExists } from "./ensureDatabase.js";
import { loadRootEnvFile } from "./env.js";
import { logError, logInfo, toErrorMessage } from "./logger.js";
import { runDeleteCommand, runMigrateCommand, runResetCommand } from "./migration/index.js";
import { runSeedCommand } from "./migration/seed-data/index.js";
import { runRepairKnowledgeCentreImagesCommand } from "./repair/index.js";

type SupportedCommand =
  | "migrate"
  | "delete"
  | "reset"
  | "seed"
  | "seed:static"
  | "seed:subjects"
  | "seed:languages"
  | "seed:dummy"
  | "seed:knowledge-centre"
  | "seed:admin"
  | "seed:geo"
  | "seed:all"
  | "seed:test-users"
  | "repair:knowledge-centre-images";

function printUsage(): void {
  logInfo(
    "Usage: node dist/index.js <migrate|delete|reset|seed|seed:static|seed:subjects|seed:languages|seed:dummy|seed:knowledge-centre|seed:admin|seed:geo|seed:all|seed:test-users|repair:knowledge-centre-images> [--force] [--apply]"
  );
}

function toSupportedCommand(value: string | undefined): SupportedCommand | null {
  if (
    value === "migrate" ||
    value === "delete" ||
    value === "reset" ||
    value === "seed" ||
    value === "seed:static" ||
    value === "seed:subjects" ||
    value === "seed:languages" ||
    value === "seed:dummy" ||
    value === "seed:knowledge-centre" ||
    value === "seed:admin" ||
    value === "seed:geo" ||
    value === "seed:all" ||
    value === "seed:test-users" ||
    value === "repair:knowledge-centre-images"
  ) {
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

  // In cloud environments the schema may not exist yet.
  // Create it once up front so migration/seed commands are repeatable.
  await ensureDatabaseExists();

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
    case "seed":
      await runSeedCommand("default");
      return 0;
    case "seed:static":
      await runSeedCommand("static");
      return 0;
    case "seed:subjects":
      await runSeedCommand("subjects");
      return 0;
    case "seed:languages":
      await runSeedCommand("languages");
      return 0;
    case "seed:dummy":
      await runSeedCommand("dummy");
      return 0;
    case "seed:knowledge-centre":
      await runSeedCommand("knowledge-centre");
      return 0;
    case "seed:admin":
      await runSeedCommand("admin");
      return 0;
    case "seed:geo":
      await runSeedCommand("geo");
      return 0;
    case "seed:all":
      await runSeedCommand("all");
      return 0;
    case "seed:test-users":
      await runSeedCommand("test-users");
      return 0;
    case "repair:knowledge-centre-images":
      await runRepairKnowledgeCentreImagesCommand({ apply: flags.has("--apply") });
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
