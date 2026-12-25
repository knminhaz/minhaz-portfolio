# Product and Architecture

## Product model
Personal academic portfolio for employers, collaborators, students and visitors evaluating a researcher. Owner maintains CV and metadata. Primary job: assess research and verify publications. Secondary: filter papers, inspect research evidence, view/download CV, follow links. Outputs: static pages, publication metadata, CV PDF. Main state at risk is public CV data and generated artifacts. Incorrect records/metrics misrepresent qualifications; personal/reference details pose a disclosure risk with intent unresolved (AUD-11). No accounts/backend. Domain: bibliographic/profile data, not a physics solver. Static Node/VitePress site; config mentions GitHub Pages/Netlify/Vercel, actual host unknown. External systems: optional Google Scholar Python sync, client-side Crossref. Low-volume usage inferred, not measured. Accessibility expected; no conformance claim.

## Primary journey traces
1. Visitor: URL → Home → Research/Publications → filter/evidence → CV/download. Routes/filters observed; 320px overflow observed.
2. Owner publish: `assets/CV_2026.tex` + metadata → shared parser/builder → generated website JSON; independently, `assets/Minhaz_Mahmood_Academic_CV_v3_1.tex` → TeX compiler → validated temporary PDF → atomic `assets/CV_2026.pdf` replacement → VitePress output/deploy. The dirty website CV and supplied v3.1 TeX/PDF are preserved.
3. Abstract: publication action → Crossref fetch when DOI exists → abstract/error. Live failure not exercised.
4. Scholar refresh: Python sync uses cache/remote data; inspected statically only.

## Architecture
Entry/config: package.json, .vitepress/config.mts. Plugin `.vitepress/plugins/siteData.ts` reads CV/overrides/Scholar inputs and supplies virtual modules. Data helpers: `lib/academic-data/parse-cv-tex.mjs` and builder; `data/publication-overrides.json`; `site.data/scholar.json`. `scripts/build-site-data.mjs` validates before generated data writes, then invokes `scripts/render_cv_pdf.py` with explicit v3.1 source and existing output path. Renderer uses TeX in isolated temp output and atomically promotes only a valid PDF; compiler failure is fatal and preserves old PDF. UI: `.vitepress/theme/**`; research mapping in `theme/data/research.ts`. Optional integrations: `scripts/sync_scholar.py` and client-side Crossref. No DB, migration, auth or tenant boundary.

Config precedence: package command/config → CLI/env options → path resolver defaults → TeX/JSON values. VitePress consumes source inputs, not generated JSON. Public contracts: routes, PDF name/path, publication fields/categories, generated JSON shape, override keys, CV conventions; no versioned API.

Required expertise: bibliography identity and reconciliation, LaTeX parsing, static-site release lifecycle, PDF generation, browser accessibility/reflow and privacy-by-publication. Invariants in FORENSIC_AUDIT.md.

## Supplemental pipeline reconstruction — Python and alternate CV
`data:sync-scholar` invokes `scripts/sync-scholar.mjs`, which launches `scripts/sync_scholar.py`. Auto mode prefers an explicit import, then `scholarly`, paginated direct Scholar HTML, optional interactive browser, then last-good cache fallback. Live sync validates the Google Scholar host/profile ID, required metric structure and publications table, distinguishes unknown citation counts from zero, bounds collection at 1,000 records and fails non-zero on fallback/incomplete results. Atomic snapshots carry schema/generation metadata. Scholarly records retain candidate DOI, authors, venue, volume and page fields with a source marker where available; HTML-only records keep these fields unavailable. Scholar is a candidate source for citation tracking; it does not rewrite canonical CV or author metadata. CAPTCHA pages are reported and not bypassed.

The website continues to derive its data from the dirty user-authored `assets/CV_2026.tex`. The PDF renderer now compiles `assets/Minhaz_Mahmood_Academic_CV_v3_1.tex` directly, preserving its ordering, academic sections, DOI links, typography and pagination. The public download route/name remains `assets/CV_2026.pdf`. These sources intentionally serve different surfaces under the user clarification; no source file or provided reference PDF is overwritten.


## Clarified target
The user requires `sync_scholar.py` to sync from the configured Google Scholar profile and the generated CV PDF to reproduce `Minhaz_Mahmood_Academic_CV_v3_1.tex` as closely as possible. Direct TeX compilation is the fidelity path. A fresh temporary Tectonic PDF has three pages; extracted text similarity against the supplied three-page PDF was 0.90, 0.90 and 0.99 by page. Runtime browser comparison and actual live Scholar synchronization are handled as explicit closure gates in `ENGINEERING_STATE.md`.

### Current interface update

Home now presents a static academic profile and stable bibliography metrics. Research entries put question, approach, contribution and linked paper evidence first; the fake gradient/grid “figure” cards are removed from rendered markup. Null citation values and missing authors display as unavailable. Publication filter controls expose `aria-pressed`, and clipboard denial exposes selectable BibTeX. Responsive/runtime verification remains a closure gate.
