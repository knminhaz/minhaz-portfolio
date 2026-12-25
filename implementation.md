# Implementation Plan: Academic Portfolio Remediation and Expansion

> Historical audit-era plan. It predates the remediation implementation and does not describe current behavior. Use [REMEDIATION_SPEC.md](REMEDIATION_SPEC.md) for requirements and [scripts/README.md](scripts/README.md) for current pipeline commands.

## Purpose

This document turns the current forensic audit into an execution plan. The goal is not only to fix obvious defects, but to make the portfolio reliable as a scientific communication site, maintainable as the CV and publications evolve, and extensible for future features such as a light theme, richer research storytelling, and automated publication updates.

## Scope

- Frontend application under `.vitepress/`
- Content source `CV_2026.tex`
- Route shells `index.md`, `research.md`, `publications.md`, `cv.md`
- Deployment config under `.github/`, `netlify.toml`, `vercel.json`
- Data pipeline scripts under `scripts/`

## Forensic Findings

### P1. The production site and the scripts pipeline are disconnected

The current frontend is powered by:

- `virtual:cv-data` from `.vitepress/plugins/cvParser.ts`
- hardcoded publication records in `.vitepress/theme/data/publications.ts`

The `scripts/` pipeline writes to:

- `site.data/cv.json`
- `site.data/scholar.json`
- `site.data/publications.json`

However:

- `site.data/` does not exist
- `data/publication-overrides.json` does not exist
- `combined_scripts.txt` does not exist
- no runtime code imports `site.data/*.json`
- `package.json` exposes no pipeline commands for these scripts

Impact:

- the scripts look important but currently do not affect the deployed site
- publication and citation data can silently drift
- future edits to `scripts/` can create a false sense of automation

### P1. There are still multiple conflicting sources of truth

The same academic facts are represented in multiple places:

- `CV_2026.tex`
- `.vitepress/plugins/cvParser.ts`
- `.vitepress/theme/data/publications.ts`
- `scripts/extract-cv.mjs`
- `scripts/merge-publications.mjs`
- section copy inside Vue components

This creates structural risk:

- a publication can be correct in the site but wrong in the TeX source
- a script can generate JSON that the UI never consumes
- metrics in the hero, publications, and CV can diverge

A concrete example is venue inconsistency. `CV_2026.tex` currently contains `Interactions` for entries that appear as `Hyperfine Interactions` in `.vitepress/theme/data/publications.ts`. That means the source material and the rendered portfolio can disagree even before any automation runs.

### P1. The theme system is dark-only and not built on semantic theming primitives

`custom.css` defines a dark palette directly in `:root` and the rest of the site consumes those tokens as if they were universal. There is no:

- `light` token set
- theme toggle
- persisted theme preference
- `prefers-color-scheme` integration
- dynamic `<meta name="theme-color">` update

Impact:

- the current design cannot safely support a light mode by token swap alone
- component contrast and elevation logic are coupled to dark backgrounds
- adding a light theme later will be more expensive unless the token model is corrected first

### P2. The TeX parser logic is duplicated in two independent implementations

There are now two TeX parsing tracks:

- `.vitepress/plugins/cvParser.ts`
- `scripts/extract-cv.mjs`

Both parse the same source with different heuristics, different output schemas, and different assumptions. `extract-cv.mjs` still contains brittle hardcoded values for socials, certifications, and reference metadata.

Impact:

- parser bugs will be fixed twice or fixed in only one place
- generated JSON can disagree with the live VitePress virtual module
- maintenance cost rises every time the TeX structure changes

### P2. The Scholar sync script is operationally fragile

`scripts/sync_scholar.py` is useful as a recovery-oriented scraper, but it is not production-safe in its current form:

- it scrapes Google Scholar directly with `requests`
- it escalates to Selenium browser scraping
- it hardcodes a default author profile
- it uses the same file path for output and cache
- it depends on optional local packages in `.python_packages`
- its final fallback expects `combined_scripts.txt`, which is not present

Impact:

- unreliable automation
- hidden environment dependencies
- brittle behavior across machines and CI
- high chance of cache or fallback confusion

### P2. The site architecture still behaves like a custom SPA shell on top of VitePress

The route shells are present, but `Layout.vue` renders the custom sections directly and does not use normal page content. `ScrollContainer.vue` then maps routes to scroll positions.

Impact:

- the architecture is intentional but unconventional
- VitePress is currently being used mainly as a static shell and build system
- future additions like long-form research pages, case studies, notes, or blog posts will be awkward unless the content model is clarified

This is not an immediate bug, but it should be a deliberate architectural choice rather than an accidental hybrid.

### P2. The publications experience is interactive but not provenance-driven

`PublicationList.vue` is polished, but it still relies on static in-repo data for:

- citation counts
- categories
- highlight status
- author strings

Abstracts are fetched client-side from Crossref on demand. That is acceptable for a small site, but it means:

- first-party metadata is not traceable to a generated data artifact
- no sync timestamp is exposed to the viewer
- no validation ensures DOI, publisher URL, and year consistency

### P3. Accessibility and navigation still need hardening

The site is already better than before, but the interaction model still carries risk:

- nested scrolling remains present
- section snap behavior is still strong enough to be annoying on some devices
- canvas animation is gated for reduced motion, but not for page visibility or inactive tabs
- there is no explicit skip link or alternate non-scroll navigation mode

### P3. There are dead or underused assets and content opportunities

The following assets exist but are not currently wired into the visible experience:

- `public/research-project-1.png`
- `public/research-project-2.png`
- `public/research-project-3.png`
- `public/hero-graphic.svg`

This suggests the research section is still underdeveloped compared with the available content.

### P3. Repository messaging still contains encoding and documentation debt

Some repository-facing text still contains mojibake, especially in:

- `README.md`
- `package.json`
- CSS comments

This is lower severity than broken UI copy, but it still degrades maintainability and professionalism.

## Architectural Decision

### Recommended direction

Keep `CV_2026.tex` as the canonical human-authored source for CV and publication metadata, but move all extraction, enrichment, validation, and site consumption through a single generated data layer.

Recommended model:

1. `CV_2026.tex` is the authoritative academic source.
2. A single shared parser library extracts normalized CV data.
3. Optional enrichment scripts add Scholar metrics and publication overrides.
4. Generated JSON becomes the only data source consumed by the frontend.
5. The frontend never carries an independent hardcoded publication database.

This preserves your preferred editing workflow while eliminating duplication.

## Remediation Strategy

## Phase 1. Unify the data model

### Objectives

- remove duplicate parsing logic
- eliminate conflicting publication sources
- make every visible fact traceable to a single source chain

### Work

1. Create a shared parser module, for example:
   - `lib/cv/parseCvTex.ts`

2. Refactor both:
   - `.vitepress/plugins/cvParser.ts`
   - `scripts/extract-cv.mjs`

   so they call the same parser library instead of maintaining separate logic.

3. Define a stable generated schema, for example:
   - `site.data/cv.json`
   - `site.data/publications.json`
   - `site.data/scholar.json`

4. Replace `.vitepress/theme/data/publications.ts` with one of these approaches:
   - preferred: consume generated JSON directly at build time
   - acceptable fallback: generate a TypeScript module from the JSON as part of the build

5. Move derived metrics into generated data:
   - total publications
   - journal vs preprint counts
   - total citations
   - h-index
   - i10-index

6. Add schema validation for generated files.

### Deliverables

- one parser implementation
- one publication dataset
- one metrics dataset
- no hardcoded publication inventory inside Vue components

## Phase 2. Repair and formalize the scripts pipeline

### Objectives

- make `scripts/` actually usable
- remove hidden assumptions
- separate data acquisition from data normalization

### Work

1. Add missing pipeline directories and tracked templates:
   - `site.data/`
   - `data/publication-overrides.json`

2. Add clear script entrypoints in `package.json`:
   - `data:extract-cv`
   - `data:sync-scholar`
   - `data:merge-publications`
   - `data:build`
   - `data:validate`

3. Split `sync_scholar.py` into explicit modes:
   - `import` mode from saved HTML or JSON
   - `live` mode for manual local refresh only
   - `fallback` mode using cached data

4. Stop using the same file for both cache and output. Use:
   - `site.data/scholar.cache.json`
   - `site.data/scholar.json`

5. Remove hardcoded scholar and identity defaults from script internals where possible. Keep them in:
   - environment variables
   - a tracked config file
   - a documented override layer

6. Replace the `combined_scripts.txt` fallback with an explicit documented import artifact if you still need offline recovery.

7. Add script-level validation checks:
   - missing DOI
   - missing venue
   - year mismatch between TeX and override
   - duplicate titles after normalization
   - missing publisher URLs

### Deliverables

- reproducible local data pipeline
- explicit inputs and outputs
- validation failures instead of silent drift

## Phase 3. Introduce a real theme system with light mode

### Objectives

- support both dark and light themes without visual regressions
- preserve the site identity instead of doing a naive inversion

### Recommended visual direction

Use a two-theme scientific editorial system:

- Dark theme:
  - deep graphite background
  - electric blue primary accent
  - muted gold secondary accent
  - glass/elevated panels for metrics and publication controls

- Light theme:
  - warm paper or chalk background, not pure white
  - navy primary accent
  - restrained amber secondary accent
  - softer border system with more visible card shadow separation

This keeps the portfolio feeling intentional and research-oriented in both themes.

### Work

1. Replace direct dark tokens in `:root` with semantic tokens, for example:
   - `--color-bg-canvas`
   - `--color-bg-surface`
   - `--color-bg-elevated`
   - `--color-text-primary`
   - `--color-text-secondary`
   - `--color-border-strong`
   - `--color-accent-primary`
   - `--color-accent-secondary`

2. Define theme scopes:
   - `:root[data-theme='dark']`
   - `:root[data-theme='light']`

3. Add a theme toggle in the sidebar and mobile navigation.

4. Persist user preference in `localStorage`.

5. Respect system preference on first load using `prefers-color-scheme`.

6. Update `<meta name="theme-color">` dynamically per theme.

7. Audit contrast in:
   - nav active state
   - badge styles
   - publication controls
   - stat cards
   - focus rings
   - sidebar footer links

### Deliverables

- dark theme
- light theme
- preference persistence
- system theme detection

## Phase 4. Strengthen information architecture

### Objectives

- make the hybrid VitePress plus section-scroll model intentional
- prepare the site for future growth

### Recommended direction

Adopt a hybrid model:

- homepage remains the cinematic section-scrolling portfolio
- `/research`, `/publications`, and `/cv` become canonical route entries
- those routes may reuse the same components, but should be able to stand alone semantically

### Work

1. Decide whether `Layout.vue` should:
   - remain a full custom shell
   - or render different route-specific content states

2. If the section-scroll homepage remains:
   - keep it on `/`
   - make subroutes capable of landing directly on their relevant section content without depending on scroll state

3. Add a small route-aware page intro pattern so each route has unique semantic context and social preview value.

4. Document the architecture in `README.md`.

### Deliverables

- explicit SPA/MPA hybrid strategy
- route semantics that scale

## Phase 5. Improve publications and research storytelling

### Objectives

- make the portfolio feel like a research program, not just a CV wrapper
- expose stronger experimental and computational narrative

### Work

1. Use the existing research images in `public/` inside the research section.

2. Convert the research cards into structured project records with fields such as:
   - title
   - problem
   - method stack
   - key result
   - status
   - image
   - linked publications

3. Add a selected publication spotlight block:
   - newest paper
   - most cited paper
   - editor's pick or featured work

4. Add provenance indicators to publications:
   - last synced date
   - source type
   - citation source

5. Cache Crossref abstract results into generated data for high-value papers so the UX does not rely only on client fetches.

### Intelligent feature recommendations

These are the highest-value additions after the core remediation:

1. Citation trend chart using yearly Scholar data from `sync_scholar.py`.
2. Research case-study pages for 2 to 3 flagship projects.
3. BibTeX copy button for each publication.
4. DOI health checker that flags dead or redirected publisher links during validation.
5. Optional generated CV PDF download once a LaTeX toolchain is available.

## Phase 6. Accessibility, performance, and interaction hardening

### Objectives

- reduce friction across devices
- make the experience robust for keyboard and assistive users

### Work

1. Relax section snapping from `mandatory` to `proximity`, or disable it on smaller screens.

2. Reduce nested scrolling where possible.

3. Pause hero animation when:
   - page visibility is hidden
   - tab is inactive
   - reduced motion is enabled

4. Add:
   - skip-to-content link
   - clearer focus management
   - non-animated fallback behavior for all key transitions

5. Audit mobile bottom navigation spacing and safe-area handling in both themes.

### Deliverables

- smoother navigation
- lower motion overhead
- stronger accessibility baseline

## Phase 7. Repository and deployment hygiene

### Objectives

- make maintenance safer
- ensure regressions are caught before deploy

### Work

1. Clean all remaining mojibake in:
   - `README.md`
   - `package.json`
   - comments in CSS and scripts

2. Add CI checks for:
   - build
   - parser smoke test
   - generated data validation
   - broken internal links
   - duplicate publication title detection

3. Add a `scripts/README.md` documenting:
   - purpose of each script
   - required dependencies
   - local-only vs CI-safe commands
   - expected inputs and outputs

4. Align deployment behavior across GitHub Pages, Netlify, and Vercel so rewrites do not mask missing route semantics.

### Deliverables

- cleaner repo
- documented pipeline
- CI-backed quality gates

## Recommended Implementation Order

1. Data unification and shared parser extraction.
2. Script pipeline repair and generated data schema.
3. Frontend refactor to consume generated publication data.
4. Theme token rewrite and light mode rollout.
5. Research/publication UX enhancements.
6. Accessibility and performance hardening.
7. Documentation and CI completion.

## Suggested File-Level Modifications

### Core data and parser

- Create `lib/cv/parseCvTex.ts`
- Refactor `.vitepress/plugins/cvParser.ts`
- Refactor `scripts/extract-cv.mjs`
- Refactor `scripts/merge-publications.mjs`
- Refactor `scripts/sync-scholar.mjs`
- Refactor `scripts/sync_scholar.py`

### Frontend data consumption

- Replace `.vitepress/theme/data/publications.ts`
- Update `.vitepress/theme/components/PublicationList.vue`
- Update `.vitepress/theme/components/CitationMetrics.vue`
- Update `.vitepress/theme/sections/HeroSection.vue`
- Update `.vitepress/theme/sections/CVSection.vue`

### Theme system

- Rewrite `.vitepress/theme/custom.css`
- Update `.vitepress/theme/Layout.vue`
- Update `.vitepress/theme/components/Sidebar.vue`
- Add a theme composable such as `.vitepress/theme/composables/useTheme.ts`
- Update `.vitepress/config.mts` for dynamic theme-color support

### Documentation and validation

- Update `README.md`
- Add `scripts/README.md`
- Add `data/publication-overrides.json`
- Add `site.data/.gitkeep` or tracked generated fixtures

## Non-Goals

The following should not be attempted in the first remediation pass:

- live Scholar scraping inside CI
- adding many new pages before the data model is stabilized
- replacing VitePress unless the hybrid architecture becomes unmanageable
- introducing a database or external CMS

## Success Criteria

The remediation is complete when all of the following are true:

1. `CV_2026.tex` is the canonical authored source.
2. The frontend consumes one generated publication dataset, not a hardcoded duplicate.
3. The scripts pipeline has explicit inputs, outputs, and validation.
4. Dark and light themes both exist and meet contrast and usability expectations.
5. Research assets and publication metadata are integrated into the visible UX.
6. CI can detect parser, data, and content regressions before deployment.

## Immediate Next Build

The next implementation sprint should focus on this exact subset:

1. Extract shared TeX parsing into a reusable module.
2. Create `site.data/` and `data/publication-overrides.json`.
3. Wire the frontend to generated publication JSON instead of `.vitepress/theme/data/publications.ts`.
4. Rewrite theme tokens to support both dark and light scopes.
5. Add a persisted theme toggle and dynamic theme-color handling.

That sequence gives the highest leverage and removes the most structural risk before any cosmetic expansion.
