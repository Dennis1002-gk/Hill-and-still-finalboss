# HS-MER Metadata V0.2 — uncertainty feasibility and missing catalog audit
2026-12-07. Same 83 PMEmo album candidates as V0.1 (recording identity unverified; metadata source usage rights unresolved; no new source acquired). No independent external validation. Rotating 5 outer test folds; next fold calibration; other three train. Group-max absolute residual split conformal at nominal 90%; clipped to [0,1], fallback radius 1 if finite sample quantile unavailable. Artist grouping as V0.1. Empirical per-track coverage is descriptive, not guarantee for unseen catalogs; group exchangeability unverified. Min/max range flag is simple extrapolation screen, not calibrated OOD. No predictions deployed. Audit 300 missing Valence rows using actual legacy catalog and source match manifest; no conversion of rounded Energy 1–5 into original Energy; candidate match flags not feature verification. Source blobs: data/v3/research_readiness.csv 958cefe4e1985382f6cf09a3f519543bb5a75ba7; data/v3/source_match_manifest.csv 56d069a0ada05e4a18bc5843f566cf75ec75219f; data/sounds.js e4fdd3001f05f7849f91645464b8fac31286a8de; data/v3/mer_pmemo_spotify_candidates.csv 59a1a9712fc6054cf4c6b0ad8e0b761bb8b4076e; scripts/mer-shadow-bridge.js 0ff1b5e6b1e9550ace7272de06be3afb30f7f789; scripts/mer-metadata-pilot.js ab46d4d00263194f3dc28ec8662c41264ffdcd73. Reproduce uncertainty using node scripts/mer-metadata-uncertainty.js. No new training corpus: larger authorized feature/label sources not yet available. No live site changes.

```json
{
  "catalog_audit": {
    "missing": 300,
    "actions": {
      "DISAMBIGUATE_RECORDING": 79,
      "VERIFY_SINGLE_CANDIDATE_AND_RETRIEVE_FEATURES": 75,
      "FIND_NEW_AUTHORIZED_SOURCE": 109,
      "REVIEW_EXPANDED_MULTIPLE": 17,
      "REVIEW_EXPANDED_SINGLE": 20
    },
    "stored_4_feature_complete": 0,
    "eligible": 0
  },
  "uncertainty": {
    "n": 83,
    "artist_groups": 68,
    "nominal_coverage": 0.9,
    "metrics": {
      "pmemo_valence_no_source_valence": {
        "n": 83,
        "mae": 0.11644579686784924,
        "coverage": 0.963855421686747,
        "mean_width": 0.6573559939556077,
        "range_flags": 18,
        "inside_n": 65,
        "inside_coverage": 0.9846153846153847,
        "cal_groups_by_fold": [
          14,
          14,
          13,
          14,
          13
        ]
      },
      "pmemo_valence_reduced_no_source_valence": {
        "n": 83,
        "mae": 0.121226730878841,
        "coverage": 0.9518072289156626,
        "mean_width": 0.6641443188346111,
        "range_flags": 9,
        "inside_n": 74,
        "inside_coverage": 0.9459459459459459,
        "cal_groups_by_fold": [
          14,
          14,
          13,
          14,
          13
        ]
      },
      "pmemo_arousal_no_source_valence": {
        "n": 83,
        "mae": 0.12270862059302966,
        "coverage": 0.927710843373494,
        "mean_width": 0.5511923909079015,
        "range_flags": 18,
        "inside_n": 65,
        "inside_coverage": 0.9230769230769231,
        "cal_groups_by_fold": [
          14,
          14,
          13,
          14,
          13
        ]
      },
      "pmemo_arousal_reduced_no_source_valence": {
        "n": 83,
        "mae": 0.12387759847143731,
        "coverage": 0.9036144578313253,
        "mean_width": 0.5732044565495013,
        "range_flags": 9,
        "inside_n": 74,
        "inside_coverage": 0.8918918918918919,
        "cal_groups_by_fold": [
          14,
          14,
          13,
          14,
          13
        ]
      }
    }
  }
}
```
