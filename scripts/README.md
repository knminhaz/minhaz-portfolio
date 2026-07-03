# Data Pipeline

The scripts in this directory build and validate the portfolio data layer that powers the site.

## Source of truth

- `assets/CV_2026.tex`: canonical authored CV and publication list
- `data/publication-overrides.json`: publication metadata not present in the TeX source
- `site.data/scholar.json`: cached or seeded Scholar metrics snapshot

## Commands

```bash
npm run data:extract-cv
npm run data:merge-publications
npm run data:sync-scholar
npm run data:sync-scholar:cache
npm run data:sync-scholar:live
npm run data:sync-scholar:browser
npm run data:sync-scholar:strict
npm run data:build
npm run data:validate
```

## Outputs

- `site.data/cv.json`
- `site.data/publications.json`
- `site.data/scholar.json`

## Script roles

- `extract-cv.mjs`: writes a normalized CV JSON artifact from `assets/CV_2026.tex`
- `merge-publications.mjs`: merges CV publications, overrides, and Scholar metrics
- `sync-scholar.mjs`: wraps the Python sync utility and forwards environment-based sync options
- `sync_scholar.py`: import, live, cache projection, and cache-fallback Scholar sync utility for local maintenance
- `build-site-data.mjs`: end-to-end generator for `cv.json` and `publications.json`
- `validate-data.mjs`: quality gate for duplicates, missing links, and malformed records
- `site.data/scholar-diagnostics.json`: generated audit artifact for Scholar title matching coverage and sync status

## Notes

- The site does not require live Google Scholar scraping to build.
- `site.data/scholar.json` may be a manually refreshed cache or a seeded local snapshot.
- Generated data is deterministic as long as the source files above do not change.
- Recommended local refresh flow:

```bash
npm run data:sync-scholar:live
npm run data:build
npm run data:validate
```

- If Scholar blocks the headless fetch path with a CAPTCHA, use:

```bash
npm run data:sync-scholar:browser
npm run data:build
npm run data:validate
```

- `data:sync-scholar:browser` opens a visible Chrome session, waits for the Scholar profile page to become accessible, and then writes the refreshed metrics into `site.data/scholar.json`.
- For environments where live Scholar access is blocked, use `npm run data:sync-scholar:cache` to project the last known good cache without mutating the cache record.
- `npm run data:sync-scholar:strict` is useful when you want live refresh failures to return a non-zero exit code instead of silently accepting a fallback.
