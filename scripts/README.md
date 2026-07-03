# Data Pipeline

The scripts in this directory build and validate the portfolio data layer that powers the site.

## Source of truth

- `CV_2026.tex`: canonical authored CV and publication list
- `data/publication-overrides.json`: publication metadata not present in the TeX source
- `site.data/scholar.json`: cached or seeded Scholar metrics snapshot

## Commands

```bash
npm run data:extract-cv
npm run data:merge-publications
npm run data:sync-scholar
npm run data:build
npm run data:validate
```

## Outputs

- `site.data/cv.json`
- `site.data/publications.json`
- `site.data/scholar.json`

## Script roles

- `extract-cv.mjs`: writes a normalized CV JSON artifact from `CV_2026.tex`
- `merge-publications.mjs`: merges CV publications, overrides, and Scholar metrics
- `sync-scholar.mjs`: wraps the Python sync utility and writes `site.data/scholar.json`
- `sync_scholar.py`: import, live, and cache-aware Scholar sync utility for local maintenance
- `build-site-data.mjs`: end-to-end generator for `cv.json` and `publications.json`
- `validate-data.mjs`: quality gate for duplicates, missing links, and malformed records

## Notes

- The site does not require live Google Scholar scraping to build.
- `site.data/scholar.json` may be a manually refreshed cache or a seeded local snapshot.
- Generated data is deterministic as long as the source files above do not change.
