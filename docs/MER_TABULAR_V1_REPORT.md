# HS-MER Tabular V1 exploratory benchmark

2026-12-06. Inputs pinned at 2b6440a24e3a15a90c78a4ddbd48ba5f7d924592. Actual JS models fitted in 5 artist-credit grouped folds: training mean, ridge (lambda=1), 5-nearest-neighbors, and a seeded 100-tree bagged regression forest (depth 4, min leaf 3, random feature subsets). Fixed settings, no tuning. BPM/100, (energy-1)/4, one-hot genre only. No title, artist, legacy mood/goal, Spotify valence or target labels as model inputs. Artist credit grouping recognizes common delimiters, not all aliases; no known shared parsed credit across folds. Primary uses cross-mirror candidates without flagged feature conflicts; expanded sensitivity includes metadata-review and single-mirror candidates, excludes flagged conflicts. Neither is independently verified recording identity. Unknown conflicts on staged records not resolved. PMEmo ratings pertain to chorus clips; catalog features may refer to whole tracks or different versions; labels and genres may be biased. All results exploratory. No independent external test; do not select a production model or claim clinical effects, prediction reliability across 1,516 tracks, or real participant data. No imputation or production changes. JS ran the same functions saved to script; Node CLI not separately run.

```json
{
  "catalog_rows": 1516,
  "raw_candidates": 63,
  "conflict_excluded": 4,
  "verified_recordings": 0,
  "primary": {
    "n": 32,
    "artist_groups": 29,
    "fold_sizes": [
      7,
      7,
      6,
      6,
      6
    ],
    "metrics": {
      "valence|Mean": {
        "MAE": 0.09542788461538462,
        "RMSE": 0.12209642834394917,
        "R2": -0.03004849675394694,
        "CCC": -0.026457847548394035
      },
      "valence|Ridge": {
        "MAE": 0.1022376271665756,
        "RMSE": 0.12822701874962367,
        "R2": -0.13608504571621682,
        "CCC": 0.08350334120076441
      },
      "valence|KNN5": {
        "MAE": 0.10343749999999999,
        "RMSE": 0.12926474770795013,
        "R2": -0.1545479082321184,
        "CCC": 0.02323404158151349
      },
      "valence|RandomForest": {
        "MAE": 0.09994825482687446,
        "RMSE": 0.12306928276336591,
        "R2": -0.0465285776333777,
        "CCC": 0.029620643714756287
      },
      "arousal|Mean": {
        "MAE": 0.1674699519230769,
        "RMSE": 0.2052907920737826,
        "R2": -0.13965201647132197,
        "CCC": -0.12086321901585548
      },
      "arousal|Ridge": {
        "MAE": 0.12758928652940532,
        "RMSE": 0.16555345144968592,
        "R2": 0.2588437057162687,
        "CCC": 0.42988769556153317
      },
      "arousal|KNN5": {
        "MAE": 0.13171875000000002,
        "RMSE": 0.16820165538721668,
        "R2": 0.2349428929821087,
        "CCC": 0.4281134582092173
      },
      "arousal|RandomForest": {
        "MAE": 0.12243859302088589,
        "RMSE": 0.15878241245416053,
        "R2": 0.31822964249349783,
        "CCC": 0.4378198553944744
      }
    }
  },
  "sensitivity": {
    "n": 59,
    "artist_groups": 45,
    "fold_sizes": [
      12,
      12,
      12,
      12,
      11
    ],
    "metrics": {
      "valence|Mean": {
        "MAE": 0.12331484300725143,
        "RMSE": 0.1530595721590702,
        "R2": -0.06628602430854014,
        "CCC": -0.05849205391216784
      },
      "valence|Ridge": {
        "MAE": 0.10083993082877415,
        "RMSE": 0.12910147600435984,
        "R2": 0.2413959761105996,
        "CCC": 0.3989166734941979
      },
      "valence|KNN5": {
        "MAE": 0.105489214175661,
        "RMSE": 0.13145822818869501,
        "R2": 0.2134464854613336,
        "CCC": 0.43092308038210964
      },
      "valence|RandomForest": {
        "MAE": 0.11058957550370216,
        "RMSE": 0.13809351171735984,
        "R2": 0.13204087234399486,
        "CCC": 0.24710257433757116
      },
      "arousal|Mean": {
        "MAE": 0.16155661601591215,
        "RMSE": 0.1938562667513947,
        "R2": -0.06428625529136012,
        "CCC": -0.05664857102980555
      },
      "arousal|Ridge": {
        "MAE": 0.12382246287591282,
        "RMSE": 0.1541912533450815,
        "R2": 0.32668507568133553,
        "CCC": 0.5028708391742057
      },
      "arousal|KNN5": {
        "MAE": 0.12894067796610173,
        "RMSE": 0.16513084721280566,
        "R2": 0.22775486356330532,
        "CCC": 0.46907848425025817
      },
      "arousal|RandomForest": {
        "MAE": 0.12348883455152689,
        "RMSE": 0.15514503542295358,
        "R2": 0.3183294535408503,
        "CCC": 0.46764997869683006
      }
    }
  },
  "prediction_rows": 728
}
```

Pinned input blobs:
- data/v3/pmemo_dual_mirror_va_review.csv: ed71ce93b2c5ff2da32c473d52c0159484adc7f9
- data/v3/pmemo_additional_va_candidates.csv: a960cc366304bcafd02602366f380d841e606ef2
- data/v3/library_clean_audit.csv: 70a0c9a54ad9014adb28c305257a7fb5c791dc2a
- research/HILL_AND_STILL_genre_balance_additions.csv: 88ce48e6c5ee0758acf769d9555e936d41ee1a54
- data/v3/source_match_manifest.csv: 56d069a0ada05e4a18bc5843f566cf75ec75219f

Reproduce: `node scripts/mer-tabular-v1.js /tmp/mer-v1.json`. Fold assignments and held-out predictions saved for auditing, not for serving to users. Need larger exact-recording labeled dataset, richer verified compatible features, independent group-held-out evaluation and uncertainty assessment before deployment.
