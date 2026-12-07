# HS-MER V8.1 and catalog shadow bridge

2026-12-07 (Vietnam). Shadow adapter runs outside production and does not mutate rankings, research conditions, or catalog values. It maps catalog IDs to existing stored Spotify IDs and PMEmo candidate IDs, not verified recordings. Optional V7 estimates need excerpt identity review, matching source ID, audio hash, provenance, valid intervals, no OOD flag. Even then they are preview-only. No conversion from Energy to Arousal, no clinical efficacy claim, no automatic ranking. Actual snapshot check in JS (Node CLI and browser not run):

```json
{
  "catalog": 1516,
  "unique_ids": 1516,
  "candidate_tracks": 30,
  "strict_ready": 0,
  "shadow_predictions": 0,
  "automatic_ranking_allowed": 0,
  "input_blobs": {
    "data/v3/research_readiness.csv": "958cefe4e1985382f6cf09a3f519543bb5a75ba7",
    "data/v3/source_match_manifest.csv": "56d069a0ada05e4a18bc5843f566cf75ec75219f",
    "research/HILL_AND_STILL_genre_balance_additions.csv": "88ce48e6c5ee0758acf769d9555e936d41ee1a54",
    "data/v3/mer_pmemo_spotify_candidates.csv": "59a1a9712fc6054cf4c6b0ad8e0b761bb8b4076e"
  }
}
```

Run: `node scripts/mer-shadow-bridge.js /tmp/mer-shadow.json`. The adapter exports shadowRecommend(recommender,library,user,condition,shadow) to wrap the current recommendByCondition unchanged. In-memory test used a stub to check score preservation, quiet-rest D and rejection of invalid estimate; browser integration remains pending. No audio identity or usage rights verified by this change. V8.1 local residual model uses offline within-clip feature centering; PMEmo holdout was reused retrospectively. No dynamic ranking. External third-source evaluation remains blocked until audio and annotations are obtained; MERP (https://huggingface.co/datasets/amaai-lab/MERP) is a candidate, exclude its four DEAM anchors and screen all other overlap and per-track licenses before evaluation. No production or main changes.
