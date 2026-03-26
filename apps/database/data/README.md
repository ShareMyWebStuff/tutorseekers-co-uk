# Seed Data Files

Place database seed source files in this directory so they are committed into the repo
and included in the database Docker image used by GitHub Actions.

Recommended structure:

- `data/geo/countries.txt`
- `data/geo/cities-gb.txt`
- `data/geo/postcodes-gb.txt`
- `data/geo/partial-gb.txt`
- `data/subjects/*.csv`
- `data/languages/*.csv`

Geo seed notes:

- `countries.txt` and `cities-gb.txt` are required.
- `postcodes-gb.txt` and `partial-gb.txt` are optional.
- `cities-GB.txt`, `postcodes-GB.txt`, `partial-GB.txt`, `partials-gb.txt`, and
  `partials-GB.txt` are also accepted.
