export const BUCKET_ENVS = ["dev", "stg", "prd", "lcl"] as const;
export type BucketEnv = (typeof BUCKET_ENVS)[number];

export const DEPLOY_ENV = "initial" as const;
