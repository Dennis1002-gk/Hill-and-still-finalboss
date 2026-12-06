# Codex task 02 — Full catalog playback data matching (no paid API)
2026-12-06. Pull library-v3-clean-audit. Keep PR #10 playback engineering separate; use a new branch for catalog processing. No merge to main or production changes.

Inputs:
- data/v3/library_clean_audit.csv (1040 served legacy entries)
- research/HILL_AND_STILL_genre_balance_additions.csv (476 staged candidates)
- data/v3/source_match_manifest.csv, expanded_153_review.csv, full_catalog_popularity_audit.csv
- data/playback-links.js (727 historical Spotify IDs, 26 historical YouTube IDs)
- data/v3/youtube_candidate_batch_02.csv, batch_03.csv, batch_04.csv (historical candidates, not live verified)
- public source: https://github.com/connoraking/Spotify-YouTube-Multiavariate-Analysis/blob/main/Spotify_Youtube.csv (resolve actual branch if needed); original Kaggle dataset https://www.kaggle.com/datasets/salvatorerastelli/spotify-and-youtube . Review applicable source licenses and provider terms before reuse.

Tasks:
1. Obtain public dataset through supported download if accessible. Parse full CSV with a real CSV parser supporting multiline quoted descriptions; do not use physical-line slicing. Only retain necessary metadata, not lyrics/descriptions. Record exact source, revision, row counts, and errors.
2. Match all 1516 candidates using exact stored Spotify ID first, then normalized title + artist with explicit version checks. Preserve ambiguity; no invented IDs, no conflating remixes/live/cover recordings. Compare official video/channel evidence and source flags. Reconcile prior batches and identify duplicates.
3. Produce a candidate manifest with HS_ID, catalog, title, artist, Spotify ID, YouTube ID, source, match basis, version conflict, historical views, confidence, and live embeddability status. Separate historical matches from independently verified IDs, unknowns and conflicts. Report unique track counts, not number of rows.
4. Use only permitted official mechanisms and public data; no paid API, no credential extraction, no bypassing rate limits or access restrictions. If live playback/identity cannot be verified, report not verified. Do not use scraping of YouTube search results as a substitute for an API. Keep explicit search links for unknown tracks. Do not claim popular videos are safe or effective emotional interventions.
5. Audit both catalog groups for duplicate recordings, missing metadata, suspect genre, conflicting sources and rights. Produce a proposed selection/replacement manifest, not silent deletions or fabricated values. Preserve 1040 current served tracks and 476 staged tracks until review.
6. Save reproducible scripts, tests, report with counts, and staged manifests on new branch; open draft PR to library-v3-clean-audit. Do not modify app.js/playback.js or deploy production. If sources unavailable, document blocker and complete what is possible.
ChatGPT will review source quality, catalog eligibility, research methodology, and proposed selection. No need to ask owner about ordinary engineering decisions.
