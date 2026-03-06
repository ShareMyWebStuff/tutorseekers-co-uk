import { logInfo, logWarn } from "../../../logger.js";
import type { SeedConfig, SeedDb } from "../types.js";
import { tableExists, truncateIfExists } from "../utils/db.js";

export async function seedStaticData(db: SeedDb, _config: SeedConfig): Promise<void> {
  logInfo("seedStaticData: start");

  const hasLevelTitle = await tableExists(db, "sub_level_title");
  const hasLevelItem = await tableExists(db, "sub_level_item");

  if (!hasLevelTitle && !hasLevelItem) {
    logWarn("seedStaticData: skipped (sub_level_title/sub_level_item not found).");
    return;
  }

  await truncateIfExists(db, "sub_level_item");
  await truncateIfExists(db, "sub_level_title");

  if (hasLevelTitle) {
    await db.query(`
      INSERT INTO sub_level_title (levelId, levelLabel, levelTitle)
      VALUES
        (1, 'Primary', 'Primary'),
        (2, 'Secondary', 'Secondary'),
        (3, 'Further Education', 'Further Education')
    `);
  }

  if (hasLevelItem) {
    await db.query(`
      INSERT INTO sub_level_item (levelId, levelItem, orderAsc)
      VALUES
        (1, 'KS1', 1),
        (1, 'KS2', 2),
        (2, 'GCSE', 1),
        (2, 'A-Level', 2)
    `);
  }

  logInfo("seedStaticData: complete");
}
