# Database CLI

This workspace provides SQL-file migrations for MySQL using the monorepo DB package (`@acme/db`).

## Commands (from repo root)

- `npm run db:migrate`: apply pending migrations from `migration/database-deploy.txt`.
- `npm run db:delete`: rollback and remove the last tracked migration from `_database_deploy`.
- `npm run db:reset`: destructive reset, then re-run all migrations (requires `--force` at CLI level; root script passes it).
- `npm run db:seed`: run `seedStaticData`, `seedSubjects`, `seedDummyProductData` (no geo).
- `npm run db:seed:geo`: run `seedGeoData` only.
- `npm run db:seed:all`: run all seed groups in order: static -> geo -> subjects -> dummy.

## Environment

The CLI loads database credentials from the monorepo root `.env` file.
Required variables:

- `DB_HOST`
- `DB_USER`
- `DB_PASSWORD`
- `DB_DATABASE`
- `DB_PORT`

The CLI now auto-creates `DB_DATABASE` (or `DB_NAME`) if it does not exist.

Seed environment variables are loaded from:

- root `.env.seed` (optional)
- `apps/database/.env.seed` (optional)

Use `apps/database/.env.seed.example` as a template.

Seed-specific keys:

- `SEED_TARGET=local|aws`
- `SEED_UPLOAD_MODE=local_copy|local_infile|s3`
- `SEED_LOCAL_UPLOAD_DIR=/var/lib/mysql-files` (required for `local_copy`)
- `SEED_USE_LOCAL_INFILE=true|false` (required true for `local_infile`)
- `SEED_FORCE_INSERT=true|false` (optional; when true, bypasses `LOAD DATA` and uses batched `INSERT`)
- `S3_REGION=...` (required for `aws`)
- `S3_BUCKET_NAME=...` (required for `aws`)
- `S3_PREFIX=data/geo` (optional)

Defaults:

- `SEED_TARGET=local`
- `SEED_UPLOAD_MODE=local_copy`
- `SEED_LOCAL_UPLOAD_DIR` falls back to `apps/database/data` if not set.

## Migration file layout

`migration/database-deploy.txt` defines ordered rows:

- `DeployId | Type | Name | Action | Uninstall | Install | Rollback Action`
- Blank lines and `--` comment lines are ignored.
- `Install` must be `Y` to run.

For each row:

- install: `migration/<type>/<name>/<action>/install.sql`
- uninstall: `migration/<type>/<name>/<action>/uninstall.sql`

Types are:

- `procedures`
- `tables`
- `views`

## How to add a migration

1. Add a row to `migration/database-deploy.txt` with a new `DeployId`.
2. Create install/uninstall SQL files in the expected folder.
3. Run `npm run db:migrate`.

Example row:

`1 | tables | better-auth-user | 00001-create-table | | Y |`

## Seed architecture

Code structure:

- `src/migration/*`: migration commands and SQL deployment logic.
- `src/seed-data/config/config.ts`: seed config/env parsing.
- `src/seed-data/seed/seed-static.ts`: static seed routine.
- `src/seed-data/seed/seed-geo.ts`: geo seed routine.
- `src/seed-data/seed/seed-subject.ts`: subject CSV seed routine.
- `src/seed-data/utils/runner.ts`: seed orchestration.
- `src/seed-data/loaders/loadCsv.ts`: reusable CSV bulk-load helper.
- `data/`: CSV seed files (for example `data/sub_subject.csv` and `data/geo/geo-postcodes.csv`).
- `migration/seed-data/`: optional seed SQL templates/docs.

Seed routines:

- `seedStaticData(db, config)`
- `seedGeoData(db, config)`
- `seedSubjects(db, config)`
- `seedDummyProductData(db, config)`

### CSV bulk loading (`loadCsvToTable`)

`loadCsvToTable` supports:

- local `LOAD DATA LOCAL INFILE`
- local `LOAD DATA INFILE`
- AWS `LOAD DATA FROM S3 ...`
- automatic fallback to batched `INSERT` mode when `LOAD DATA` is blocked by database permissions/configuration

Options include:

- `sourceFilePath`, `uploadTargetPath`, `tableName`
- `replace`, `fieldsTerminatedBy`, `enclosedBy`, `linesTerminatedBy`, `charset`
- `copyFile`
- `strictExistsOnly`

Behavior:

- `copyFile=true`: source file must exist; local mode copies to upload dir when needed.
- `copyFile=false`: no copy is performed.
- `strictExistsOnly=true`: requires file already present in load target location.
- AWS copy/upload path is scaffolded; if upload is requested without implementation, the CLI fails with clear instructions.

## `_database_deploy` tracking

The CLI creates and maintains `_database_deploy` automatically. It tracks:

- `deployId`, `type`, `name`, `action`
- `status` (`S`/`F`)
- `startedAt`, `finishedAt`
- `errorMessage`
- `appliedOrder` (used to find last applied/attempted row)
- `installPath`, `uninstallPath`

Behavior:

- Successful rows are skipped on re-run.
- Failed rows are retried on next `db:migrate`.
- `db:delete` always targets the last tracked row by `appliedOrder DESC`.

## Reset safety guard

`reset` is destructive and:

- refuses to run in `NODE_ENV=production`
- requires `--force`

After wipe, it rebuilds by running the same migrate flow from deploy file order.
