import { logInfo } from "../../logger.js";
import { quoteIdentifier } from "../../migration/runSql.js";
import type { CsvLoadOptions, SeedConfig, SeedDb } from "../types.js";
import { copyFileWithParents, ensureFileExists, resolveLocalUploadPath } from "./fs.js";
import { buildS3Uri, ensureS3ObjectAvailable } from "./s3.js";

function escapeSqlString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function buildColumnsAndSetClauses(
  columns?: string[],
  nullIfEmptyColumns?: string[]
): { columnsClause: string; setClause: string } {
  if (!columns || columns.length === 0) {
    return { columnsClause: "", setClause: "" };
  }

  const nullIfEmptySet = new Set((nullIfEmptyColumns ?? []).map((column) => column.toLowerCase()));
  const loadColumns: string[] = [];
  const setAssignments: string[] = [];

  for (let index = 0; index < columns.length; index += 1) {
    const column = columns[index] ?? "";
    const shouldNullIfEmpty = nullIfEmptySet.has(column.toLowerCase());

    if (!shouldNullIfEmpty) {
      loadColumns.push(quoteIdentifier(column));
      continue;
    }

    const variableName = `@__csv_${index}`;
    loadColumns.push(variableName);
    setAssignments.push(`${quoteIdentifier(column)} = NULLIF(TRIM(${variableName}), '')`);
  }

  return {
    columnsClause: `(${loadColumns.join(", ")})`,
    setClause: setAssignments.length > 0 ? `SET ${setAssignments.join(", ")}` : ""
  };
}

function buildIgnoreLinesClause(ignoreLines?: number): string {
  if (!ignoreLines || ignoreLines <= 0) {
    return "";
  }

  return `IGNORE ${ignoreLines} LINES`;
}

function buildLoadDataLocalSql(
  filePath: string,
  options: CsvLoadOptions,
  useLocalKeyword: boolean
): string {
  const replaceKeyword = options.replace ? "REPLACE " : "";
  const fieldsTerminatedBy = options.fieldsTerminatedBy ?? ",";
  const enclosedBy = options.enclosedBy ?? "\"";
  const linesTerminatedBy = options.linesTerminatedBy ?? "\n";
  const charset = options.charset ?? "utf8mb4";
  const loadKeyword = useLocalKeyword ? "LOAD DATA LOCAL INFILE" : "LOAD DATA INFILE";
  const { columnsClause, setClause } = buildColumnsAndSetClauses(
    options.columns,
    options.nullIfEmptyColumns
  );
  const ignoreLinesClause = buildIgnoreLinesClause(options.ignoreLines);

  return `
    ${loadKeyword} '${escapeSqlString(filePath)}'
    ${replaceKeyword}INTO TABLE ${quoteIdentifier(options.tableName)}
    CHARACTER SET ${charset}
    FIELDS TERMINATED BY '${escapeSqlString(fieldsTerminatedBy)}'
    ENCLOSED BY '${escapeSqlString(enclosedBy)}'
    LINES TERMINATED BY '${escapeSqlString(linesTerminatedBy)}'
    ${ignoreLinesClause}
    ${columnsClause}
    ${setClause}
  `;
}

function buildLoadDataS3Sql(s3Uri: string, options: CsvLoadOptions): string {
  const replaceKeyword = options.replace ? "REPLACE " : "";
  const fieldsTerminatedBy = options.fieldsTerminatedBy ?? ",";
  const enclosedBy = options.enclosedBy ?? "\"";
  const linesTerminatedBy = options.linesTerminatedBy ?? "\n";
  const charset = options.charset ?? "utf8";
  const { columnsClause, setClause } = buildColumnsAndSetClauses(
    options.columns,
    options.nullIfEmptyColumns
  );
  const ignoreLinesClause = buildIgnoreLinesClause(options.ignoreLines);

  return `
    LOAD DATA FROM S3 '${escapeSqlString(s3Uri)}'
    ${replaceKeyword}INTO TABLE ${quoteIdentifier(options.tableName)}
    CHARACTER SET '${escapeSqlString(charset)}'
    FIELDS TERMINATED BY '${escapeSqlString(fieldsTerminatedBy)}'
    ENCLOSED BY '${escapeSqlString(enclosedBy)}'
    LINES TERMINATED BY '${escapeSqlString(linesTerminatedBy)}'
    ${ignoreLinesClause}
    ${columnsClause}
    ${setClause}
  `;
}

async function resolveLocalLoadPath(
  config: SeedConfig,
  options: CsvLoadOptions,
  copyFile: boolean,
  strictExistsOnly: boolean
): Promise<{ filePath: string; useLocalKeyword: boolean }> {
  if (config.uploadMode === "local_infile") {
    if (!config.useLocalInfile) {
      throw new Error(
        "[database] SEED_UPLOAD_MODE=local_infile requires SEED_USE_LOCAL_INFILE=true."
      );
    }

    if (copyFile || strictExistsOnly) {
      await ensureFileExists(options.sourceFilePath, "CSV source file");
    }

    return {
      filePath: options.sourceFilePath,
      useLocalKeyword: true
    };
  }

  if (config.uploadMode !== "local_copy") {
    throw new Error(
      `[database] Unsupported local upload mode "${config.uploadMode}". Use local_copy or local_infile.`
    );
  }

  const uploadPath = resolveLocalUploadPath(config, options.uploadTargetPath);

  if (copyFile) {
    await ensureFileExists(options.sourceFilePath, "CSV source file");
    await copyFileWithParents(options.sourceFilePath, uploadPath);
    logInfo(`Copied CSV to local upload path: ${uploadPath}`);
  } else if (strictExistsOnly) {
    await ensureFileExists(uploadPath, "CSV upload file");
  }

  return {
    filePath: uploadPath,
    useLocalKeyword: false
  };
}

export async function loadCsvToTable(
  db: SeedDb,
  config: SeedConfig,
  options: CsvLoadOptions
): Promise<void> {
  const copyFile = options.copyFile ?? false;
  const strictExistsOnly = options.strictExistsOnly ?? false;

  if (config.target === "local") {
    const localLoad = await resolveLocalLoadPath(config, options, copyFile, strictExistsOnly);
    const sql = buildLoadDataLocalSql(localLoad.filePath, options, localLoad.useLocalKeyword);

    logInfo(
      `Loading CSV into ${options.tableName} using ${
        localLoad.useLocalKeyword ? "LOAD DATA LOCAL INFILE" : "LOAD DATA INFILE"
      }.`
    );
    await db.query(sql);
    return;
  }

  if (config.uploadMode !== "s3") {
    throw new Error(
      `[database] SEED_TARGET=aws requires SEED_UPLOAD_MODE=s3. Current value: ${config.uploadMode}`
    );
  }

  if (copyFile) {
    await ensureFileExists(options.sourceFilePath, "CSV source file");
  }

  const objectKey = await ensureS3ObjectAvailable(config, {
    sourceFilePath: options.sourceFilePath,
    uploadTargetPath: options.uploadTargetPath,
    copyFile,
    strictExistsOnly
  });

  const s3Uri = buildS3Uri(config, objectKey);
  const sql = buildLoadDataS3Sql(s3Uri, options);

  logInfo(`Loading CSV into ${options.tableName} using LOAD DATA FROM S3.`);
  await db.query(sql);
}
