# HS-MER Metadata V0.1 — feasibility study
2026-12-07. Predicts PMEmo perceived music valence/arousal labels for candidate chorus recordings from Spotify-derived metadata (full-track proxies). Not predicting listener emotional change. Source blob 59a1a9712fc6054cf4c6b0ad8e0b761bb8b4076e. Only unique album matches, no feature conflicts, finite/range-valid features, unique PMEmo and Spotify IDs. No recording identity verification, source excerpt vs full track mismatch, possible artist aliases, very small nonrepresentative sample. Five grouped folds, grouping normalized credits and identifiable collaborator tokens, no split-token overlap; train-only scaling; fixed ridge alpha 10; no hyperparameter search. Configurations: 9 features excluding Spotify Valence, reduced 4 features excluding Spotify Valence, 10 features including Spotify Valence. Raw Spotify Valence/Energy proxy is comparison only (not equivalent to human labels). Train mean baseline. All models evaluated on same held-out folds; exploratory, not independent external validation; no calibrated intervals or OOD model, no production imputation. No new audio download or website change. Reproduce: node scripts/mer-metadata-pilot.js /tmp/metadata-pilot.json. Actual JS execution in tool runtime. Results:

```json
{
  "source_rows": 193,
  "album_candidates": 83,
  "eligible": 83,
  "artist_groups": 68,
  "fold_sizes": [
    17,
    17,
    17,
    16,
    16
  ],
  "recording_verified": 0,
  "ridge_alpha": 10,
  "metrics": {
    "pmemo_valence": {
      "mean_baseline": {
        "mae": 0.1474634073483954,
        "rmse": 0.18293491162018793,
        "fold_mae": [
          0.13574582725651868,
          0.15464876033057492,
          0.11553637984118982,
          0.1625,
          0.17116477272725003
        ]
      },
      "raw_proxy": {
        "mae": 0.2112860898137952,
        "rmse": 0.25911513125182767,
        "fold_mae": [
          0.17078877005347057,
          0.21808823529411764,
          0.26702941176470585,
          0.21356249999999996,
          0.18558352272724998
        ]
      },
      "no_source_valence": {
        "mae": 0.11716726901033264,
        "rmse": 0.15301342279526772,
        "fold_mae": [
          0.11340841234067527,
          0.10658634546034239,
          0.10040209774521527,
          0.11515607500215395,
          0.152227473971074
        ]
      },
      "reduced_no_source_valence": {
        "mae": 0.11794880953245179,
        "rmse": 0.15169928348174397,
        "fold_mae": [
          0.11987211944266102,
          0.12387236575589927,
          0.10382373728991169,
          0.10442849490523884,
          0.1381397181503536
        ]
      },
      "with_source_valence": {
        "mae": 0.11148069317272145,
        "rmse": 0.14916168541336786,
        "fold_mae": [
          0.11096721544387839,
          0.09435943585220381,
          0.10312677662296788,
          0.10049988226570383,
          0.1500744464037982
        ]
      }
    },
    "pmemo_arousal": {
      "mean_baseline": {
        "mae": 0.16852115814930044,
        "rmse": 0.20749324315277642,
        "fold_mae": [
          0.15368659860636893,
          0.18604460379192606,
          0.14105898557769248,
          0.1979202001356829,
          0.16544373303932652
        ]
      },
      "raw_proxy": {
        "mae": 0.12285377875136144,
        "rmse": 0.15173297769424132,
        "fold_mae": [
          0.12395454545452944,
          0.08752941176470587,
          0.1409117647058824,
          0.1503125,
          0.11257102272724999
        ]
      },
      "no_source_valence": {
        "mae": 0.11984240244559574,
        "rmse": 0.15176955549682175,
        "fold_mae": [
          0.09922294798681638,
          0.09014842217819252,
          0.13036513642965666,
          0.1537166791883272,
          0.12824574524136856
        ]
      },
      "reduced_no_source_valence": {
        "mae": 0.12417325579300136,
        "rmse": 0.15722866660516596,
        "fold_mae": [
          0.11458911688336774,
          0.08933372564619228,
          0.13658687483285306,
          0.15625619149160871,
          0.12610099823702198
        ]
      },
      "with_source_valence": {
        "mae": 0.11956212974899987,
        "rmse": 0.15093148233227288,
        "fold_mae": [
          0.10244677100940502,
          0.09536730548263994,
          0.12624037806781813,
          0.150837511255478,
          0.12508317884760436
        ]
      }
    }
  }
}
```
