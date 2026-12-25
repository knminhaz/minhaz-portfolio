# Engineering State — SPEC_ONLY

## Authority / repository
OS CODEBASE_ENGINEERING_OS_FLAGSHIP_v6.md v6.0 FLAGSHIP_CANDIDATE verified before repo inspection; injection defense active. A0/A1/A2 authorized; no source/migration/destructive edits. Root F:\Python_Programs\academic-portfolio; master; HEAD 8814cff1bbfaf5b08edf8405f2fd9055cf437480 (mobile UI); no remote. Preserved pre-existing dirty state: modified assets/CV_2026.tex; untracked .audit-tmp/, OS/primer docs, alternate CV TeX files, assets/overleaf.tex. No prior state artifact.

Product: static VitePress/Vue academic portfolio/CV, data builder, optional Scholar sync, Crossref lookup and PDF output. Domain is bibliographic/profile data, not multiphysics. P2 PASS_WITH_CAVEATS: canonical production host unknown.

## Task graph / role handoffs
Census → product/journeys → architecture/invariants → forensic roles → root cause/specs → same-agent adversarial review → coverage reconciliation. Roles 0–7 and 9–15 active; Role 8 narrow (Scholar/Crossref, no backend); GUI roles 10–12 active. No database/migration/auth subsystem (N/A). Role 0: preserve dirty CV. Role 1: host unresolved. Role 2: TeX/JSON sources feed shared builder and VitePress virtual modules. Role 3: publication identity, references, unknown-vs-zero invariants. Roles 4–9 findings AUD-01–08, no S0/S1. GUI: runtime 1440x900, 390x844, 320x800; overflow at 320. Role 13 docs stale. Role 14 limited history. Role 15 specs; adversarial pass rejected initial mid-animation metric discrepancy after settled 11/87/4 agreed.

## Coverage ledger
| Area | State | Limit |
|---|---|---|
| .vitepress config/plugins | AUDITED_STATIC_AND_RUNTIME | host unverified |
| .vitepress/theme/** | AUDITED_STATIC_AND_RUNTIME | primary routes/viewports; no AT |
| lib/academic-data/**, scripts/** | AUDITED_STATIC | validator + JS syntax; no build |
| data/** | AUDITED_STATIC | compared with current dirty CV/runtime |
| site.data/** | PARTIALLY_AUDITED | generated outputs not regenerated |
| assets/CV_2026.tex and alternate TeX | PARTIALLY_AUDITED | dirty CV read as-is; alternates not fully compared |
| assets/CV_2026.pdf | NOT_AUDITED | no fresh render/text inspection |
| public/** | PARTIALLY_AUDITED | references searched, no exhaustive URL audit |
| docs/package/deploy configs | AUDITED_STATIC | target host unknown |
| Git history | PARTIALLY_AUDITED | selected docs/HEAD only |
| tests/CI | AUDITED_STATIC | none found |
| Scholar/Crossref | PARTIALLY_AUDITED | static only, no live failure exercise |

Scale small first-party app (~7,184 lines incl. lockfile). Node/npm, VitePress/Vue, Python. No test/lint/type scripts.

## Baseline
node scripts/validate-data.mjs: exit 0, 8 warnings (stale override, DOI/metadata and CV/Scholar mismatches). node --check on seven first-party .mjs: pass. Build NOT_RUN_WITH_REASON: overwrites tracked generated JSON and assets/CV_2026.pdf while CV is user-dirty; no isolated worktree. Tests/lint/typecheck NOT_RUN_WITH_REASON: no commands/suite. VitePress runtime launched after sandbox EPERM, then stopped. PDF compare NOT_RUN_WITH_REASON: no fresh build; pdftotext unavailable.

## Handoff
AUDIT STATUS: PARTIAL; COVERAGE STATE: COMPLETE_WITH_DECLARED_GAPS; QUALIFICATION: N/A SPEC_ONLY; ADVERSARIAL REVIEW: same-agent, not independent. Open: canonical host, isolated PDF/site build and render, disclosure intent, screen-reader/a11y scan, full alternate-CV/assets/history audit, live integration errors. Next: implement specs in isolated branch, verify; independent human review recommended (no S0/S1).

## Coverage revision — Python and alternate CV
Direct static review now completed for `scripts/sync_scholar.py`, `scripts/render_cv_pdf.py`, their Node/package callers, and `assets/Minhaz_Mahmood_Academic_CV_v3_1.tex`. `scripts/**` is AUDITED_STATIC; live Scholar/network behavior and PDF render remain NOT_RUN_WITH_REASON. The alternate TeX is AUDITED_STATIC standalone, but parity against canonical `assets/CV_2026.tex` remains PARTIALLY_AUDITED. No package/build caller references v3.1; classify it ORPHAN from the repo workflow, not dead because manual pdfLaTeX is possible. New findings AUD-12–17 and specs SPEC-06–08 are in the other artifacts. No source/build/network sync was run.


## User clarification — required outcomes
Google Scholar is the required source for citation/publication sync. The PDF target is `assets/Minhaz_Mahmood_Academic_CV_v3_1.tex`; the user confirms its paired PDF is TeX-generated. That PDF exists, is untracked and preserved, is 215,958 bytes/3 pages, and reports pdfTeX-1.40.26. Metadata does not prove the exact source revision. `pdflatex` was not found on PATH, so regeneration and visual comparison were not run. Website and PDF need not share a source; the PDF specifically must match v3.1.
