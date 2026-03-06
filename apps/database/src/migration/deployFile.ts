import { readFile } from "node:fs/promises";

import { DEPLOY_FILE_PATH } from "./paths.js";
import { DEPLOY_TYPES, type DeployEntry, type DeployType } from "./types.js";

const EXPECTED_COLUMN_COUNT = 8;
const VALID_DEPLOY_TYPES = new Set<DeployType>(DEPLOY_TYPES);

function normalizeColumns(columns: string[]): string[] {
  const normalized = [...columns];
  while (normalized.length < EXPECTED_COLUMN_COUNT) {
    normalized.push("");
  }

  return normalized.slice(0, EXPECTED_COLUMN_COUNT);
}

function parseDeployLine(rawLine: string, lineNumber: number): DeployEntry {
  const columns = normalizeColumns(rawLine.split("|").map((value) => value.trim()));

  const [
    deployIdText,
    typeText,
    group,
    name,
    action,
    uninstallFlag,
    installFlagText,
    rollbackAction
  ] = columns;

  const deployId = Number.parseInt(deployIdText, 10);
  if (!Number.isInteger(deployId) || deployId <= 0) {
    throw new Error(
      `[database] Invalid DeployId "${deployIdText}" at line ${lineNumber}. Expected a positive integer.`
    );
  }

  const type = typeText.toLowerCase() as DeployType;
  if (!VALID_DEPLOY_TYPES.has(type)) {
    throw new Error(
      `[database] Invalid Type "${typeText}" at line ${lineNumber}. Expected one of: procedures, tables, views.`
    );
  }

  if (group.length === 0) {
    throw new Error(`[database] Missing Group at line ${lineNumber}.`);
  }

  if (name.length === 0) {
    throw new Error(`[database] Missing Name at line ${lineNumber}.`);
  }

  if (action.length === 0) {
    throw new Error(`[database] Missing Action at line ${lineNumber}.`);
  }

  const installFlag = installFlagText.toUpperCase();

  return {
    deployId,
    type,
    group,
    name,
    action,
    uninstallFlag,
    installFlag,
    rollbackAction,
    shouldInstall: installFlag === "Y",
    lineNumber,
    rawLine
  };
}

export async function readDeployFile(): Promise<DeployEntry[]> {
  const rawContents = await readFile(DEPLOY_FILE_PATH, "utf8");
  const lines = rawContents.split(/\r?\n/);

  const entries: DeployEntry[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    const rawLine = lines[index] ?? "";
    const trimmedLine = rawLine.trim();

    if (trimmedLine.length === 0 || trimmedLine.startsWith("--")) {
      continue;
    }

    const parsedEntry = parseDeployLine(rawLine, index + 1);
    entries.push(parsedEntry);
  }

  entries.sort((left, right) => left.deployId - right.deployId);

  const seenDeployIds = new Set<number>();
  for (const entry of entries) {
    if (seenDeployIds.has(entry.deployId)) {
      throw new Error(`[database] Duplicate DeployId found in deploy file: ${entry.deployId}.`);
    }

    seenDeployIds.add(entry.deployId);
  }

  return entries;
}
