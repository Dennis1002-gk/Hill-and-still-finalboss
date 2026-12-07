# Catalog verification queue, 2026-12-07
Priority refers to evidence collection efficiency only, not readiness, track suitability or recommendation rank. No new verification claims. Historical metadata is not live playback or permission. Stored Spotify valence/energy are not listener ground truth. PMEmo links are metadata candidates; its annotated excerpts must not be applied to unrelated recordings or full songs. A lawful matching audio excerpt, verified recording identity/segment alignment, calibrated prediction or human label provenance, rights, suitability and live playback evidence are required before strict readiness changes. No audio downloaded and no automated playback. Source conflicts retained. No updates to readiness manifest or live website. Reproduce: node scripts/build-catalog-verification-queue.js /tmp/queue.csv. Input blobs: data/v3/research_readiness.csv 958cefe4e1985382f6cf09a3f519543bb5a75ba7; data/v3/source_match_manifest.csv 56d069a0ada05e4a18bc5843f566cf75ec75219f; research/HILL_AND_STILL_genre_balance_additions.csv 88ce48e6c5ee0758acf769d9555e936d41ee1a54; data/v3/mer_pmemo_spotify_candidates.csv 59a1a9712fc6054cf4c6b0ad8e0b761bb8b4076e; data/v3/catalog_playback_candidates.csv f912c62743748422bcadf57a08d4d550e10d59c4.

```json
{
  "rows": 1516,
  "unique_ids": 1516,
  "priority_counts": {
    "P1_PMEMO_ALBUM": 16,
    "P2_PMEMO_OTHER": 12,
    "P3_SOURCE_AND_VIDEO": 266,
    "P4_SOURCE_CLAIM": 902,
    "P5_CANDIDATE_REVIEW": 113,
    "P6_CONFLICT": 91,
    "P7_SOURCE_SEARCH": 116
  },
  "pmemo_linked": 30,
  "pmemo_album": 18,
  "pmemo_title_only": 12,
  "pmemo_historical_video": 19,
  "pmemo_exact_historical_video": 19,
  "strict_ready": 0
}
```
