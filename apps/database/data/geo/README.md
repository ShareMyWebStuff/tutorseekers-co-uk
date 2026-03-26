# Geo Seed Files

Drop committed geo import files into this folder so they are available:

- locally when you run `npm run db:seed:geo` or `npm run db:seed:all`
- inside the GitHub Actions database Docker image for `Seed All`

Expected filenames:

- required: `countries.txt`
- required: `cities-gb.txt` or `cities-GB.txt`
- optional: `postcodes-gb.txt` or `postcodes-GB.txt`
- optional: `partial-gb.txt`, `partial-GB.txt`, `partials-gb.txt`, or `partials-GB.txt`

The geo seed loader reads from this folder by default when no custom
`SEED_LOCAL_UPLOAD_DIR` override is supplied.
