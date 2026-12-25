# UI / UX Audit

VISUAL_AUDIT_STATUS: RUNTIME

## Coverage note
VitePress dev server launched. Home, Research, Publications, CV and journey Home → Research → filter → CV inspected at 1440x900, 390x844, 320x800. Preprint filter empty state displayed; All restored 11 records. No screen-reader, keyboard-only end-to-end, zoom, high-contrast or reduced-motion test. Scanner NOT_RUN_WITH_REASON: tool unavailable (no axe/Lighthouse/Pa11y found). Source-only review cannot detect all accessibility defects. Production host not inspected.

| Screen/state | Evidence |
|---|---|
| Home settled | Runtime; 11 publications/87 citations/4 projects agree across visible surfaces. Mid-animation mismatch rejected. |
| Research | Runtime; 320px overflow observed. |
| Publications All/Preprints/reset | Runtime; 11 records, empty state and reset verified. |
| CV | Runtime; personal fields and PDF link visible. |
| Crossref failure/loading | Static only; not forced. |
| AT/focus/theme/zoom/contrast/motion | Not audited. |

AUD-06 OBSERVED: scrollWidth 324/clientWidth 310 at 320px; 300px grid minimum exceeds 262px available; horizontal scroll/cropping (SPEC-04). AUD-05 DOM OBSERVED, AT consequence INFERRED: filter buttons lack aria-pressed (SPEC-04). AUD-07 INFERRED: per-character typewriter mutations in polite live region may cause noisy announcements; no AT run (SPEC-04). AUD-11 exposure observed, intent unresolved.

No other visual finding accepted without demonstrated consequence. Tested desktop composition and filters functioned. Formal WCAG conformance not claimed; relevant reflow criterion WCAG 2.2 SC 1.4.10.

## Supplemental academic-design review
The user reports that the GUI looks like a common AI-generated webpage. Runtime review and source support the concern about its recurring template grammar; that does not establish AI authorship. CSS has a glowing/pulsing hero, repeated rounded cards and pill labels, plus five gradient/grid “figure” panels that contain no actual research figure or plot. Published/progress status and compact metrics repeat across the research cards. This displaces research questions, methods, results and citation provenance. See AUD-18 and SPEC-06.

### UIQ-01 — Evidence-light template grammar weakens academic credibility
S2/PR2, medium confidence; OBSERVED for visual pattern and user report; active; home/research journey. Runtime desktop/mobile plus `.vitepress/theme/custom.css:572-693,892-1061` and `theme/data/research.ts`. No audience study. Expected academic visitors can identify research themes and inspect concrete methods/results/publications. Remediation: SPEC-06.

| Component | Current pattern | Consequence | Direction |
|---|---|---|---|
| Hero | Typewriter, pulsing badge, glow portrait | Generic personal-brand effect competes with research identity | Static scholarly role/profile and persistent links |
| Research visual | CSS gradient/grid panel with generic caption | Decorative treatment conveys no evidence | Attributed figure/diagram or explicitly conceptual illustration |
| Research card | Status pill, three metric chips, rounded card | Marketing dashboard language dominates | Question → method → result → linked publication |
| Publications | Filters and compact cards | Provenance secondary | Consistent venue/year/DOI/authorship context |
| Typography/surface | Serif/sans plus blur/glow/shadows | Mixed cues reduce editorial coherence | One restrained academic type and citation hierarchy |

These patterns are not inherently wrong; the finding is that repeated generic decoration substitutes for research-specific evidence and harms differentiation/trust.


## CV visual reference clarification
The user identifies `assets/Minhaz_Mahmood_Academic_CV_v3_1.tex` and its paired TeX-generated PDF as the downloadable CV target. Its 11 pt TeX Gyre Pagella, navy uppercase ruled headings, centered 22 pt name, DOI-linked papers and page footer are the PDF's academic design reference; this does not require copying the document layout into the website. The PDF exists and is three pages; no page-by-page visual comparison was performed.
