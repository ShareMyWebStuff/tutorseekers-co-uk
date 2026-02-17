# Database CLI

This workspace provides SQL-file migrations for MySQL using the monorepo DB package (`@acme/db`).

## Commands (from repo root)

- `npm run db:migrate`: apply pending migrations from `migration/database-deploy.txt`.
- `npm run db:delete`: rollback and remove the last tracked migration from `_database_deploy`.
- `npm run db:reset`: destructive reset, then re-run all migrations (requires `--force` at CLI level; root script passes it).

## Environment

The CLI loads database credentials from the monorepo root `.env` file.
Required variables:

- `DB_HOST`
- `DB_USER`
- `DB_PASSWORD`
- `DB_DATABASE`
- `DB_PORT`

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
