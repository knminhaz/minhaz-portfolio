# Academic Portfolio

An academic portfolio built with VitePress for Minhaz Mahmood, focused on computational electromagnetics, nanophotonics, and perovskite photovoltaics.

## Architecture

- `assets/CV_2026.tex` is the canonical authored source.
- `lib/academic-data/` contains the shared parser and publication-merging logic.
- `data/publication-overrides.json` fills in metadata that TeX does not carry cleanly, such as DOI, authorship strings, topics, and featured flags.
- `site.data/` stores generated JSON artifacts and the local Scholar snapshot.
- `.vitepress/` renders the section-based portfolio UI and consumes virtual modules generated from the same shared data layer.

## Commands

```bash
npm install
npm run dev
npm run data:build
npm run data:validate
npm run build
npm run preview
```

## Themes

The site supports both dark and light themes.

- First load follows the system color-scheme preference.
- Manual changes are persisted in `localStorage`.
- Theme colors update both the rendered UI and the browser theme-color metadata.

## Data flow

```text
assets/CV_2026.tex
  + data/publication-overrides.json
  + site.data/scholar.json
  -> lib/academic-data/build-site-data.mjs
  -> site.data/cv.json
  -> site.data/publications.json
  -> virtual:cv-data / virtual:publications-data
  -> VitePress theme components
```

## Notes

- The frontend does not depend on live Scholar scraping to build.
- `site.data/scholar.json` can be a seeded local snapshot or a manually refreshed cache.
- The homepage remains a section-scrolling portfolio shell, while `/research`, `/publications`, and `/cv` map cleanly into the same content system.
