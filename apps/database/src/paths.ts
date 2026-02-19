import path from "node:path";

import { APP_ROOT, REPO_ROOT } from "./migration/paths.js";

export { APP_ROOT, REPO_ROOT };

export const DATA_ROOT = path.join(APP_ROOT, "data");
export const ROOT_ENV_PATH = path.join(REPO_ROOT, ".env");
export const ROOT_ENV_SEED_PATH = path.join(REPO_ROOT, ".env.seed");
export const APP_ENV_SEED_PATH = path.join(APP_ROOT, ".env.seed");
