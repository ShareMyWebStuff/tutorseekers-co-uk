import type { App } from "aws-cdk-lib";

export const ENVIRONMENTS = ["dev", "stg", "prd"] as const;
export type DeployEnvironment = (typeof ENVIRONMENTS)[number];

export function readDeployEnvironment(app: App): DeployEnvironment {
  const rawEnv = process.env.ENV ?? app.node.tryGetContext("env");

  if (!rawEnv) {
    throw new Error("Missing ENV. Expected one of: dev, stg, prd.");
  }

  if (!ENVIRONMENTS.includes(rawEnv as DeployEnvironment)) {
    throw new Error(`Invalid ENV "${rawEnv}". Expected one of: dev, stg, prd.`);
  }

  return rawEnv as DeployEnvironment;
}

export function readBooleanContext(app: App, key: string, defaultValue: boolean): boolean {
  const value = app.node.tryGetContext(key);
  if (value === undefined) {
    return defaultValue;
  }

  const normalized = String(value).toLowerCase();
  return normalized === "1" || normalized === "true" || normalized === "yes";
}
