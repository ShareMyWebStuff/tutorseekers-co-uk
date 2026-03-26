import { existsSync } from "node:fs";
import path from "node:path";

import { logInfo, logWarn, toErrorMessage } from "../../../logger.js";
import { buildS3ObjectKey, buildS3Uri } from "../loaders/s3.js";
import type { SeedConfig, SeedDb } from "../types.js";

type GeoSeedFileSpec = {
  tableName: string;
  fileCandidates: string[];
  required: boolean;
  columns?: string[];
  setClause?: string;
};

const GEO_TRUNCATE_TABLES = [
  "import_cities",
  "import_partials",
  "import_postcodes",
  "import_countries",
  "import_city_differences"
] as const;

const GEO_SEED_FILES: GeoSeedFileSpec[] = [
  {
    tableName: "import_countries",
    fileCandidates: ["countries.txt"],
    required: true,
    columns: ["countryId", "ctryCode", "iso3", "country"]
  },
  {
    tableName: "import_cities",
    fileCandidates: ["cities-gb.txt", "cities-GB.txt"],
    required: true,
    columns: [
      "geonameId",
      "name",
      "searchName",
      "countryCode",
      "admin1Code",
      "admin2Code",
      "admin3Code",
      "admin4Code",
      "latitude",
      "longitude",
      "northLat",
      "southLat",
      "eastLong",
      "westLong",
      "modificationDate"
    ],
    setClause: "SET geoLocation = ST_SRID(POINT(longitude, latitude), 4326)"
  },
  {
    tableName: "import_postcodes",
    fileCandidates: ["postcodes-gb.txt", "postcodes-GB.txt"],
    required: false,
    columns: [
      "postcode",
      "placeName",
      "searchName",
      "countryCode",
      "nearestPlace",
      "latitude",
      "longitude",
      "northLat",
      "southLat",
      "eastLong",
      "westLong"
    ]
  },
  {
    tableName: "import_partials",
    fileCandidates: [
      "partial-gb.txt",
      "partial-GB.txt",
      "partials-gb.txt",
      "partials-GB.txt"
    ],
    required: false,
    columns: [
      "postcode",
      "placeName",
      "searchName",
      "countryCode",
      "nearestPlace",
      "latitude",
      "longitude",
      "northLat",
      "southLat",
      "eastLong",
      "westLong"
    ]
  }
];

const GEO_POST_LOAD_SQL: string[] = [
  `
    TRUNCATE TABLE geo_countries
  `,
  `
    INSERT INTO geo_countries
    SELECT *
    FROM import_countries
  `,
  `
    INSERT INTO import_city_differences (cityId, status, moved)
    SELECT
      gc.cityId,
      'U' AS status,
      CASE
        WHEN gc.latitude != ic.latitude OR gc.longitude != ic.longitude THEN 'Y'
        ELSE 'N'
      END AS moved
    FROM geo_cities gc
    INNER JOIN import_cities ic ON gc.cityId = ic.geonameId
    WHERE gc.cityName != ic.searchName
       OR gc.countryCode != ic.countryCode
       OR gc.latitude != ic.latitude
       OR gc.longitude != ic.longitude
  `,
  `
    INSERT INTO geo_cities (cityId, cityName, countryCode, latitude, longitude, geoLocation)
    SELECT
      ic.geonameId,
      ic.searchName,
      ic.countryCode,
      ic.latitude,
      ic.longitude,
      ST_SRID(POINT(ic.longitude, ic.latitude), 4326) AS geoLocation
    FROM import_cities ic
    LEFT JOIN geo_cities gc ON gc.cityId = ic.geonameId
    WHERE gc.cityId IS NULL
  `,
  `
    INSERT INTO import_city_differences (cityId, status, moved)
    SELECT
      gc.cityId,
      'D' AS status,
      'N' AS moved
    FROM geo_cities gc
    LEFT JOIN import_cities ic ON gc.cityId = ic.geonameId
    WHERE ic.searchName IS NULL
  `,
  `
    UPDATE geo_cities gc
    INNER JOIN import_cities ic ON gc.cityId = ic.geonameId
    INNER JOIN import_city_differences icd ON gc.cityId = icd.cityId
      AND icd.status = 'U'
    SET
      gc.cityName = ic.searchName,
      gc.countryCode = ic.countryCode,
      gc.latitude = ic.latitude,
      gc.longitude = ic.longitude,
      gc.geoLocation = ST_SRID(POINT(ic.longitude, ic.latitude), 4326)
  `,
  `
    DELETE gc
    FROM geo_cities gc
    INNER JOIN import_city_differences icd ON gc.cityId = icd.cityId
      AND icd.status = 'D'
  `,
  `
    TRUNCATE TABLE geo_locations
  `,
  `
    INSERT INTO geo_locations (
      location,
      countryCode,
      cityPostcode,
      cityId,
      latitude,
      longitude,
      northLat,
      southLat,
      eastLong,
      westLong
    )
    SELECT
      searchName,
      countryCode,
      'C',
      geonameId,
      latitude,
      longitude,
      northLat,
      southLat,
      eastLong,
      westLong
    FROM import_cities
  `,
  `
    INSERT INTO geo_locations (
      location,
      countryCode,
      cityPostcode,
      cityId,
      latitude,
      longitude,
      northLat,
      southLat,
      eastLong,
      westLong
    )
    SELECT
      CONCAT(
        REPLACE(postcode, ' ', ''),
        CASE WHEN searchName = '' THEN '' ELSE CONCAT(' ( ', searchName, ' )') END
      ) AS location,
      countryCode,
      'P',
      NULL,
      latitude,
      longitude,
      northLat,
      southLat,
      eastLong,
      westLong
    FROM import_partials
  `,
  `
    INSERT INTO geo_locations (
      location,
      countryCode,
      cityPostcode,
      cityId,
      latitude,
      longitude,
      northLat,
      southLat,
      eastLong,
      westLong
    )
    SELECT
      CONCAT(
        REPLACE(postcode, ' ', ''),
        CASE WHEN searchName = '' THEN '' ELSE CONCAT(' ( ', searchName, ' )') END
      ) AS location,
      countryCode,
      'P',
      NULL,
      latitude,
      longitude,
      northLat,
      southLat,
      eastLong,
      westLong
    FROM import_postcodes
  `
];

function quoteIdentifier(value: string): string {
  return `\`${value.replace(/`/g, "``")}\``;
}

function escapeSqlString(value: string): string {
  return value.replace(/\\/g, "\\\\").replace(/'/g, "\\'");
}

function buildColumnsClause(columns?: string[]): string {
  if (!columns || columns.length === 0) {
    return "";
  }

  return `(${columns.map((column) => quoteIdentifier(column)).join(", ")})`;
}

function buildLoadDataInfileSql(filePath: string, spec: GeoSeedFileSpec): string {
  const columnsClause = buildColumnsClause(spec.columns);

  return `
    LOAD DATA INFILE '${escapeSqlString(filePath)}'
    INTO TABLE ${quoteIdentifier(spec.tableName)}
    FIELDS TERMINATED BY '\\t'
    LINES TERMINATED BY '\\n'
    ${columnsClause}
    ${spec.setClause ?? ""}
  `;
}

function buildLoadDataFromS3Sql(s3Uri: string, spec: GeoSeedFileSpec): string {
  const columnsClause = buildColumnsClause(spec.columns);

  return `
    LOAD DATA FROM S3 '${escapeSqlString(s3Uri)}'
    INTO TABLE ${quoteIdentifier(spec.tableName)}
    FIELDS TERMINATED BY '\\t'
    LINES TERMINATED BY '\\n'
    ${columnsClause}
    ${spec.setClause ?? ""}
  `;
}

function isMissingSourceError(error: unknown): boolean {
  const message = toErrorMessage(error).toLowerCase();
  return (
    message.includes("can't find file") ||
    message.includes("no such file") ||
    message.includes("file not found") ||
    message.includes("does not exist") ||
    message.includes("the specified key does not exist") ||
    message.includes("not found")
  );
}

function resolveGeoSourceDirectory(config: SeedConfig): string {
  const localUploadDir = config.localUploadDir?.trim();
  if (!localUploadDir) {
    return config.geoDataDir;
  }

  // The default local upload dir is the seed data root. When that default is in
  // effect, geo files should come from the committed data/geo folder so the same
  // files work locally and inside the GitHub Actions Docker image.
  if (path.resolve(localUploadDir) === path.resolve(config.dataRoot)) {
    return config.geoDataDir;
  }

  return localUploadDir;
}

function resolveLocalGeoFilePath(
  sourceDirectory: string,
  spec: GeoSeedFileSpec
): { fileName: string; filePath: string } | null {
  for (const fileName of spec.fileCandidates) {
    const candidatePath = path.join(sourceDirectory, fileName);
    if (existsSync(candidatePath)) {
      return { fileName, filePath: candidatePath };
    }
  }

  return null;
}

async function loadLocalGeoFile(
  db: SeedDb,
  config: SeedConfig,
  spec: GeoSeedFileSpec
): Promise<void> {
  const sourceDirectory = resolveGeoSourceDirectory(config);
  const resolved = resolveLocalGeoFilePath(sourceDirectory, spec);

  if (!resolved) {
    const expected = spec.fileCandidates.join(", ");
    if (spec.required) {
      throw new Error(
        `[database] Missing required geo seed file for ${spec.tableName}. Expected one of: ${expected} in ${sourceDirectory}`
      );
    }

    logWarn(
      `seedGeoData: skipping optional load for ${spec.tableName}. None of these files exist in ${sourceDirectory}: ${expected}`
    );
    return;
  }

  const sql = buildLoadDataInfileSql(resolved.filePath, spec);
  await db.query(sql);
  logInfo(`seedGeoData: loaded ${resolved.fileName} into ${spec.tableName}`);
}

async function loadS3GeoFile(db: SeedDb, config: SeedConfig, spec: GeoSeedFileSpec): Promise<void> {
  let lastMissingError: unknown = null;

  for (const fileName of spec.fileCandidates) {
    const objectKey = buildS3ObjectKey(config, `geo/${fileName}`);
    const s3Uri = buildS3Uri(config, objectKey);
    const sql = buildLoadDataFromS3Sql(s3Uri, spec);

    try {
      await db.query(sql);
      logInfo(`seedGeoData: loaded s3://${config.s3BucketName}/${objectKey} into ${spec.tableName}`);
      return;
    } catch (error) {
      if (!isMissingSourceError(error)) {
        throw error;
      }

      lastMissingError = error;
    }
  }

  if (spec.required) {
    throw new Error(
      `[database] Missing required geo seed object for ${spec.tableName}. Tried: ${spec.fileCandidates.join(
        ", "
      )}. Last error: ${toErrorMessage(lastMissingError)}`
    );
  }

  logWarn(
    `seedGeoData: skipping optional load for ${spec.tableName}. No matching S3 object found for: ${spec.fileCandidates.join(
      ", "
    )}`
  );
}

export async function seedGeoData(db: SeedDb, config: SeedConfig): Promise<void> {
  logInfo("seedGeoData: start");

  for (const tableName of GEO_TRUNCATE_TABLES) {
    await db.query(`TRUNCATE TABLE ${quoteIdentifier(tableName)}`);
  }

  logInfo("seedGeoData: truncate complete");

  for (const spec of GEO_SEED_FILES) {
    if (config.target === "aws") {
      await loadS3GeoFile(db, config, spec);
    } else {
      await loadLocalGeoFile(db, config, spec);
    }
  }

  logInfo("seedGeoData: source imports complete");

  for (const sql of GEO_POST_LOAD_SQL) {
    await db.query(sql);
  }

  logInfo("seedGeoData: post-load sync complete");
  logInfo("seedGeoData: complete");
}
