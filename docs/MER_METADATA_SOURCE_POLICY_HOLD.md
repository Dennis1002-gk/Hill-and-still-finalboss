# Metadata 95 single-candidate audit and source policy hold
2026-12-07. Reconstructed all 95 singleton candidate IDs from initial and expanded audits; joined existing index evidence; independently inspected three MusicBrainz release pages (candidate evidence only). No audio features acquired; no additional ML training or inference using Spotify data. Spotify official developer policy https://developer.spotify.com/policy and terms https://developer.spotify.com/terms explicitly restrict ingestion of Spotify content into ML models. Existing metadata V0.1/V0.2 results must remain non-deployable pending explicit permission or retraining on independently permitted inputs. A dataset mirror license alone is not evidence of underlying platform permission. Preserve historical research artifacts; do not extend their use. Alternative: MusicBrainz core recording IDs CC0 https://musicbrainz.org/doc/About/Data_License and AcousticBrainz CC0 https://acousticbrainz.org/ ; API https://acousticbrainz.org/data . AcousticBrainz features and Spotify fields are not interchangeable; require new common-feature model trained from permitted audio or research features and compatible human VA labels. No assumption of coverage; no actual AcousticBrainz feature response retrieved in this turn. No catalog or production changes. Remaining 96 multiple candidates and 109 no candidate unchanged.

Input blobs: research/mer_metadata_missing_300_audit.csv f4c5e9161f6c3f386182b13c6c424ab2bc908ee0; data/v3/expanded_153_review.csv fd2c9fb5a3844c40bfa3eef382640c41b5119c3c; data/v3/expanded_153_spotify_index_checks.csv 0a9a55d5996d5b38dcc5fffe53b8e2a26668532c; scripts/mer-shadow-bridge.js 0ff1b5e6b1e9550ace7272de06be3afb30f7f789.

```json
{
  "n": 95,
  "unique_candidate_ids": 95,
  "origin": {
    "INITIAL_MATCH": 75,
    "EXPANDED_MATCH": 20
  },
  "historical_index_status": {
    "NOT_CHECKED_IN_EXPANDED_AUDIT": 75,
    "TITLE_CREDIT_MATCH": 15,
    "EDITION_REVIEW": 1,
    "PERFORMER_REVIEW": 1,
    "MISSING_CREDIT_REVIEW": 2,
    "INDEX_TITLE_UNAVAILABLE": 1
  },
  "new_release_evidence": 3,
  "verified_recordings": 0,
  "permitted_features_acquired": 0,
  "eligible": 0
}
```
