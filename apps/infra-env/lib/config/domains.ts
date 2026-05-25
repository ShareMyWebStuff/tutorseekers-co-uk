import type { DeployEnvironment } from "./env";

export const ROOT_DOMAIN = "tutorseekers.co.uk";

export function domainForEnvironment(environment: DeployEnvironment): string {
  if (environment === "prd") {
    return ROOT_DOMAIN;
  }

  return `${environment}.${ROOT_DOMAIN}`;
}

export function realtimeDomainForEnvironment(environment: DeployEnvironment): string {
  return `realtime.${domainForEnvironment(environment)}`;
}
