# PMEmo × historical Spotify feature crossmatch

2026-12-06. Read entire historical Spotify-YouTube CSV, pinned at a8657f74d5189955cff3ef662cd3231e26ee58b1. Joined PMEmo metadata and static labels from third-party mirror by musicId, then exact normalized title and artist-token match to Spotify rows. No fuzzy matching, no version stripping; exact normalized album used to narrow candidates when available. Multiple Spotify IDs remain pending. A feature conflict means differing numeric complete feature vectors for the same ID across the historical source. Complete-vector ranges checked; no averaging, no fabrication. All matches are unverified recording candidates: clip vs whole-track features, artist aliases, editions, label provenance and licensing remain unresolved. Spotify Valence is a provider-generated feature, not the human PMEmo label; exclude from primary model, optionally test separate feature ablation. Mode absent from this source. No runtime changes.

```json
{
  "source_rows": 20718,
  "spotify_unique_ids": 18862,
  "spotify_ids_feature_conflict": 0,
  "pmemo_metadata": 794,
  "pmemo_labels": 767,
  "summary": {
    "NO_TITLE_CREDIT_MATCH": 576,
    "MULTIPLE_ID_REVIEW": 2,
    "FEATURE_MISSING_OR_CONFLICT": 0,
    "UNIQUE_ALBUM_MATCH": 83,
    "UNIQUE_TITLE_CREDIT_ONLY": 106,
    "NO_VALID_LABEL": 27
  },
  "all_candidate_rows": 193,
  "unique_training_candidates": 189,
  "unique_training_candidates_in_hs": 30,
  "album_match_in_hs": 18,
  "unique_candidate_spotify_ids": 189
}
```

Sources (blob hashes):
- Silicon23/Music-Emotion-Model/PMEmo2019/metadata.csv: d4e8dbe06936e8bae253803c9c313d6491e9c372
- Silicon23/Music-Emotion-Model/PMEmo2019/annotations/static_annotations.csv: 95d03e96aeb4c2c5325936f3c7a0b37c17d6a8c3
- connoraking/Spotify-YouTube-Multiavariate-Analysis/Spotify_Youtube.csv: f24bb98a5d194dee3e3830bf4284f97c35046ab3
- Dennis1002-gk/Hill-and-still-finalboss/data/v3/source_match_manifest.csv: 56d069a0ada05e4a18bc5843f566cf75ec75219f
- Dennis1002-gk/Hill-and-still-finalboss/research/HILL_AND_STILL_genre_balance_additions.csv: 88ce48e6c5ee0758acf769d9555e936d41ee1a54

PMEmo original: https://github.com/HuiZhangDB/PMEmo ; paper https://doi.org/10.1145/3206025.3206037. Spotify-YouTube dataset historical snapshot: https://github.com/connoraking/Spotify-YouTube-Multiavariate-Analysis/blob/a8657f74d5189955cff3ef662cd3231e26ee58b1/Spotify_Youtube.csv. No new music audio or lyrics downloaded. Research use only pending rights review.
