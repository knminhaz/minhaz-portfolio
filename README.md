# Academic Portfolio — Minhaz Mahmood

A static academic website (VitePress + Vue) for a doctoral / postdoctoral researcher in functional oxide thin films, photovoltaics and computational photonics. Content comes from the CV TeX source and a few small JSON files, so updating the site means editing data, not code.

- **About**: research statement, interest chips, availability note, copy-email button, stat tiles (publications, first-author papers, citations, h-index, i10), "Selected publications" cards, news and doctoral thesis
- **Research**: theme cards with a generated schematic (or your own figure), paper and citation counts, method chips and an expandable question → approach → contribution panel with the supporting papers; ongoing work and an optional "Methods and tools" block
- **Publications**: searchable and filterable by topic, type and first authorship, grouped by year with your name in bold and animated filter changes. Each entry has Crossref abstracts, DOI and a **Cite** dialog (APA 7, IEEE, BibTeX, one-click copy), plus a whole-list `.bib` download. A citations-per-year chart appears once Scholar provides per-year data
- **CV**: Education and Experience as a vertical timeline, awards, skills, optional Talks / Teaching / Service blocks, and downloadable PDFs compiled from TeX
- **Built in**: Ctrl/Cmd+K (or `/`) quick search across sections, themes and papers; accessible mobile menu; reading-progress bar; back-to-top button; subtle scroll-in motion that switches off under `prefers-reduced-motion`; light and dark themes; print styles; keyboard and screen-reader support; SEO (JSON-LD, sitemap, canonical URLs, social preview image)

## Everyday updates

**On Windows, double-click `portfolio.bat`** for a menu of the common jobs, or run it from a terminal with a command:

| Command | What it does |
|---|---|
| `portfolio sync` | Syncs citations from Google Scholar in a visible Chrome window (solve a CAPTCHA there yourself if one appears), rebuilds the site data, then offers to commit, push and wait for the deploy |
| `portfolio addpub` | Asks for a DOI and topics, shows a dry run from Crossref, then adds the paper |
| `portfolio preview` | Live preview at http://localhost:5173 |
| `portfolio check` | Node and Python tests plus data validation |
| `portfolio build` | Production build with the GitHub Pages base path |
| `portfolio publish` | Runs the checks, shows what will be committed (CV PDFs only if you say so), asks for a message, pushes and waits for the deploy |
| `portfolio status` | Git status, recent commits, and the latest deploy with live-page checks |
| `portfolio doctor` / `portfolio og` | Setup diagnosis / regenerate the social preview image |

Nothing is committed or pushed without a Y/N confirmation. The same steps by hand:

| You want to… | Edit | Then |
|---|---|---|
| Change role after the viva / start a postdoc | `data/profile.json` → `"careerStage": "phd-graduate"` or `"postdoc"`; update `affiliation`, `researchStatement`, `availability`, `contact.email` | `npm run og-image` |
| Add a new paper | `npm run pub:add -- <DOI> --topics "Topic A, Topic B"` (fills overrides + CV TeX from Crossref) | link it in `data/research.json` if relevant |
| Complete author lists that end in "et al." | `npm run pub:authors` (add `-- --dry-run` to preview); check names afterwards, Crossref sometimes splits them wrongly | — |
| Show journal quartile badges | check `data/journal-rankings.json` against scimagojr.com, then set `"approved": true` (hidden until then). JCR impact factors sit in the same file under `"jcr"` with their own `"approved"` switch | — |
| Post news | add `{ "date": "2027-02", "text": "...", "url": "..." }` to `data/news.json` | — |
| Edit research themes | `data/research.json` (optional `summary`, `diagram`, `figure`: see below) | — |
| Add talks, teaching, peer review or a methods list | `data/talks.json`, `data/teaching.json`, `data/service.json`, `data/methods.json` (see [Optional sections](#optional-sections)) | — |
| Update the CV PDFs | edit the TeX files in `assets/` listed under `cvDocuments` in `data/profile.json` | push: CI recompiles them |
| Refresh citation counts | nothing: a weekly GitHub Action syncs Google Scholar. Or run `npm run data:sync-scholar` locally | — |
| Show/hide phone, address, personal details, referees | `data/profile.json` → `privacy` | — |

Then check and publish:

```bash
npm run check      # tests + data validation
git add -A && git commit -m "Update portfolio" && git push   # the site redeploys automatically
```

## Optional sections

Four data files drive optional blocks. Each ships as an empty array `[]`, and a block stays hidden until its file has at least one complete entry. `npm run data:validate` reports missing required fields, bad URLs and unknown talk types. Entries are sorted newest first (anything dated "Present" goes to the top). Dates can be `YYYY`, `YYYY-MM`, `YYYY-MM-DD` or free text such as `"2024 - Present"`.

| File | Shown in | Required fields | Optional fields |
|---|---|---|---|
| `data/talks.json` | CV → Talks and conferences | `title`, `event`, `date` | `location`, `url`, `type` (`invited`, `keynote`, `oral`, `poster`, `seminar`) |
| `data/teaching.json` | CV → Teaching | `role`, `course`, `institution`, `date` | `description` |
| `data/service.json` | CV → Service and peer review | `role`, `organisation` | `date`, `description`, `url` |
| `data/methods.json` | Research → Methods and tools | `category`, `items` (list of strings) | `description` |

```json
[
  { "title": "Nb-doped BaTiO3 electron-transport layers", "event": "International Conference on Solar Energy", "date": "2026-03-12", "location": "Kuala Lumpur", "type": "oral" }
]
```

```json
[
  { "role": "Peer reviewer", "organisation": "Solar Energy (Elsevier)", "date": "2025 - Present" }
]
```

Only list activities that happened; the site never invents entries.

### Research card visuals

Each project in `data/research.json` may set:

- `"summary"`: the one-to-two-sentence card text (defaults to `contribution`).
- `"diagram"`: a generated schematic: `layers` (device stack), `nanoparticle` (core–shell plasmonics), `metasurface` (resonator array), `lattice` (perovskite octahedra), `waves` (light-trapping cones) or `pipeline` (coupled simulation).
- `"figure": { "src": "/figures/my-figure.png", "alt": "What the figure shows" }`: your own image, placed in `public/figures/`. It replaces the diagram. Use only figures you own the rights to, never a journal's published graphic.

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
npm run deploy:status       # GitHub Actions result for HEAD and live-page check (deploy:wait polls until done)
```

All data commands are described in [scripts/README.md](scripts/README.md). Deployment options and the hands-off update workflow are in [DEPLOYMENT.md](DEPLOYMENT.md).

## How it fits together

```text
assets/CV_2026.tex ─┐
data/publication-overrides.json ─┤
site.data/scholar.json (Google Scholar) ─┼─► lib/academic-data/ ─► virtual modules ─► .vitepress/theme
data/profile.json · news.json · research.json ─┤        │
data/talks · teaching · service · methods.json ─┘        │
                                                          └─► validation, BibTeX, JSON-LD, sitemap, /files/*.pdf
assets/*_CV_v3_1.tex ─► scripts/render_cv_pdf.py (Tectonic / pdflatex) ─► assets/CV_*.pdf ─► /files/
```

- `lib/academic-data/` holds the shared logic: TeX parsing, publication merging, profile, BibTeX, citation styles (`citation.mjs`), quick-search ranking (`search.mjs`), optional sections (`sections.mjs`), Crossref, SEO and chemical-formula formatting. It has no framework dependency and is covered by `tests/`.
- Only `index.md`, `research.md`, `publications.md` and `cv.md` become pages; other Markdown in the repository is never published.
- CV PDFs and `publications.bib` are served at stable URLs (`/files/CV_2026.pdf`, `/publications.bib`) that you can put in emails and applications.
