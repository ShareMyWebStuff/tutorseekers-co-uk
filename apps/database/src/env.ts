import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";

import { logWarn } from "./logger.js";
import { APP_ENV_SEED_PATH, ROOT_ENV_PATH, ROOT_ENV_SEED_PATH } from "./paths.js";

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
  await loadEnvFile(ROOT_ENV_PATH, { warnIfMissing: true });
}

type LoadEnvFileOptions = {
  warnIfMissing?: boolean;
};

export async function loadEnvFile(
  envFilePath: string,
  options: LoadEnvFileOptions = {}
): Promise<void> {
  if (!existsSync(envFilePath)) {
    if (options.warnIfMissing) {
      logWarn(`Env file not found at "${envFilePath}". Using existing process.env values.`);
    }
    return;
  }

  const fileContents = await readFile(envFilePath, "utf8");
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

export async function loadSeedEnvFiles(): Promise<void> {
  await loadEnvFile(ROOT_ENV_SEED_PATH);
  await loadEnvFile(APP_ENV_SEED_PATH);
}
