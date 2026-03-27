import { createReadStream, existsSync } from "node:fs";
import { createInterface } from "node:readline";

import type { QueryParam } from "@acme/db";

import { logInfo, logWarn, toErrorMessage } from "../../../logger.js";
import { quoteIdentifier } from "../../runSql.js";
import type { CsvLoadOptions, SeedConfig, SeedDb } from "../types.js";
import { copyFileWithParents, ensureFileExists, resolveLocalUploadPath } from "./fs.js";
import { buildS3Uri, ensureS3ObjectAvailable } from "./s3.js";

function escapeSqlString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function buildColumnsAndSetClauses(
  columns?: string[],
  nullIfEmptyColumns?: string[],
  extraSetAssignments?: string[]
): { columnsClause: string; setClause: string } {
  if (!columns || columns.length === 0) {
    return {
      columnsClause: "",
      setClause:
        extraSetAssignments && extraSetAssignments.length > 0
          ? `SET ${extraSetAssignments.join(", ")}`
          : ""
    };
  }

  const nullIfEmptySet = new Set((nullIfEmptyColumns ?? []).map((column) => column.toLowerCase()));
  const loadColumns: string[] = [];
  const setAssignments: string[] = [...(extraSetAssignments ?? [])];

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

function shouldFallbackToInsert(error: unknown): boolean {
  const message = toErrorMessage(error).toLowerCase();
  return (
    message.includes("access denied") ||
    message.includes("secure-file-priv") ||
    message.includes("load data") ||
    message.includes("local infile") ||
    message.includes("used command is not allowed")
  );
}

function parseCsvRecords(raw: string, delimiter: string, enclosure: string): string[][] {
  const rows: string[][] = [];
  const parsedDelimiter = delimiter[0] ?? ",";
  const parsedEnclosure = enclosure[0] ?? "\"";

  let field = "";
  let row: string[] = [];
  let inQuotes = false;

  for (let index = 0; index < raw.length; index += 1) {
    const current = raw[index] ?? "";
    const next = raw[index + 1] ?? "";

    if (current === parsedEnclosure) {
      if (inQuotes && next === parsedEnclosure) {
        field += parsedEnclosure;
        index += 1;
        continue;
      }
      inQuotes = !inQuotes;
      continue;
    }

    if (!inQuotes && current === parsedDelimiter) {
      row.push(field);
      field = "";
      continue;
    }

    if (!inQuotes && (current === "\n" || current === "\r")) {
      if (current === "\r" && next === "\n") {
        index += 1;
      }
      row.push(field);
      field = "";

      if (row.some((value) => value.length > 0)) {
        rows.push(row);
      }
      row = [];
      continue;
    }

    field += current;
  }

  if (field.length > 0 || row.length > 0) {
    row.push(field);
    if (row.some((value) => value.length > 0)) {
      rows.push(row);
    }
  }

  return rows;
}

async function runInsertFallback(
  db: SeedDb,
  options: CsvLoadOptions,
  preferredPath: string
): Promise<void> {
  const columns = options.columns;
  if (!columns || columns.length === 0) {
    throw new Error(
      `[database] Cannot fallback to insert mode for ${options.tableName} because no columns were provided.`
    );
  }
  const requiredColumns = columns;

  const sourcePath = existsSync(options.sourceFilePath) ? options.sourceFilePath : preferredPath;
  if (!existsSync(sourcePath)) {
    throw new Error(
      `[database] Fallback CSV path does not exist for ${options.tableName}. Checked: ${options.sourceFilePath}, ${preferredPath}`
    );
  }

  const delimiter = options.fieldsTerminatedBy ?? ",";
  const enclosure = options.enclosedBy ?? "\"";
  const ignoreLines = options.ignoreLines ?? 0;
  const nullIfEmptyColumns = new Set((options.nullIfEmptyColumns ?? []).map((column) => column.toLowerCase()));
  const insertVerb = options.replace ? "REPLACE" : "INSERT";
  const insertColumns = options.insertColumns ?? requiredColumns;
  if (insertColumns.length === 0) {
    throw new Error(
      `[database] Cannot fallback to insert mode for ${options.tableName} because no insert columns were provided.`
    );
  }

  if (!options.insertFallbackBuilder && insertColumns.length !== requiredColumns.length) {
    throw new Error(
      `[database] insertColumns length must match columns length for ${options.tableName} unless insertFallbackBuilder is provided.`
    );
  }

  const columnSql = insertColumns.map((column) => quoteIdentifier(column)).join(", ");
  const columnCount = requiredColumns.length;
  const batchSize = 200;
  let loadedRows = 0;
  let processedLines = 0;
  let chunk: string[][] = [];

  async function flushChunk(): Promise<void> {
    if (chunk.length === 0) {
      return;
    }

    const placeholders: string[] = [];
    const params: QueryParam[] = [];

    for (const csvRow of chunk) {
      if (options.insertFallbackBuilder) {
        const builtRow = options.insertFallbackBuilder(csvRow);
        if (builtRow.expressions.length !== insertColumns.length) {
          throw new Error(
            `[database] insertFallbackBuilder for ${options.tableName} returned ${builtRow.expressions.length} expressions for ${insertColumns.length} insert columns.`
          );
        }

        placeholders.push(`(${builtRow.expressions.join(", ")})`);
        params.push(...builtRow.params);
        continue;
      }

      placeholders.push(`(${new Array(columnCount).fill("?").join(", ")})`);
      for (let index = 0; index < columnCount; index += 1) {
        const column = requiredColumns[index] ?? "";
        const rawValue = csvRow[index] ?? "";
        if (nullIfEmptyColumns.has(column.toLowerCase()) && rawValue.trim() === "") {
          params.push(null);
        } else {
          params.push(rawValue);
        }
      }
    }

    const sql = `${insertVerb} INTO ${quoteIdentifier(options.tableName)} (${columnSql}) VALUES ${placeholders.join(", ")}`;
    await db.query(sql, params);
    loadedRows += chunk.length;
    chunk = [];
  }

  // Seed source files are line-oriented, so streaming line-by-line keeps memory
  // usage low while preserving quoted delimiters within each row.
  const lineReader = createInterface({
    input: createReadStream(sourcePath, { encoding: "utf8" }),
    crlfDelay: Infinity
  });

  for await (const line of lineReader) {
    processedLines += 1;
    if (processedLines <= ignoreLines) {
      continue;
    }

    const parsedRows = parseCsvRecords(line, delimiter, enclosure);
    const parsedRow = parsedRows[0];
    if (!parsedRow) {
      continue;
    }

    chunk.push(parsedRow);
    if (chunk.length >= batchSize) {
      await flushChunk();
    }
  }

  await flushChunk();

  if (loadedRows === 0) {
    logInfo(`Fallback insert: no rows to load for ${options.tableName}.`);
    return;
  }

  logInfo(`Fallback insert: loaded ${loadedRows} rows into ${options.tableName}.`);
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
    options.nullIfEmptyColumns,
    options.setAssignments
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
    options.nullIfEmptyColumns,
    options.setAssignments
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

  if (config.forceInsertMode) {
    if (copyFile) {
      await ensureFileExists(options.sourceFilePath, "CSV source file");
      if (config.target === "local" && config.uploadMode === "local_copy") {
        const uploadPath = resolveLocalUploadPath(config, options.uploadTargetPath);
        await copyFileWithParents(options.sourceFilePath, uploadPath);
        logInfo(`Copied CSV to local upload path: ${uploadPath}`);
      }
    }

    if (!copyFile && strictExistsOnly && config.target === "local" && config.uploadMode === "local_copy") {
      const uploadPath = resolveLocalUploadPath(config, options.uploadTargetPath);
      await ensureFileExists(uploadPath, "CSV upload file");
    }

    logInfo(`Loading CSV into ${options.tableName} using forced batched INSERT mode.`);
    await runInsertFallback(db, options, options.sourceFilePath);
    return;
  }

  if (config.target === "local") {
    const localLoad = await resolveLocalLoadPath(config, options, copyFile, strictExistsOnly);
    const sql = buildLoadDataLocalSql(localLoad.filePath, options, localLoad.useLocalKeyword);

    logInfo(
      `Loading CSV into ${options.tableName} using ${
        localLoad.useLocalKeyword ? "LOAD DATA LOCAL INFILE" : "LOAD DATA INFILE"
      }.`
    );
    try {
      await db.query(sql);
    } catch (error) {
      if (!shouldFallbackToInsert(error)) {
        throw error;
      }

      logWarn(
        `LOAD DATA failed for ${options.tableName}. Falling back to batched INSERT mode. ${toErrorMessage(
          error
        )}`
      );
      await runInsertFallback(db, options, localLoad.filePath);
    }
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
  try {
    await db.query(sql);
  } catch (error) {
    if (!shouldFallbackToInsert(error)) {
      throw error;
    }

    logWarn(
      `LOAD DATA FROM S3 failed for ${options.tableName}. Falling back to batched INSERT mode. ${toErrorMessage(
        error
      )}`
    );
    await runInsertFallback(db, options, options.sourceFilePath);
  }
}
