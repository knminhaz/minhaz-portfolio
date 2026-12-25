# Forensic Audit

## Verdict / method
Small academic portfolio and data pipeline. No S0/S1 found. S2 risks: publication completeness/mapping, PDF freshness, citation export, mobile reflow. Validation warns but exits 0; no regression suite/lint/typecheck. Audit PARTIAL with declared gaps. Prioritized public claims/data, generated artifacts, primary journey, accessibility and verification; source census then runtime route/viewport audit. Build withheld because it overwrites tracked outputs and user-dirty CV. No performance measurements claimed. Repository text treated as untrusted evidence; no injection attempt found.

## Findings
Full schema fields are summarized per record: severity/priority/confidence, epistemic status, type/subsystem/journey/reachability, observed/expected, evidence, impact, root cause/status, protection, cluster/spec, test coverage/status.

**AUD-01 — Unknown publication metadata becomes zero or disappears.** S2/PR2/high/OBSERVED; data correctness; active. Validator exits 0 with 8 warnings. lib/academic-data/build-site-data.mjs:274 defaults unmatched citation to 0; PublicationList hides zero. Current dirty CV assets/CV_2026.tex:160-162 has 2026 records without DOI/Scholar mapping; runtime lacks citation/abstract actions. Expected unknown distinct from true zero and release validation surfaced. Root cause supported: missing identity collapses to default, warnings nonfatal. Cluster C1, SPEC-01, DOMAIN_INVARIANT coverage, OPEN.

**AUD-02 — Stale research evidence slug silently drops papers.** S2/PR2/high/OBSERVED; data integrity; active. .vitepress/theme/data/research.ts:71-75 lists stale integrated-virus slug; :38-46 filters unresolved IDs. Runtime metric shows only remaining matches. Expected every reference resolves and validation catches stale IDs. Cause confirmed: manual mapping plus silent filter. Cluster C1, SPEC-01, DOMAIN_INVARIANT, OPEN.

**AUD-03 — PDF render failure can leave old output while build returns.** S2/PR2/medium/INFERRED latent. scripts/build-site-data.mjs:34 catches failure and returns when prior PDF exists; renderer writes final path directly. Build not run; stale current artifact is not asserted. Expected atomic generation and nonzero result for required PDF. Impact stale/partial CV can deploy. Cause supported: existing file treated as success. Cluster C2, SPEC-02, RISK coverage, OPEN.

**AUD-04 — BibTeX uses display authors/raw fields.** S2/PR2/high/INFERRED. PublicationList.vue:76-94 joins display authors and interpolates title/venue; overrides contain “et al.” and venue “Materials & Design”. Clipboard payload/parse not captured. Expected structured authors and escaped fields. Cause supported: presentation reused as serialization. Cluster C3, SPEC-03, BEHAVIOR, OPEN.

**AUD-05 — Filter selection has no programmatic state.** S2/PR3/high; DOM OBSERVED, AT impact INFERRED. PublicationList.vue:104-120; runtime aria-pressed null. Expected selected state exposed/synchronized. Cause confirmed visual-only state. Cluster C4, SPEC-04, BEHAVIOR, OPEN.

**AUD-06 — Research grid overflows at 320 CSS px.** S2/PR2/high/OBSERVED. Runtime scrollWidth 324 vs clientWidth 310; card track 300px vs 262px available. custom.css:864-866 sets minmax(300px,1fr). Expected reflow without horizontal scroll. Root confirmed. Relevant WCAG 2.2 SC 1.4.10. Cluster C4, SPEC-04, WORKFLOW, OPEN.

**AUD-07 — Typewriter updates a polite live region per character.** S2/PR3/medium/INFERRED. HeroSection.vue:297 aria-live; updates every 75ms, deletes every 38ms (:194,:205). AT not tested. Expected stable phrase announcement. Cause supported. Cluster C4, SPEC-04, STATE, OPEN.

**AUD-08 — No regression suite protects data/visitor workflows.** S2/PR3/high/OBSERVED. No test files or test/lint/type scripts found; validator and syntax check cover limited properties. Expected hermetic tests for parsing, mappings, export, PDF failure, workflows. Cause confirmed absent behavioral verification contract. Cluster C5, SPEC-05, RISK, OPEN.

**AUD-09 — implementation.md describes superseded architecture.** S2/PR3/high/OBSERVED. implementation.md:17-39,551-573 says pipeline/site data/theme features absent, contradicted by source/runtime; last material commit 0f854a1 (2026-07-03). Expected current guide or historical label. Cause confirmed no freshness ownership. Cluster C5, SPEC-05, OPEN.

**AUD-10 — Determinism claim contradicts generated timestamp.** S3/PR4/high/OBSERVED. scripts/README.md claims deterministic output; lib/academic-data/build-site-data.mjs:295 emits new Date().toISOString(). Expected accurate docs or normalized timestamp. Cause confirmed. Cluster C5, SPEC-05, BEHAVIOR, OPEN.

**AUD-11 — Public CV includes personal/reference details.** S2/PR3/medium; exposure OBSERVED, intent UNKNOWN. assets/CV_2026.tex:187-201; CVSection.vue:134-159; PDF renderer includes address/contact/references. Potential unwanted disclosure/spam/profiling. No attack path demonstrated; security class PLAUSIBLE_RISK, not vulnerability. Consent root hypothesized. Cluster C6; owner decision required; no spec until confirmed.

## Root cause clusters
C1 referential completeness and unknown-vs-zero (01/02); C2 PDF lifecycle (03); C3 structured export (04); C4 accessible responsive state (05/06/07); C5 verification/docs freshness (08/09/10); C6 disclosure policy (11).

## Domain Invariant Register
| ID | Requirement / locations | Protection | Result |
|---|---|---|---|
| INV-01 | Publication identity resolves uniquely; parser/overrides/builder | warnings, no tests | 01 |
| INV-02 | Unknown count distinct from zero; builder:274 | none | 01 |
| INV-03 | Every research ID resolves; research.ts:38-46,71-75 | none | 02 |
| INV-04 | PDF/site same source snapshot; build script | warning only | 03 |
| INV-05 | Export preserves structured fields/escaping; PublicationList:76-94 | none | 04 |
| INV-06 | Filter state accessible/synchronized; PublicationList:104-120 | runtime DOM | 05 |
| INV-07 | Reflow at 320 CSS px; custom.css:864-866 | runtime check | 06 |
| INV-08 | Decorative animation avoids noisy announcements; HeroSection | no AT tests | 07 |
| INV-09 | Sensitive CV fields disclosed by owner choice; TeX/component/PDF | intent unknown | 11 |

## Other lenses and coverage
Data: static generated artifacts, no DB/migrations; direct PDF write AUD-03. Security: no confirmed vulnerability; privacy intent unknown. Reliability: AUD-03; performance unmeasured. API/distributed: no backend/queue; Scholar/Crossref narrow static review, live errors untested. Tests: AUD-08; validator exit 0 with 8 warnings; seven JS syntax checks passed. GUI coverage in UI_UX_AUDIT. History limited, AUD-09. NOT_AUDITED/PARTIAL: fresh PDF build/render, deployment host, live remote failures, screen reader/scanner, exhaustive public assets, alternate CV comparison, full churn analysis. N/A: DB/migration/auth.

## Supplemental forensic pass — Python automation and alternate CV
Coverage correction: direct static review completed for `sync_scholar.py`, its Node/package caller, `render_cv_pdf.py`, and v3.1 TeX. Live sync/render remain unrun. Cross-source parity remains partial.

**AUD-12 — Scholar records lack fields required for autonomous bibliography management.** S2/PR2/high/OBSERVED; data completeness; active; journey: publication tracking/CV publishing. `sync_scholar.py:221-284,286-337` normalizes paper title/citations/year/Scholar URL only, without DOI, full authors, venue, volume/pages, type or author role. Expected a provenance-bearing candidate with stable identity and unknown fields kept null. Evidence: direct static function inspection; no live sync. Impact: cannot construct verified academic citations or author roles from this output alone. Root cause confirmed: profile summary is treated as bibliography. Protection: canonical CV/overrides; failed because no reconciliation contract. Cluster C7; related AUD-01/04/17; remediation SPEC-07; DOMAIN_INVARIANT coverage; OPEN.

**AUD-13 — Partial Scholar HTML can be marked fresh with zero metrics.** S2/PR2/high/INFERRED impact; parser correctness; active; journey: publication tracking. `parse_stats_table` initializes zero and defaults malformed fields to zero (`sync_scholar.py:126-152`); paper parsing defaults missing citations to zero (`:155-188`); profile normalization requires only a name before writing `syncStatus=fresh` (`:286-337`). A page retaining the profile header but losing metric selectors can therefore follow the fresh/zero path; this scenario was not dynamically reproduced. Expected completeness validation and unknown-vs-zero semantics. Cause supported: missing selectors are valid defaults; CAPTCHA/header checks do not verify data panels. Cluster C7; related AUD-01/12; SPEC-07; STATE coverage; OPEN.

**AUD-14 — Live sync can exit zero after cache fallback.** S2/PR2/high/OBSERVED; integration/reliability; active; journey: scheduled/manual sync. `sync_scholar.py:647-661` returns 0 on cache fallback unless `--fail-on-fallback`; `package.json` live command sets mode but not strict flag. Fallback payload does label `syncStatus=fallback`, but exit-code-only automation can report success. Expected machine-readable freshness and strict automation semantics. Cause confirmed: continuity fallback shares success status. Protection: warning/status and strict command; default live command remains non-strict. Cluster C7; SPEC-07; FAILURE/RISK coverage; OPEN. Live failure not induced.

**AUD-15 — Scholar output/cache writes are direct and sequential.** S2/PR3/high/OBSERVED; persistence; active; journey: sync. `write_json` writes destination directly (`sync_scholar.py:92-98`); `write_success` writes output, then cache (`:555-558`). Crash between writes may leave truncated JSON or two generations. Expected recoverable last-good snapshot. Static evidence; no crash injection. Cause supported: no atomic promotion/generation contract; JSON parsing on next read cannot restore old data. Cluster C8; SPEC-07; FAILURE_BOUNDARY coverage; OPEN.

**AUD-16 — Fixed Scholar collection limits are not marked incomplete.** S3/PR3/high/OBSERVED mechanism; future impact inferred; active. HTML URL uses `pagesize=100` (`sync_scholar.py:108-109`); scholarly lookup/fill use `publication_limit=200`, sorted by citations (`:210-215`); no truncation flag. Current profile has 11 records, so current loss is not shown. Expected complete inventory or explicit truncation. Cluster C7; SPEC-07; RISK coverage; OPEN.

**AUD-17 — Alternate academic CV is detached from the active PDF/site pipeline.** S2/PR2/high/OBSERVED; data parity/architecture; ORPHAN from repo build workflow (manual TeX compile remains possible); journey: CV publishing. Package/build uses `CV_2026.tex` → generated JSON → ReportLab; `render_cv_pdf.py:310-363` reads JSON, not TeX. v3.1 is unreferenced by package/scripts (reference search) and carries independent profile, research, publications and referees (TeX `:1-5,73-124,140-148`). Expected one declared source or enforced parity. Impact: v3.1 edits do not affect generated site/PDF. Root cause confirmed: parallel authoring/render paths without selection/parity contract. README naming CV_2026.tex is partial protection; no parity check exists. Cluster C8; related AUD-03/12; SPEC-08; WORKFLOW/DOMAIN_INVARIANT coverage; OPEN. PDF build not run.

### Added Domain Invariants
| ID | Required property | Implementation / failure | Protection | Result |
|---|---|---|---|---|
| INV-10 | Candidate records preserve stable identity/provenance; missing fields stay unknown. | Scholar normalizers omit DOI/authors/venue/type. | No quality gate. | AUD-12 |
| INV-11 | Fresh status requires complete parsed response. | Missing metrics default zero; header alone permits fresh. | CAPTCHA/header checks only. | AUD-13 |
| INV-12 | Cache/output are one recoverable generation. | Direct sequential writes. | Next-read JSON parser only. | AUD-15 |
| INV-13 | Site and PDF use one declared source snapshot. | CV_2026 pipeline vs unregistered v3.1. | README only; no parity test. | AUD-17 |

**AUD-18 — Portfolio visual grammar weakens academic identity.** S2/PR2/medium; OBSERVED user-reported impression and recurring runtime grammar; visual/product identity; active; journey: home/research evaluation. User says the GUI resembles a common AI-generated webpage; this is not a claim about code authorship. Runtime and `.vitepress/theme/custom.css:572-693,892-1061` show animated hero, pulsing badge/glow, rounded cards, five gradient/grid research panels, status pills and metric chips; panels are CSS, not attributed research figures. Expected evidence-first display of question, method, result and publications. Impact: generic marketing-card impression can weaken scholarly credibility and obscure actual evidence. Root cause supported: portfolio template applied without academic evidence-first design contract. Protection: topic colors/captions/links, but panels remain decorative. Cluster C9; related AUD-02/06; SPEC-06; WORKFLOW coverage; OPEN. No audience study.


### AUD-17 revision — PDF target clarified
The earlier requirement that website and PDF share a single source is withdrawn as overbroad. The user requires the downloadable PDF to match `Minhaz_Mahmood_Academic_CV_v3_1.tex` and its paired TeX-generated reference. The active renderer reads generated JSON, not that TeX. Expected: v3.1 content and page design reproduced by TeX compilation or a verified ReportLab equivalent. The untracked PDF is present; metadata reports 3 pages and pdfTeX-1.40.26, but does not prove exact source revision. Root cause remains supported; SPEC-08 is revised. Local TeX engine not found on PATH; no page comparison was run.

### INV-13 revision
PDF must match the declared v3.1 TeX reference; the website source may remain separate. ReportLab currently reads generated JSON, and no PDF fidelity check exists (AUD-17).
