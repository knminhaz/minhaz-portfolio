# Data pipeline and maintenance scripts

The scripts in this directory build, validate and maintain the data behind the site. Shared logic lives in `lib/academic-data/`; these files are thin command-line wrappers.

## Sources of truth

| File | Holds |
|---|---|
| `assets/CV_2026.tex` | CV entries the website parses: experience, education, skills, grants, publications, awards |
| `data/profile.json` | Career stage, headline, affiliation, research statement, thesis, availability, contact, privacy, CV documents |
| `data/research.json` | Research themes (question / approach / contribution / methods, optional `summary`, `diagram`, `figure`) and the publication slugs supporting them |
| `data/news.json` | Dated news items (`YYYY`, `YYYY-MM` or `YYYY-MM-DD`) |
| `data/talks.json`, `teaching.json`, `service.json`, `methods.json` | Optional CV / Research blocks, hidden while empty (field reference in the main README) |
| `data/publication-overrides.json` | DOI, authors, topics, summaries and featured flags the TeX does not carry |
| `site.data/scholar.json` | Last good Google Scholar snapshot (citations, h-index, citations per year) |
| `assets/*_CV_v3_1.tex` | TeX sources of the downloadable PDFs (listed under `cvDocuments`) |

`site.data/cv.json`, `publications.json` and `scholar-diagnostics.json` are generated. They are rewritten only when their content changes (a new `generatedAt` alone does not count), which keeps git diffs meaningful.

## Commands

| Command | Script | Purpose |
|---|---|---|
| `npm run data:build` | `build-site-data.mjs` | Regenerate `site.data/*.json` and compile CV PDFs. `--pdf=auto` (default) compiles when TeX is available, `--pdf=required` fails without it (release), `--pdf=skip` never compiles. `CV_PDF_MODE` sets the same option |
| `npm run data:build:fast` | `build-site-data.mjs --pdf=skip` | Data only |
| `npm run data:validate` | `validate-data.mjs` | Errors fail; warnings are listed. `--strict` makes warnings fail, `--json` prints a machine-readable report |
| `npm run data:render-cv-pdf` | `render_cv_pdf.py` | Compile every `cvDocuments` entry (Tectonic preferred, else pdflatex) in an isolated temp dir, validate the PDF signature and page count, then replace the old file atomically. `--only <id>`, `--mode auto/required`, `--check` |
| `npm run data:sync-scholar` | `sync-scholar.mjs` → `sync_scholar.py` | Import → scholarly → profile HTML → optional browser → cache fallback. Never promotes an incomplete snapshot; a CAPTCHA stops with a blocked status. The wrapper finds `python`/`python3`/`py`, explains failures, and `--build` regenerates site data after a fresh sync (`--help` lists options) |
| `npm run data:sync-scholar:dry-run` | | Fetch and validate, write nothing |
| `npm run data:sync-scholar:browser` | | Visible Chrome session for when headless access is blocked |
| `npm run data:sync-scholar:cache` | | Offline: project the last good cache |
| `npm run pub:add -- <DOI>` | `add-publication.mjs` | Fetch Crossref metadata, add an override entry and insert the `\item` into the CV TeX. `--topics`, `--summary`, `--featured`, `--dry-run`, `--no-tex` |
| `npm run og-image` | `make_og_image.py` | Render `public/og-image.png` (1200×630) from the profile and portrait |
| `npm run pub:authors` | `sync-authors.mjs` | Replace incomplete "et al." author lists with the full Crossref list (`--dry-run`, `--all`) |
| `npm run doctor` | `doctor.mjs` | Report toolchain and configuration problems with fixes |
| `npm run deploy:status` / `deploy:wait` | `deploy-status.mjs` | GitHub Actions result for HEAD (public API, no token), optionally polling until done, then HEAD-checks the live pages. Exit 0 success, 1 failed run, 2 not found / timed out |
| `npm run data:extract-cv` | `extract-cv.mjs` | Parse the CV TeX and report item counts per section. `--check` exits 1 if experience, education or publications parse empty (run after editing the TeX); `--source <file>` parses a draft; `--stdout` prints the JSON |
| `npm run data:merge-publications` | `merge-publications.mjs` | Merge publications. `--report` prints which papers matched Scholar (and Scholar items missing from the CV); `--json` prints the result; `--dry-run` writes nothing |

## Exit codes

- `validate-data.mjs`: `1` on errors (or warnings with `--strict`).
- `render_cv_pdf.py`: `0` success; `1` a document failed to compile (old PDF untouched); `2` no compiler in `required` mode. In `auto` mode a missing compiler or missing TeX packages are warnings, and the committed PDFs are kept.
- `sync_scholar.py`: `0` only for a fresh, complete sync (or explicit cache mode); `1` when it fell back to the cache.

## Tests

```bash
npm test               # Node: parser, merging, profile, news, BibTeX, Crossref, SEO, research, chemistry formatting
npm run test:py        # Python: Scholar parsing/identity/atomic writes, PDF modes, dry-run, OG image
npm run check          # both + data validation
```

Tests use fixtures and temporary directories. They never call Google Scholar or Crossref and never overwrite tracked files.
