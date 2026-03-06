import { logInfo } from "../../logger.js";
import type { SeedConfig, SeedDb } from "./types.js";

export async function seedDummyProductData(db: SeedDb, _config: SeedConfig): Promise<void> {
  logInfo("seedDummyProductData: start");

  await db.execute(`
    CREATE TABLE IF NOT EXISTS dummy_product (
      productId INT UNSIGNED NOT NULL AUTO_INCREMENT PRIMARY KEY,
      sku VARCHAR(40) NOT NULL UNIQUE,
      title VARCHAR(255) NOT NULL,
      price DECIMAL(10,2) NOT NULL,
      createdAt TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);

  await db.query("TRUNCATE TABLE dummy_product;");

  await db.query(`
    INSERT INTO dummy_product (sku, title, price)
    VALUES
      ('TS-START-001', 'Starter Maths Pack', 19.99),
      ('TS-START-002', 'GCSE Science Bundle', 24.50),
      ('TS-START-003', 'Exam Prep Notes', 12.00)
  `);

  logInfo("seedDummyProductData: complete");
}
