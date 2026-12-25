# Academic Portfolio — Minhaz Mahmood

A static academic website (VitePress + Vue) for a doctoral / postdoctoral researcher in functional oxide thin films, photovoltaics and computational photonics. Content comes from the CV TeX source and a few small JSON files, so updating the site means editing data, not code.

- **About**: research statement, interests, availability note, news, doctoral thesis and record at a glance
- **Research**: themes written as question → approach → contribution, each linked to its papers
- **Publications**: searchable and filterable by topic, type and first authorship, grouped by year with your name in bold. Each entry has Crossref abstracts, DOI and BibTeX, plus a whole-list `.bib` download
- **CV**: dated entries and downloadable PDFs compiled from TeX
- **Built in**: light and dark themes, print styles, keyboard and screen-reader support, SEO (JSON-LD, sitemap, canonical URLs, social preview image)

## Everyday updates

| You want to… | Edit | Then |
|---|---|---|
| Change role after the viva / start a postdoc | `data/profile.json` → `"careerStage": "phd-graduate"` or `"postdoc"`; update `affiliation`, `researchStatement`, `availability`, `contact.email` | `npm run og-image` |
| Add a new paper | `npm run pub:add -- <DOI> --topics "Topic A, Topic B"` (fills overrides + CV TeX from Crossref) | link it in `data/research.json` if relevant |
| Post news | add `{ "date": "2027-02", "text": "...", "url": "..." }` to `data/news.json` | — |
| Edit research themes | `data/research.json` | — |
| Update the CV PDFs | edit the TeX files in `assets/` listed under `cvDocuments` in `data/profile.json` | push: CI recompiles them |
| Refresh citation counts | nothing: a weekly GitHub Action syncs Google Scholar. Or run `npm run data:sync-scholar` locally | — |
| Show/hide phone, address, personal details, referees | `data/profile.json` → `privacy` | — |

Then check and publish:

```bash
npm run check      # tests + data validation
git add -A && git commit -m "Update portfolio" && git push   # the site redeploys automatically
```

## Commands

```bash
npm install                 # once
pip install -r requirements.txt   # once, for Scholar sync and Python tests
npm run dev                 # live preview at http://localhost:5173 (reloads on data changes)
npm run build               # data + CV PDFs (if TeX is installed) + validation + static site
npm run preview             # serve the built site
npm run check               # Node + Python tests and data validation
npm run doctor              # what is installed / configured, and what to fix
npm run pub:add -- <DOI>    # add a paper from Crossref (--dry-run to preview)
npm run data:validate:strict   # treat warnings as errors before a job-application push
npm run og-image            # regenerate the social preview image
```

All data commands are described in [scripts/README.md](scripts/README.md). Deployment options and the hands-off update workflow are in [DEPLOYMENT.md](DEPLOYMENT.md).

## How it fits together

```text
assets/CV_2026.tex ─┐
data/publication-overrides.json ─┤
site.data/scholar.json (Google Scholar) ─┼─► lib/academic-data/ ─► virtual modules ─► .vitepress/theme
data/profile.json · news.json · research.json ─┘        │
                                                          └─► validation, BibTeX, JSON-LD, sitemap, /files/*.pdf
assets/*_CV_v3_1.tex ─► scripts/render_cv_pdf.py (Tectonic / pdflatex) ─► assets/CV_*.pdf ─► /files/
```

- `lib/academic-data/` holds the shared logic: TeX parsing, publication merging, profile, BibTeX, Crossref, SEO and chemical-formula formatting. It has no framework dependency and is covered by `tests/`.
- Only `index.md`, `research.md`, `publications.md` and `cv.md` become pages; other Markdown in the repository is never published.
- CV PDFs and `publications.bib` are served at stable URLs (`/files/CV_2026.pdf`, `/publications.bib`) that you can put in emails and applications.
