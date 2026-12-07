# HILL AND STILL
Find Your Own Rhythm — personalized music discovery and school research prototype.

## Current state (2026-12-07)
This cleanup branch is based on the research preview at `0da243b76a8ffb4a0b147e60ad6818ef46056025`. It is not a production release.
- Open `index.html` via a static HTTP server for ordinary local discovery. No sign-in or research registration is required for ordinary listening.
- `research-study.html` is the separate voluntary research flow; live intake remains disabled pending secure setup and release review.
- `research-pilot.html` is synthetic QA only. Never use its outputs as human data.
- Listening catalog: 1,524 entries with mapped providers (not universal full playback verification). Research recommendation pool: frozen 1,040 entries, V2 rules. Do not conflate the two, or pool historical 300/600/1040 versions.
- DEAM emotion models and discovery experiments are separate, not integrated into the V2 research algorithm.

## Repository map
| Path | Purpose |
| --- | --- |
| index.html, app.js, style.css, playback.js, assets/ | Current web preview |
| ai/recommender.js | Frozen V2 scoring and A/B/C/D rules |
| data/sounds.js | Versioned research recommendation pool |
| data/listening-catalog.js | Generated V3 listening catalog |
| data/playback-links.js | Provider mapping evidence used by the player |
| data/v3/ | Provenance, candidate records and reproducible catalog inputs |
| research/, api/ | Research protocol, QA and gated server intake |
| scripts/, tests/ | Reproduction and validation |
| docs/RESEARCH_PILOT.md | Consolidated study release checklist and intake handoff |
| docs/archive/DEVELOPMENT_HISTORY.md | Historical task briefs and V2.2 documentation |
| data/LIBRARY_HISTORY.md | Historical library versions and limitations |
| PROJECT_PROGRESS.md | Dated shared handoff; latest cross-branch updates on feature-completion branch |

## Run and check
For local static preview: `python -m http.server 8000`, then open localhost:8000.
For catalog generation: `python scripts/build_listening_catalog.py`.
Relevant tests: `node tests/recommender.test.js`, `node tests/full-library-audit.test.js`, `node --test tests/research-pilot.test.js`, `python -m unittest discover -s tests`. A static HTTP server does not run the serverless intake API.

## Active work and evidence
- [Work catalog PR #14](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/14)
- [Recording audit PR #15](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/15)
- [DEAM and discovery PR #16](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/16)
- [Research pilot PR #17](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/17)
- [Shared progress](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/codex/feature-completion-v3/PROJECT_PROGRESS.md)
- [V3 data guide](data/v3/README.md) (historical audit details)
- [Algorithm V2 specification](docs/ALGORITHM_SPEC_V2.md)
- [V3 feature evidence](docs/V3_FEATURE_COMPLETION_REPORT.md)

Preserve provenance and rights restrictions. Do not treat missing or inferred features as verified measurements. Keep all human research data private, never commit participant records or invitations or secrets. No claim of clinical efficacy. No merge to main without owner approval.
