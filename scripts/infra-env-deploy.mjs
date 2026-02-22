#!/usr/bin/env node
import { spawnSync } from "node:child_process";

const rawStacks = process.env.STACKS || "";
const stackArgs = rawStacks
  .split(",")
  .map((value) => value.trim())
  .filter(Boolean);

const args = [
  "--workspace",
  "infra-env",
  "run",
  "deploy",
  "--",
  "--require-approval",
  "never",
  ...stackArgs
];

const result = spawnSync("npm", args, {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: process.env
});

process.exit(result.status ?? 1);
