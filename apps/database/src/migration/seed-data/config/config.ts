import path from "node:path";

import { loadSeedEnvFiles } from "../../../env.js";
import { logInfo } from "../../../logger.js";
import { DATA_ROOT } from "../../../paths.js";
import type { SeedConfig, SeedTarget, SeedUploadMode } from "../types.js";

function parseBoolean(rawValue: string | undefined, defaultValue: boolean): boolean {
  if (rawValue === undefined) {
    return defaultValue;
  }

  const value = rawValue.trim().toLowerCase();
  if (value === "true" || value === "1" || value === "yes" || value === "y") {
    return true;
  }
  if (value === "false" || value === "0" || value === "no" || value === "n") {
    return false;
  }

  return defaultValue;
}

function parseSeedTarget(rawValue: string | undefined): SeedTarget {
  const value = (rawValue ?? "local").trim().toLowerCase();
  if (value === "local" || value === "aws") {
    return value;
  }

  throw new Error(`[database] Invalid SEED_TARGET="${rawValue}". Expected "local" or "aws".`);
}

function parseSeedUploadMode(rawValue: string | undefined, target: SeedTarget): SeedUploadMode {
  const defaultMode = target === "aws" ? "s3" : "local_copy";
  const value = (rawValue ?? defaultMode).trim().toLowerCase();
  if (value === "local_copy" || value === "local_infile" || value === "s3") {
    return value;
  }

  throw new Error(
    `[database] Invalid SEED_UPLOAD_MODE="${rawValue}". Expected "local_copy", "local_infile", or "s3".`
  );
}

export async function loadSeedConfig(): Promise<SeedConfig> {
  await loadSeedEnvFiles();

  const target = parseSeedTarget(process.env.SEED_TARGET);
  const uploadMode = parseSeedUploadMode(process.env.SEED_UPLOAD_MODE, target);
  const useLocalInfile = parseBoolean(process.env.SEED_USE_LOCAL_INFILE, true);
  const forceInsertMode = parseBoolean(process.env.SEED_FORCE_INSERT, false);
  const localUploadDir =
    process.env.SEED_LOCAL_UPLOAD_DIR?.trim() ||
    (uploadMode === "local_copy" ? DATA_ROOT : null);
  const s3Region = process.env.S3_REGION?.trim() || null;
  const s3BucketName = process.env.S3_BUCKET_NAME?.trim() || null;
  const s3Prefix = process.env.S3_PREFIX?.trim() || "data/geo";

  if (target === "local" && uploadMode === "s3") {
    throw new Error("[database] SEED_TARGET=local cannot be used with SEED_UPLOAD_MODE=s3.");
  }

  if (target === "aws" && uploadMode !== "s3") {
    throw new Error("[database] SEED_TARGET=aws requires SEED_UPLOAD_MODE=s3.");
  }

  if (target === "aws" && (!s3Region || !s3BucketName)) {
    throw new Error(
      "[database] AWS seed target requires S3_REGION and S3_BUCKET_NAME environment variables."
    );
  }

  const config: SeedConfig = {
    target,
    uploadMode,
    localUploadDir,
    useLocalInfile,
    forceInsertMode,
    s3Region,
    s3BucketName,
    s3Prefix,
    dataRoot: DATA_ROOT,
    geoDataDir: path.join(DATA_ROOT, "geo")
  };

  logInfo(
    `Seed config loaded. target=${target}, uploadMode=${uploadMode}, forceInsertMode=${forceInsertMode}`
  );
  return config;
}
