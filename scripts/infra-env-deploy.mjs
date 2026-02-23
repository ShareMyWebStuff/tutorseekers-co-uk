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
const enableInterfaceEndpointsRaw = (
  process.env.ENABLE_INTERFACE_ENDPOINTS ?? "true"
)
  .trim()
  .toLowerCase();
const enableInterfaceEndpoints =
  enableInterfaceEndpointsRaw === "1" ||
  enableInterfaceEndpointsRaw === "true" ||
  enableInterfaceEndpointsRaw === "yes";
const enableDatabaseRaw = (process.env.ENABLE_DATABASE ?? "false")
  .trim()
  .toLowerCase();
const enableDatabase =
  enableDatabaseRaw === "1" ||
  enableDatabaseRaw === "true" ||
  enableDatabaseRaw === "yes";
const enableCdnImagesRaw = (process.env.ENABLE_CDN_IMAGES ?? "true")
  .trim()
  .toLowerCase();
const enableCdnImages =
  enableCdnImagesRaw === "1" ||
  enableCdnImagesRaw === "true" ||
  enableCdnImagesRaw === "yes";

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

const resolvedStacks = stackArgs.length > 0 ? [...stackArgs] : ["--all"];
if (enableCdnImages && deployEnv && !resolvedStacks.includes("--all")) {
  const runtimeStackName = `tutorseekers-co-uk-${deployEnv}-runtime`;
  const cdnImagesStackName = `tutorseekers-co-uk-${deployEnv}-cdn-images`;
  if (resolvedStacks.includes(runtimeStackName) && !resolvedStacks.includes(cdnImagesStackName)) {
    resolvedStacks.push(cdnImagesStackName);
  }
}

const args = [
  "--workspace",
  "infra-env",
  "run",
  "deploy",
  "--",
  "--require-approval",
  "never",
  "-c",
  `enableInterfaceEndpoints=${enableInterfaceEndpoints ? "true" : "false"}`,
  "-c",
  `enableDatabase=${enableDatabase ? "true" : "false"}`,
  "-c",
  `enableCdnImages=${enableCdnImages ? "true" : "false"}`,
  ...resolvedStacks
];

const result = spawnSync("npm", args, {
  stdio: "inherit",
  shell: process.platform === "win32",
  env: process.env
});

process.exit(result.status ?? 1);
