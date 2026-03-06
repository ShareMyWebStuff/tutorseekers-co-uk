import { access, copyFile, mkdir } from "node:fs/promises";
import path from "node:path";

import type { SeedConfig } from "../types.js";

export async function pathExists(filePath: string): Promise<boolean> {
  try {
    await access(filePath);
    return true;
  } catch {
    return false;
  }
}

export async function ensureFileExists(filePath: string, label: string): Promise<void> {
  const exists = await pathExists(filePath);
  if (!exists) {
    throw new Error(`[database] ${label} not found: ${filePath}`);
  }
}

export async function copyFileWithParents(sourcePath: string, destinationPath: string): Promise<void> {
  if (sourcePath === destinationPath) {
    return;
  }

  await mkdir(path.dirname(destinationPath), { recursive: true });
  await copyFile(sourcePath, destinationPath);
}

export function resolveLocalUploadPath(config: SeedConfig, uploadTargetPath: string): string {
  if (!config.localUploadDir) {
    throw new Error(
      "[database] SEED_LOCAL_UPLOAD_DIR is required when using local upload directory mode."
    );
  }

  const normalizedTarget = uploadTargetPath.replace(/^[/\\]+/, "");
  return path.join(config.localUploadDir, normalizedTarget);
}
