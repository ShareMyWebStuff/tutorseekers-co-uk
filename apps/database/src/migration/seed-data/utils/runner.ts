import { execute, query } from "@acme/db";

import { logInfo, logSuccess } from "../../../logger.js";
import { loadSeedConfig } from "../config/config.js";
import { seedDummyProductData } from "../dummy.js";
import { seedGeoData } from "../seed/seed-geo.js";
import { seedKnowledgeCentreContent } from "../seed/seed-knowledge-centre.js";
import { seedAdminUser } from "../seed/seed-admin-user.js";
import { seedTestUsers } from "../seed/seed-test-users.js";
import { seedStaticData } from "../seed/seed-static.js";
import { seedSubjects } from "../seed/seed-subject.js";
import type { SeedDb, SeedMode } from "../types.js";
import { seedLanguages } from "../seed/seed-languages.js";

function formatSeconds(milliseconds: number): string {
  return `${(milliseconds / 1000).toFixed(2)}s`;
}

async function runStep(name: string, task: () => Promise<void>): Promise<void> {
  const startedAt = Date.now();
  logInfo(`${name}: started`);
  await task();
  logSuccess(`${name}: completed in ${formatSeconds(Date.now() - startedAt)}`);
}

export async function runSeedCommand(mode: SeedMode): Promise<void> {
  const config = await loadSeedConfig();
  const db: SeedDb = { query, execute };

  const startedAt = Date.now();
  logInfo(`Seed runner started. mode=${mode}`);

  if (mode === "geo") {
    await runStep("seedGeoData", () => seedGeoData(db, config));
    logSuccess(`Seed runner completed in ${formatSeconds(Date.now() - startedAt)}.`);
    return;
  }

  if (mode === "test-users") {
    await runStep("seedTestUsers", () => seedTestUsers(db, config));
    logSuccess(`Seed runner completed in ${formatSeconds(Date.now() - startedAt)}.`);
    return;
  }

  if (mode === "admin") {
    await runStep("seedAdminUser", () => seedAdminUser(db, config));
    logSuccess(`Seed runner completed in ${formatSeconds(Date.now() - startedAt)}.`);
    return;
  }

  if (mode === "static") {
    await runStep("seedStaticData", () => seedStaticData(db, config));
    logSuccess(`Seed runner completed in ${formatSeconds(Date.now() - startedAt)}.`);
    return;
  }

  if (mode === "subjects") {
    await runStep("seedSubjects", () => seedSubjects(db, config));
    logSuccess(`Seed runner completed in ${formatSeconds(Date.now() - startedAt)}.`);
    return;
  }

  if (mode === "languages") {
    await runStep("seedLanguages", () => seedLanguages(db, config));
    logSuccess(`Seed runner completed in ${formatSeconds(Date.now() - startedAt)}.`);
    return;
  }

  if (mode === "dummy") {
    await runStep("seedDummyProductData", () => seedDummyProductData(db, config));
    logSuccess(`Seed runner completed in ${formatSeconds(Date.now() - startedAt)}.`);
    return;
  }

  if (mode === "knowledge-centre") {
    await runStep("seedKnowledgeCentreContent", () => seedKnowledgeCentreContent(db, config));
    logSuccess(`Seed runner completed in ${formatSeconds(Date.now() - startedAt)}.`);
    return;
  }

  await runStep("seedStaticData", () => seedStaticData(db, config));

  if (mode === "all") {
    await runStep("seedGeoData", () => seedGeoData(db, config));
  }

  await runStep("seedSubjects", () => seedSubjects(db, config));
  await runStep("seedLanguages", () => seedLanguages(db, config));
  await runStep("seedDummyProductData", () => seedDummyProductData(db, config));
  await runStep("seedKnowledgeCentreContent", () => seedKnowledgeCentreContent(db, config));

  logSuccess(`Seed runner completed in ${formatSeconds(Date.now() - startedAt)}.`);
}
