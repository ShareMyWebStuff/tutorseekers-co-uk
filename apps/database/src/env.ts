import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import path from "node:path";

import { logWarn } from "./logger.js";
import { REPO_ROOT } from "./paths.js";

const ROOT_ENV_PATH = path.join(REPO_ROOT, ".env");

function parseEnvLine(rawLine: string): [string, string] | null {
  const trimmed = rawLine.trim();
  if (trimmed.length === 0 || trimmed.startsWith("#")) {
    return null;
  }

  const line = trimmed.startsWith("export ") ? trimmed.slice("export ".length).trim() : trimmed;
  const separatorIndex = line.indexOf("=");
  if (separatorIndex <= 0) {
    return null;
  }

  const key = line.slice(0, separatorIndex).trim();
  let value = line.slice(separatorIndex + 1).trim();

  if (key.length === 0) {
    return null;
  }

  const isDoubleQuoted = value.startsWith("\"") && value.endsWith("\"");
  const isSingleQuoted = value.startsWith("'") && value.endsWith("'");
  if (isDoubleQuoted || isSingleQuoted) {
    value = value.slice(1, -1);
    value = value.replace(/\\n/g, "\n");
  } else {
    const inlineCommentIndex = value.search(/\s+#/);
    if (inlineCommentIndex >= 0) {
      value = value.slice(0, inlineCommentIndex).trim();
    }
  }

  return [key, value];
}

export async function loadRootEnvFile(): Promise<void> {
  if (!existsSync(ROOT_ENV_PATH)) {
    logWarn(`Root .env file not found at "${ROOT_ENV_PATH}". Using existing process.env values.`);
    return;
  }

  const fileContents = await readFile(ROOT_ENV_PATH, "utf8");
  const lines = fileContents.split(/\r?\n/);

  for (const line of lines) {
    const parsed = parseEnvLine(line);
    if (!parsed) {
      continue;
    }

    const [key, value] = parsed;
    if (process.env[key] === undefined) {
      process.env[key] = value;
    }
  }
}
