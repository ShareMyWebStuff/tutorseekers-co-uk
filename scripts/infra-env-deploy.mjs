#!/usr/bin/env node
import { spawnSync } from "node:child_process";

const deployEnv = (process.env.ENV || process.env.DEPLOY_ENV || "").trim();
const knownStackSuffixes = new Set([
  "foundation",
  "runtime",
  "cdn-images",
  "database",
  "email"
]);

const rawStacks = process.env.STACKS || "";
const stackArgs = rawStacks
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean)
  .map((value) => {
    // Allow shorthand names like "foundation,runtime" in STACKS.
    if (knownStackSuffixes.has(value) && deployEnv) {
      return `tutorseekers-co-uk-${deployEnv}-${value}`;
    }
    return value;
  });

const resolvedStacks = stackArgs.length > 0 ? stackArgs : ["--all"];

const args = [
  "--workspace",
  "infra-env",
  "run",
  "deploy",
  "--",
  "--require-approval",
  "never",
  ...resolvedStacks
];

const result = spawnSync("npm", args, {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: process.env
});

process.exit(result.status ?? 1);
