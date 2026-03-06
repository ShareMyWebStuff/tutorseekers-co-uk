import path from "node:path";

import { logInfo } from "../../logger.js";
import { DATA_ROOT } from "../../paths.js";
import { pathExists } from "./loaders/fs.js";

export async function runExampleSeedRunner(): Promise<void> {
  const exampleCsvPath = path.join(DATA_ROOT, "example", "example.csv");
  const exists = await pathExists(exampleCsvPath);

  logInfo(
    `Example seed runner checked ${exampleCsvPath}. exists=${exists ? "yes" : "no"}`
  );
}
