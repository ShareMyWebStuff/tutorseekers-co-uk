# Database CLI

This workspace provides SQL-file migrations for MySQL using the monorepo DB package (`@acme/db`).

## Commands (from repo root)

- `npm run db:migrate`: apply pending migrations from `src/migration/database-deploy.txt`.
- `npm run db:delete`: rollback and remove the last tracked migration from `_database_deploy`.
- `npm run db:reset`: destructive reset, then re-run all migrations (requires `--force` at CLI level; root script passes it).
- `npm run db:seed`: run `seedStaticData`, `seedSubjects`, `seedLanguages`, `seedDummyProductData`, and `seedKnowledgeCentreContent` (no geo).
- `npm run db:seed:static`: run `seedStaticData` only.
- `npm run db:seed:subjects`: run `seedSubjects` only.
- `npm run db:seed:languages`: run `seedLanguages` only.
- `npm run db:seed:dummy`: run `seedDummyProductData` only.
- `npm run db:seed:knowledge-centre`: run `seedKnowledgeCentreContent` only.
- `npm run db:seed:geo`: run `seedGeoData` only.
- `npm run db:seed:all`: run all seed groups in order: static -> geo -> subjects -> languages -> dummy -> knowledge-centre.
- `npm run db:seed:test-users`: create/update 300 synthetic accounts for local/dev:
  - tutors: `tutor1@harmonydata.co.uk` ... `tutor100@harmonydata.co.uk`
  - parents/guardians: `parent1@harmonydata.co.uk` ... `parent100@harmonydata.co.uk`
  - students: `student1@harmonydata.co.uk` ... `student100@harmonydata.co.uk`

## Folder structure

- `apps/database/src/migration/`: SQL install/uninstall files, deploy manifest, and migration runtime code.
- `apps/database/src/migration/seed-data/`: seed-data runtime code.
- `apps/database/data/`: CSV seed source files (includes `.gitkeep` so the folder is tracked).
- `apps/database/data/geo/`: committed geo import files used by local runs and GitHub Actions.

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
- `SEED_LOCAL_UPLOAD_DIR` falls back to `apps/database/data` if not set for generic loaders.
- Geo seeding defaults to committed files in `apps/database/data/geo`.

## Migration file layout

`src/migration/database-deploy.txt` defines ordered rows:

- `DeployId | Type | Name | Action | Uninstall | Install | Rollback Action`
- Blank lines and `--` comment lines are ignored.
- `Install` must be `Y` to run.

For each row:

- install: `src/migration/<type>/<group>/<name>/<action>/install.sql`
- uninstall: `src/migration/<type>/<group>/<name>/<action>/uninstall.sql`

Types are:

- `procedures`
- `tables`
- `views`

## How to add a migration

1. Add a row to `src/migration/database-deploy.txt` with a new `DeployId`.
2. Create install/uninstall SQL files in the expected folder.
3. Run `npm run db:migrate`.

Example row:

`1 | tables | better-auth-user | 00001-create-table | | Y |`

## Media schema migrations

The media domain now uses grouped tables under `src/migration/tables/user/`:

- `user-media-profile`
- `user-media-profile-rejection`
- `user-media-auth`
- `user-media-auth-rejection`
- `user-media-exam`
- `user-media-exam-rejection`

Procedure updates are in:

- `src/migration/procedures/media/sp-user-media-delete/`

These rows are tracked in `src/migration/database-deploy.txt` and applied through the same `db:migrate` flow.

## Seed architecture

Code structure:

- `src/migration/*`: migration commands and SQL deployment logic.
- `src/migration/seed-data/config/config.ts`: seed config/env parsing.
- `src/migration/seed-data/seed/seed-static.ts`: static seed routine.
- `src/migration/seed-data/seed/seed-geo.ts`: geo seed routine.
- `src/migration/seed-data/seed/seed-test-users.ts`: Better Auth + tutor-profile test account seed routine.
- `src/migration/seed-data/seed/seed-subject.ts`: subject CSV seed routine.
- `src/migration/seed-data/utils/runner.ts`: seed orchestration.
- `src/migration/seed-data/loaders/loadCsv.ts`: reusable CSV bulk-load helper.
- `src/migration/seed-data/example-seed-runner.ts`: minimal example seed runner.
- `data/`: CSV seed files (for example `data/subjects/sub_subject.csv`).
- `data/geo/`: committed geo seed files included in the Docker image used by GitHub Actions.

Geo seed filenames:

- required: `countries.txt`
- required: `cities-gb.txt` or `cities-GB.txt`
- optional: `postcodes-gb.txt` or `postcodes-GB.txt`
- optional: `partial-gb.txt`, `partial-GB.txt`, `partials-gb.txt`, or `partials-GB.txt`

Seed routines:

- `seedStaticData(db, config)`
- `seedGeoData(db, config)`
- `seedTestUsers(db, config)`
- `seedSubjects(db, config)`
- `seedLanguages(db, config)`
- `seedDummyProductData(db, config)`
- `seedKnowledgeCentreContent(db, config)`

## GitHub Actions seeding

The repo now provides dedicated workflow-dispatch actions for:

- `Seed Default`
- `Seed Static`
- `Seed Subjects`
- `Seed Languages`
- `Seed Dummy`
- `Seed Geo`
- `Seed All`
- `Seed Test Users`

Geo files no longer need to be committed to the repo for GitHub Actions. For `Seed Geo`,
`Seed All`, and the generic `DB Seed` action in `geo` / `all` mode, the workflow downloads
the expected geo files from S3 into the runner workspace before the database Docker image is built.

Configure these GitHub environment variables for the target environment:

- `GEO_SEED_S3_BUCKET_NAME` (required for geo/all actions)
- `GEO_SEED_S3_PREFIX` (optional, defaults to `data/geo`)

Expected S3 object names:

- `countries.txt`
- `cities-gb.txt` or `cities-GB.txt`
- `postcodes-gb.txt` or `postcodes-GB.txt`
- `partial-gb.txt`, `partial-GB.txt`, `partials-gb.txt`, or `partials-GB.txt`

`seedTestUsers` notes:

- Uses Better Auth `signUpEmail` flow and then applies `sp_better_auth_user_signup_upsert`.
- Idempotent by email: existing `tutorN@harmonydata.co.uk` users are skipped for auth creation and profile data is upserted.
- Default password is defined in one constant: `TEST_USER_DEFAULT_PASSWORD` in `seed-test-users.ts`.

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
