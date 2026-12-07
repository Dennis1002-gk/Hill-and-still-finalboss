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

### 2026-12-07 — Work/Codex · `codex/full-catalog-listening`

- Added a searchable, paginated listening library under **My Music** for all 1,516 catalog entries. The recommendation pool remains the original 1,040-track preview.
- 1,224 tracks have a provider ID (1,203 Spotify, 233 YouTube, 212 both). The 476 newly exposed Spotify IDs come from the identifier already attached to each staged recording. These are historical pointers and may deliver previews or fail in a given region.
- Checked 264 unique YouTube IDs through provider oEmbed against prior audit branch `29091f1`. Of those, 238 returned metadata, 2 returned HTTP errors and 24 timed out or had transport errors. Accepted 204 additions after checking publisher, title and edition evidence, using stored Spotify pair evidence for 184 and artist/publisher review for 20. See [YouTube evidence](data/v3/listening_youtube_evidence.csv). oEmbed does not attest that a song starts or completes in a browser.
- [292 unresolved tracks](data/v3/listening_unmapped.csv) keep exact-title/artist search links. Preserve these tracks and avoid selecting a different edition to fill a gap.
- Chat handoff: use the unresolved list to independently look up official releases, starting with Vietnamese titles. Return `HS_ID`, watch link, title, publisher and version evidence in a separate audit-only PR. Continue metadata/model work on the research branch. Leave playback and generated website catalog files to Work.
- Node catalog and recommender suites and the nine existing Python tests passed. Full playback, duration and regional availability are still unverified per track.
