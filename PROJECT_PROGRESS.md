# HILL AND STILL — shared project progress

Updated: 2026-12-07 (Vietnam time). Coordination document for Chat and Work/Codex. Read the current branch and latest commits before starting; this file is a handoff, not a live status service.

## Agreed objective
Support listening to the exact recommended recording directly on the website, preferably in full and without requiring Premium. Preserve the emotion-target recommendation research and algorithm. This is a music discovery tool, not a medical treatment.

## Verified baseline
- Preview branch: `codex/feature-completion-v3`.
- Playback implementation: `playback.js`; source map: `data/playback-links.js`; currently loaded catalog: `data/sounds.js`.
- At the time of handoff the preview loaded 1,040 tracks; target catalog is 1,516. Reconcile actual catalog versions before claiming coverage.
- Historical source map had 727 Spotify IDs and 29 YouTube IDs after commit `05bd654e5f861d738f02c4d2ff58867ce227117f`. These are mappings, not verified playback counts.
- YouTube prioritized where mapped; Spotify fallback upon YouTube API error where Spotify is mapped; manual switching and external links remain. Spotify may be limited to preview. Ads and platform restrictions must be respected.
- Commit `7c96e3c795fe7baf1d3c4722540845d5f8803b44`: automatic fallback.
- Commit `3b6e9ca4a0500102d7522b42445cf9a919b781f5`: standalone test page.
- Test page: https://hillandstillfinalbosssiuu-ldg3mamd9-dennis1002-gk.vercel.app/playback-test.html
- User gave positive feedback on the playback/test flow; no independently recorded all-track playback validation.
- Main/production is not to be modified without explicit approval.

## Division of work
- Work/Codex: reconcile 1,516-track catalog, find and validate official/authorized YouTube/Spotify sources, playback integration and tests. Use a separate feature branch and PR. Inspect existing audit branches before repeating work.
- Chat: metadata evidence, model training/evaluation, recommendation quality and research methodology. Avoid concurrent edits to playback/catalog files owned by Work; coordinate proposed catalog schema changes via PR.
- Shared: quality review, truthful coverage, reproducible tests, documented exceptions.

## Rules
1. Use separate branches; do not overwrite another agent's commits or merge to main without approval.
2. Verify title, artist, recording/version, and source provenance. Do not invent IDs, measurements, or test outcomes. Distinguish ID match, embed availability, and actual full playback.
3. Preserve platform controls, ads, rights, and access limits. Do not download unauthorized audio or bypass restrictions.
4. Mark unresolved tracks; do not silently delete or substitute them. Do not change research scoring during playback work.
5. Use preview deployments and report exact commit, link, and test results. If live testing unavailable, mark it untested.
6. Research results must distinguish real observations from simulated or estimated data.

## Next handoff
Each agent should append a dated entry (agent, branch, commit/PR, completed work, verification, unresolved issues, next task) or add a separate dated handoff file on its own branch and link it here through a reviewed change. Read relevant branches/PRs rather than assuming this file automatically updates. No continuous inter-agent messaging is implied.

### 2026-12-07 — Listening integration handoff

- Work branch `codex/full-catalog-listening`, [draft PR #14](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/14), initial commit `5eb47db164ba7d38d5f0ae148181f6155f38ed2e`.
- [Preview](https://hillandstillfinalbosssiuu-6ql8olqr3-dennis1002-gk.vercel.app/) → **My Music** → **Thư viện nghe nhạc**. 1,516 entries, 1,224 initially mapped, with actual playback still unverified per track.
- Chat: use the [unmapped queue](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/codex/full-catalog-listening/data/v3/listening_unmapped.csv) for independent official-source verification. Put evidence in a separate audit PR and leave player/catalog files to Work. Follow the [Work log](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/codex/full-catalog-listening/docs/V3_PLAYBACK_HANDOFF.md) for the latest counts.

## Mandatory start-of-task synchronization (owner instruction, 2026-12-07)
Applies to BOTH Chat and Work/Codex on every resumed task:
1. Read this shared progress file and the latest handoff files on active branches.
2. Inspect current open PRs, relevant recent commits and actual changed files before editing; the file may lag behind actual work.
3. Identify what the other agent has completed, what is verified versus unresolved, and any overlapping ownership. Reuse existing evidence and avoid duplicate work.
4. Continue only the assigned work on a separate branch; do not overwrite or merge another agent's work without approval.
5. Before finishing, record the actual changes, verification results, blockers, branch/commit/PR links and next steps in a dated handoff. Check for concurrent updates before writing.
6. Treat GitHub as asynchronous handoff, not a live chat. Do not claim the other agent has read the update until there is evidence.

### 2026-12-07 — Chat: 32 unresolved recording audit
- Checked Work PR #14 head `8e970bf` and the 32-row unresolved queue. Created [draft PR #15](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/15) on `chat/resolve-32-recording-audit`, commit `aff0557ca47110c648dab2f5998d3cf389dbd450`.
- Audit covers all 32 dispositions: 15 credit conflicts, 7 selected classical performance candidates, 1 original/live issue, 9 MTG-Jamendo dataset replacement candidates. No candidate is counted as verified full playback; the 9 Jamendo pages could not be accessed and license/playback remain unverified. Work should review and integrate only validated sources and preserve legacy IDs, A/B/C/D and research records. No production/player/catalog/AI change; existing source coverage remains 1,484/1,516.

### 2026-12-07 — Chat: owner-requested songs
- Audited 12 distinct requested titles (duplicate Ngày Mai Em Đi collapsed) against Work's 1,516-track catalog. Four already present (S243, S406, S527, S1314); eight are new candidates, including one ambiguous Tình Cờ edition.
- Staged recording identities and provider evidence in [requested-track CSV](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/chat/resolve-32-recording-audit/data/v3/chat_requested_tracks_2026-12-07.csv), commit `2ada6b70577aff8afa874aba68419f121fd95908`, PR #15. Work: verify exact recording, IDs, embed availability and rights before integration; deduplicate again against latest catalog. Do not treat evidence URLs for unrelated tracks as source mappings. Add official YouTube candidate for existing S406 only after validation. No measured audio descriptors or full playback tests yet; no catalog or research scoring changes. Preserve A/B/C/D and use a versioned recommendation pool.

### 2026-12-07 — Chat: music taste discovery prototype
- Owner requested related and novel music suggestions from explicitly liked songs. Created [draft PR #16](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/16), branch `chat/music-taste-discovery-v1`, head `410ab2e28661def5559d0793d661c54c3732e118`. Separate evidence-gated Similar/Discover module, 19 synthetic assertions passed, documentation and Node test wrapper. No trained model or real track ranking, no UI integration, no storage/telemetry, no changes to A/B/C/D, player, catalog or production. Current strict V3 eligibility remains zero. Prior DEAM archives not found in the Library query; obtain authorized exact-recording features before training/integration. Work should continue playback independently and not incorporate discovery into research sessions.
- Owner clarified requested-song versions: Tình Cờ by SOOBIN and collaborators; Nothing's Gonna Change My Love for You by George Benson. PR #15 requested-track CSV updated at `019dffb7b610b585c7435929e39fcc08e28617a6`.

### 2026-12-07 — Chat: emotion model benchmark pipeline
- Rechecked PR #14 at `8e970bf`; no new Work commit observed. Continued PR #16, adding `scripts/train_emotion.py` at `d73f530c666a62522e4dc40a55df2850e9749aff` and `tests/test_train_emotion.py` at `b3ed4479a4fe2900e0ab488089864435236b5eac`. Python 3/scikit-learn 1.8 local test run: 5/5 synthetic tests passed (100 synthetic rows, 20 groups; no real DEAM metrics). Training-only grouped CV selects mean/Ridge/Random Forest, untouched grouped test set reports MAE/RMSE/R² for both targets. Explicit feature allowlist, target-range/duplicate/group checks, input SHA256. No fitted production model exported. Song-only split cannot guarantee artist isolation.
- Official DEAM source: https://cvml.unige.ch/databases/DEAM/ ; third-party 18.7 MB aggregated feature table candidate: https://github.com/asher0913/deam-song-level-features (review provenance, licensing, column dictionary and linkage before use). Container DNS blocked download; past DEAM uploads not present in current runtime, prior Library search returned no matches. Need authorized local feature/annotation table or source archive; no claims of completed real training. No player/catalog/ABCD changes.

### 2026-12-07 — Chat: real DEAM benchmark completed
- Owner uploaded Release 1 CSV; SHA-256 exactly matches publisher, 1,802 rows and 520 acoustic descriptors, no missing/nonfinite predictors or duplicate IDs. Four duplicate feature rows grouped with their originals (1,798 unique groups); 1,440 training and 362 holdout rows, no group overlap. Artist/near-duplicate isolation still unverified. Noncommercial research only (DEAM CC BY-NC; Aljanaki et al. 2017, DOI 10.1371/journal.pone.0173392; openSMILE Eyben et al. 2013; aggregated table asher0913/deam-song-level-features).
- PR #16: reproducible benchmark script `891a3ce45d421fceebe7fc0602b56a445ff89658`, actual observed metrics JSON `07c5540e46f1a6e6ccbf89eac83c9b95053da8ab`. Four-fold training CV selected Extra Trees (MAE 0.69149 vs mean 1.02239; Ridge alpha10 0.76612, Ridge alpha100 0.71481, RF 0.69254). Holdout valence MAE 0.65617 RMSE 0.83676 R² 0.48771; arousal MAE 0.66195 RMSE 0.83371 R² 0.58785. Fitted training-split model exported locally as research-only joblib; no raw dataset or model pushed. Benchmark does not prove emotional intervention, melody similarity, or generalization to HS tracks. Next: obtain exact, authorized compatible 520-feature vectors and validate out-of-domain; no A/B/C/D, catalog, player or production edits. Work PR #14 advanced to `fb410164d37611f2a165e61928d9cbe9c6108410`; its body had not yet updated coverage, so no new coverage claimed.

### 2026-12-07 — Chat: DEAM V2 tuning and acoustic-neighbor evaluation
- Synced Work PR #14 at `fb410164d37611f2a165e61928d9cbe9c6108410`: 1,524 listening rows with provider mappings, frozen 1,040 recommendation rows; full-duration playback and features remain unverified for all rows.
- PR #16, branch `chat/music-taste-discovery-v1`: development-only four-fold group CV (1,440 DEAM training rows, 362 previous holdout rows not used this round). LightGBM depth 5 selected: MAE valence 0.66022, arousal 0.66720, mean 0.66371 vs Extra Trees 0.69149 (4.02% reduction). Results `74198e7bedebd60b9e8d02cdf96a10a299b045a1`. Fitted research model and reproducible scripts exported locally. No new independent holdout test.
- Acoustic-neighbor evaluation `4863f41743ff7cf9527e7ec4a84694a6199d670b`: 1,440 queries x 5 neighbors, group CV; PCA32 mean perceived emotion gap 1.04025 vs random 1.41021 (26.23% lower). Not a melody or preference ground-truth test. No catalog prediction, production or A/B/C/D changes.
- Next: acquire authorized 520-feature compatible vectors for exact recordings, verify extraction protocol, and evaluate independent external audio before activating predictions. Keep new discovery outside A/B/C/D.

### 2026-12-07 — Chat: research pilot QA and intake readiness
- Synced Work PR #14 `fb41016`, existing preview disables Supabase submission; main has legacy self-paced listening and manual group selection. Read-only Supabase audit found 43 consent-flagged rows (A12 B10 C11 D10), distinct codes, all protocol/algorithm 2.0.0; B1 self-reports no listening. Provenance/consent verification still required. No DB writes or raw participant data exported.
- Created [draft PR #17](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/17), branch `chat/research-pilot-v2`, commit `aec6e7c10e225cc0edb3577d83da335a264bd907`. Standalone [QA preview](https://hillandstillfinalbosssiuu-7wos14g1x-dennis1002-gk.vercel.app/research-pilot.html) Vercel READY, 16 synthetic JS assertions passed; browser end-to-end not verified. Balanced randomized allocation CSV, fixed V2/1040 guard, 120s clock, interruption/cancel, local QA receipt; no real participant inputs, audio or network writes. Release checklist at docs/RESEARCH_PILOT_RELEASE_CHECKLIST.md. Actual data intake still requires school-approved protocol/audio, secure one-time assignment validation and separate cohort, isolated end-to-end test. Do not recruit students using QA preview. No main, existing player, catalog, algorithm or DB changes.

### 2026-12-07 — Chat: consent-once pilot intake draft
- Owner reports teacher consultation and approval; individual voluntary consent remains required. PR #17 head `5dd03e6078dd8e4644159b7290b225beda3579c4`: moved QA confirmation to start, added gated participant page `research-study.html`, client autosave on completion, server-only one-time invitation intake and isolated SQL draft. 18 mocked client assertions passed; browser/database integration not verified. No live data collection, SQL applied, secrets configured or invitations issued; historical 43 rows untouched. Teacher review of tracks, applicable assent/parental permission and privacy arrangements, database test and adult-controlled server configuration remain required before releasing recruitment link. See `docs/PILOT21_AUTOSAVE_HANDOFF.md`. No main/Work catalog/algorithm changes.

### 2026-12-07 — Chat: direct homepage access
- Synced Work PR #14 at fb41016. Updated PR #17 research branch `chat/research-pilot-v2`: index.html `9a44f16cf69d18d3ca56adfbbe5ba258566e4b23`, app.js `0da243b76a8ffb4a0b147e60ad6818ef46056025`. Homepage open directly, normal Discover defaults to C-style local recommendation with no manual arm selection, separate optional research entry, no second confirmation in free discovery. No change to actual research arm rules, My Music catalog, algorithm, DB or main. Study remains gated pending secure backend/teacher approvals and testing; do not recruit yet. Browser verification pending.

### 2026-12-07 — Chat: repository cleanup pass 1
- Reviewed 20 pre-existing branches and 17 PRs (8 open), all active PR file lists and the current research preview tree. Created separate [draft PR #18](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/18), branch `chat/repository-cleanup-v1`, commit `a295d94fabc11c28da700ecfeb285c9de89f1b05`, base `chat/research-pilot-v2` at `0da243b`.
- Consolidated 8 historical/overlapping documents into 3 files and added root README. Verified all 8 original texts retained, 82 to 78 files, 74 unchanged blobs, no exact duplicate blobs in inspected base tree. Preserved CSV source evidence (including listening_unmapped.csv consumed by builder), runtime, tests, AI, 1,524 listening/1,040 research pool and Supabase. No branch deletion/PR closure/main merge or production change. Next: review old merged branches and integrate active work only after checks; historical evidence remains essential for reproducibility.

### 2026-12-07 — Judge-facing GitHub landing page
- Owner clarified cleanup is for judging/demo. Updated README on PR #18 branch `chat/repository-cleanup-v1` at `e602d83ae4a2a1b016c2a33716c5b40e74bde67b`: Vietnamese project overview, demo link, Mermaid method flow, A/B/C/D, exact V2 weights, aggregate catalog and historical submission counts, DEAM benchmark limitations, direct evidence links and collapsible technical appendix. No individual data added. Main/default branch and website runtime unchanged; judge entry is https://github.com/Dennis1002-gk/Hill-and-still-finalboss/tree/chat/repository-cleanup-v1 . Do not present gated intake as live.

### 2026-12-07 — Chat: visual judge README revision
- Updated PR #18 `chat/repository-cleanup-v1` README at `d67e32d131c6f029a9834a7982724befc756cf37`: Vietnamese introduction, research question, five Mermaid diagrams (website flow, weighted V2 algorithm, separate catalogs, DEAM training/test, A/B/C/D), worked hypothetical example 81.5/100, dated evidence and technical appendix. Checked relative links against commit tree and arithmetic. Mermaid rendering not browser-tested. No runtime or data changes, main unchanged; research intake still closed.

### 2026-12-07 — Chat: recovered MERP archive evidence audit
- Recovered three earlier MERP result archives from Library. Recomputed stored-prediction song-macro MAEs for all 3 alignment scenarios; max discrepancy 6.94e-17. Central 16s assumption: 149 static excerpts/43 tracks, 3463 dynamic pairs/50 tracks, four named DEAM anchors excluded in prior audit. Earlier pooled Ridge arousal MAE .092180 vs mean .113498; valence .125478 vs mean .093251. V9 delta arousal .00897264 vs zero .00929070. These are earlier models, provisional alignment, reused MERP, unresolved recording overlap and license; no new inference and not final external validation. Audit at PR #16 commit `1216e95182e06d79888fd8955130f942f4bf9c4f`. Recomputed current Extra Trees DEAM holdout matching reported MAE/R², verified exact feature schema of both packages. Current external 520-feature model test remains blocked by missing compatible features/configuration, no mounted audio, openSMILE unavailable and DNS failure. No website, recommender or data collection changes.

### 2026-12-07 — Chat: adopt survey-informed weights V2.2.0
- Owner approved 21.11% state, 43.50% goal, 35.39% preference. Recounted original survey CSV (475 rows; 424 grade 10–12; semicolon multi-select; counts 99/204/166, denominator 469; independent respondent provenance not verified). On PR #18 branch `chat/repository-cleanup-v1`, commit `7a6cceaf938e6c9eb6d974263a782197b4d346aa`, changed engine to 2.2.0, only outer C scoring weights, preserved 1040-track pool, A/B/D and historic V2.0.0 branch. 21 direct JS checks, 4160 C rows compared on 4 synthetic profiles; A/B/D unchanged; C Top 5 changed in 1/4. No efficacy claim. Separate protocol hs-pilot-2.2, draft SQL and server gate HS_PILOT22_ENABLED; no SQL applied or live intake enabled. Vercel READY preview https://hillandstillfinalbosssiuu-jvx1yflyl-dennis1002-gk.vercel.app/ ; README updated to point to it. Browser/DB integration not tested, main unchanged. See docs/ALGORITHM_WEIGHTS_V22.md. Do not combine old/new trials without version separation.

### 2026-12-07 — Chat: publish judge-facing README on main
- User approved README-only publication. Main commit `81d2c9469ef0f3ab7fed4b45bd76b9319f7ee032`; five diagrams, survey-derived weights, V2.3 demo alias https://hillandstill-demo.vercel.app/, 43 historical V2.0.0 submission aggregate and limitations. All 15 relative evidence links resolved to pinned demo commit `412166d26c0b1f80b22c7fe5c02fb1add199868c`. Only README.md changed on main; runtime and DB unchanged. Demo branch preserved; intake closed. Main README explicitly distinguishes historical main code from current demo. No individual participant data published.

### 2026-12-09 — Chat: free discovery V2.4 quality improvement
- Draft PR #19, branch chat/discovery-quality-v24 commit dbd29b346abbed1ab7fe22edf58f713414d15d26, based on 412166d. Added isolated ai/discovery-v24.js and free Discover UI; research engine, dataset, SQL, main and demo alias unchanged. 72 synthetic profiles: V2.3 360 initial items, 41 nonmatching genre labels, 7 unmapped old IDs, 263 low-confidence labels. V2.4 strict 159 items, 33 empty profiles, 27 full; no off-genre/low/unmapped. With explicit expansion 360 items and 360 refresh items, zero adjacent batch duplicates; 438 JS assertions. Strict mode deliberately exposes data gaps; results do not validate emotional accuracy. No model training, metadata relabeling or new participant data collection. See docs/DISCOVERY_V24.md. Browser test pending; do not promote without review.

### 2026-12-09 — Chat: clarify free Discover interface
- PR #19 head `b2ef82bd5883d8b8b4c10b6899a95b085338d7f8`. Plain Vietnamese summary for empty, short, expanded and exhausted recommendations; optional switches hidden on full strict results; per-song reference labels and expandable technical details. Reproduced reported Ballad/uplift case with all four switch combinations, normal calm/instrumental, 26 direct JS checks. No scoring/data/research changes. Vercel READY preview https://hillandstillfinalbosssiuu-jcfzfpi9c-dennis1002-gk.vercel.app/ ; no browser interaction test. Main and demo alias unchanged.

### 2026-12-09 — Chat: Discover V2.5 optional coverage and taste feedback
- PR #19 head `192f96a21bb62da9b59240be2b0373e71eb7176a`. Same strict initial lists for all 72 synthetic profiles. Explicit provisional option adds missing-valence tracks only for positive goals with concordant legacy mood/goal and sufficient energy; all such tracks flagged incomplete, null valence unchanged; S009 blocked. Same-genre provisional coverage 310→315 items, 6→4 empty profiles, 59→60 full batches. Ballad energize 1 and uplift 3 provisional tracks. New session-only taste signals ±3 within near-score tiers; distinct goal rejection does not infer taste, rejected title/artist identities remain excluded. Filter changes no longer reset seen history. 564 direct JS assertions, positive feedback changes selection in 34/72 synthetic cases; not an emotional accuracy test. No new learned audio model, new annotation, DB writes, research change or main/demo alias update. Browser test pending. Evidence in docs/results/discovery_v25_audit.json.

### 2026-12-09 — Chat: DEAM heldout comparison and uncertainty calibration
- PR #16 head `afc5d07e2279f308f4b8551609ebb912fac9f9a7`. Retrieved trusted DEAM CSV and V1/V2 packages from Library, verified input SHA and feature schema, actually evaluated frozen models on reused 362-row test / 360 exact-vector groups. Mean MAE V1 .659063 vs V2 .630660 (4.31% reduction); V2 valence/arousal .640120/.621201. New V3 LightGBM candidate fit 1152, calibration288, group joint 90% nominal radius 1.664813, test coverage327/360; candidate MAE .641392/.626183. Intervals straddle neutral in most cases; only 10 valence and 28 arousal definite directions, 10/10 and 27/28 correct, not overall accuracy. Reused same DEAM test, artist overlap not resolved, no external guarantee. Exact scripts and report committed; model artifact retained locally, not redistributed via public repo. No catalog inference, no UI or runtime changes, no DB or research intake changes. 520-feature compatibility/rights/identity remain blockers. See docs/DEAM_VALIDATION_V3.md.
