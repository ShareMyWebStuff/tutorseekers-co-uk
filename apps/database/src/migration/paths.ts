import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import type { DeployEntry, MigrationSqlPaths } from "./types.js";

const CURRENT_FILE_DIR = path.dirname(fileURLToPath(import.meta.url));

function findDirectoryUpwards(
  startDir: string,
  predicate: (dir: string) => boolean,
  description: string
): string {
  let currentDir = path.resolve(startDir);

  while (true) {
    if (predicate(currentDir)) {
      return currentDir;
    }

    const parentDir = path.dirname(currentDir);
    if (parentDir === currentDir) {
      break;
    }

    currentDir = parentDir;
  }

  throw new Error(`[database] Unable to locate ${description} from "${startDir}".`);
}

function hasWorkspaceGlobs(workspaces: unknown): boolean {
  if (Array.isArray(workspaces)) {
    return workspaces.includes("apps/*") && workspaces.includes("packages/*");
  }

  if (
    workspaces &&
    typeof workspaces === "object" &&
    "packages" in workspaces &&
    Array.isArray((workspaces as { packages?: unknown }).packages)
  ) {
    const workspacePackages = (workspaces as { packages: string[] }).packages;
    return workspacePackages.includes("apps/*") && workspacePackages.includes("packages/*");
  }

  return false;
}

function isMonorepoRoot(directory: string): boolean {
  const packageJsonPath = path.join(directory, "package.json");
  if (!existsSync(packageJsonPath)) {
    return false;
  }

  try {
    const packageJson = JSON.parse(readFileSync(packageJsonPath, "utf8")) as {
      workspaces?: unknown;
    };
    return hasWorkspaceGlobs(packageJson.workspaces);
  } catch {
    return false;
  }
}

function toPosixPath(value: string): string {
  return value.replace(/\\/g, "/");
}

export const APP_ROOT = findDirectoryUpwards(
  CURRENT_FILE_DIR,
  (directory) =>
    existsSync(path.join(directory, "src", "migration", "database-deploy.txt")) &&
    existsSync(path.join(directory, "src")),
  "database app root"
);

export const REPO_ROOT = findDirectoryUpwards(APP_ROOT, isMonorepoRoot, "monorepo root");
export const MIGRATION_ROOT = path.join(APP_ROOT, "src", "migration");
export const DEPLOY_FILE_PATH = path.join(MIGRATION_ROOT, "database-deploy.txt");

export function toAppRelativePath(absolutePath: string): string {
  return toPosixPath(path.relative(APP_ROOT, absolutePath));
}

export function resolveStoredMigrationPath(storedPath: string): string {
  if (path.isAbsolute(storedPath)) {
    return storedPath;
  }

  const directPath = path.join(APP_ROOT, storedPath);
  if (existsSync(directPath)) {
    return directPath;
  }

  const normalizedStoredPath = toPosixPath(storedPath);
  if (normalizedStoredPath.startsWith("migration/")) {
    const migratedPath = path.join(APP_ROOT, "src", normalizedStoredPath);
    if (existsSync(migratedPath)) {
      return migratedPath;
    }
  }

  if (normalizedStoredPath.startsWith("src/migration/")) {
    const legacyPath = path.join(APP_ROOT, normalizedStoredPath.replace(/^src\//, ""));
    if (existsSync(legacyPath)) {
      return legacyPath;
    }
  }

  return directPath;
}

export function resolveMigrationSqlPaths(entry: DeployEntry): MigrationSqlPaths {
  const basePath = path.join(MIGRATION_ROOT, entry.type, entry.group, entry.name, entry.action);
  const installPath = path.join(basePath, "install.sql");
  const uninstallPath = path.join(basePath, "uninstall.sql");

  return {
    installPath,
    uninstallPath,
    installRelativePath: toAppRelativePath(installPath),
    uninstallRelativePath: toAppRelativePath(uninstallPath)
  };
}
