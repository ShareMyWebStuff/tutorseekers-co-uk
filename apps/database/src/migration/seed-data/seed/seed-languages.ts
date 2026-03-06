import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { logInfo, logWarn } from "../../../logger.js";
import { MIGRATION_ROOT } from "../../paths.js";
import { runSqlFile } from "../../runSql.js";
import { loadCsvToTable } from "../loaders/loadCsv.js";
import type { SeedConfig, SeedDb } from "../types.js";
import { tableExists } from "../utils/db.js";

async function normalizeCsvFile(sourceFilePath: string): Promise<void> {
  const raw = await readFile(sourceFilePath, "utf8");
  const lines = raw.split(/\r?\n/);

  while (lines.length > 0 && lines[lines.length - 1]?.trim() === "") {
    lines.pop();
  }

  const normalized = `${lines.join("\n")}\n`;
  if (normalized !== raw) {
    await writeFile(sourceFilePath, normalized, "utf8");
  }
}

export async function seedLanguages(db: SeedDb, config: SeedConfig): Promise<void> {
  logInfo("seedLanguages: start");

  const hasLanguage = await tableExists(db, "lan_language");

  if (!hasLanguage) {
    logWarn("seedLanguage: skipped (lan_language not found).");
    return;
  }

  await db.query("TRUNCATE TABLE lan_language;");
  await db.query("TRUNCATE TABLE lan_proficiency;");

  //
  // Load the languages
  //
  let sourceFilePath = path.join(config.dataRoot, "languages", "lan_language.csv");
  const copyFile = config.target === "local" && config.uploadMode === "local_copy";
  await normalizeCsvFile(sourceFilePath);

  await loadCsvToTable(db, config, {
    sourceFilePath,
    uploadTargetPath: "languages/lan_language.csv",
    tableName: "lan_language",
    replace: false,
    fieldsTerminatedBy: ",",
    enclosedBy: "\"",
    linesTerminatedBy: "\n",
    charset: "utf8mb4",
    copyFile,
    strictExistsOnly: !copyFile,
    ignoreLines: 0,
    columns: ["languageId", "language"]
  });

  //
  // Load the languages proficiency
  //
  sourceFilePath = path.join(config.dataRoot, "languages", "lan_proficiency.csv");
  await normalizeCsvFile(sourceFilePath);

  await loadCsvToTable(db, config, {
    sourceFilePath,
    uploadTargetPath: "languages/lan_proficiency.csv",
    tableName: "lan_proficiency",
    replace: false,
    fieldsTerminatedBy: ",",
    enclosedBy: "\"",
    linesTerminatedBy: "\n",
    charset: "utf8mb4",
    copyFile,
    strictExistsOnly: !copyFile,
    ignoreLines: 0,
    columns: ["proficiencyId", "proficiency"],
  });

  logInfo("seedLanguages: complete");
}
