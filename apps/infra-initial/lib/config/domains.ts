export const ROOT_DOMAIN = "tutorseekers.co.uk";

export const DOMAIN_ALIASES = [
  ROOT_DOMAIN,
  `dev.${ROOT_DOMAIN}`,
  `stg.${ROOT_DOMAIN}`
] as const;
