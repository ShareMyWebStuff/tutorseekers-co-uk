import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

import { logInfo, logWarn } from "../../logger.js";
import { loadCsvToTable } from "../loaders/loadCsv.js";
import type { SeedConfig, SeedDb } from "../types.js";
import { tableExists, truncateIfExists } from "../utils/db.js";

const STAGING_TABLE = "seed_geo_postcodes";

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

async function ensureGeoStagingTable(db: SeedDb): Promise<void> {
  await db.query(`DROP TABLE IF EXISTS ${STAGING_TABLE};`);

  await db.execute(`
    CREATE TABLE ${STAGING_TABLE} (
      postcode VARCHAR(24) NOT NULL DEFAULT '',
      city VARCHAR(128) NOT NULL DEFAULT '',
      country_code CHAR(2) NOT NULL DEFAULT ''
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query(`TRUNCATE TABLE ${STAGING_TABLE};`);
}

async function syncToImportPostcodes(db: SeedDb): Promise<void> {
  const hasImportPostcodes = await tableExists(db, "import_postcodes");
  if (!hasImportPostcodes) {
    logWarn("seedGeoData: import_postcodes table not found; CSV loaded into staging table only.");
    return;
  }

  await db.query("TRUNCATE TABLE import_postcodes;");
  await db.query(`
    INSERT INTO import_postcodes (postcode, place_name, search_name, country_code, status)
    SELECT postcode, city, city, country_code, 'N'
    FROM ${STAGING_TABLE}
  `);
}

export async function seedGeoData(db: SeedDb, config: SeedConfig): Promise<void> {
  logInfo("seedGeoData: start");

  await ensureGeoStagingTable(db);

  const sourceFilePath = path.join(config.geoDataDir, "geo-postcodes.csv");
  const copyFile = config.target === "local" && config.uploadMode === "local_copy";
  await normalizeCsvFile(sourceFilePath);

  await loadCsvToTable(db, config, {
    sourceFilePath,
    uploadTargetPath: "geo/geo-postcodes.csv",
    tableName: STAGING_TABLE,
    replace: true,
    fieldsTerminatedBy: ",",
    enclosedBy: "\"",
    linesTerminatedBy: "\n",
    charset: "utf8mb4",
    copyFile,
    strictExistsOnly: !copyFile,
    ignoreLines: 1,
    columns: ["postcode", "city", "country_code"]
  });

  await db.query(`
    DELETE FROM ${STAGING_TABLE}
    WHERE postcode = '' OR city = '' OR country_code = ''
  `);

  await syncToImportPostcodes(db);
  await truncateIfExists(db, STAGING_TABLE);

  logInfo("seedGeoData: complete");
}
