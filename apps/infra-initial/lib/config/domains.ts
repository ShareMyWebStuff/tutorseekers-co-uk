export const ROOT_DOMAIN = "tutorseekers.co.uk";

const APP_DOMAIN_ALIASES = [
  ROOT_DOMAIN,
  `dev.${ROOT_DOMAIN}`,
  `stg.${ROOT_DOMAIN}`
] as const;

const REALTIME_DOMAIN_ALIASES = APP_DOMAIN_ALIASES.map((domain) => `realtime.${domain}`);

export const DOMAIN_ALIASES = [
  ...APP_DOMAIN_ALIASES,
  ...REALTIME_DOMAIN_ALIASES
] as const;
