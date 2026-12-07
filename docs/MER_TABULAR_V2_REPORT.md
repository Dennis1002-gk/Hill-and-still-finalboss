# HS-MER Tabular V2: external candidate feature ablation

2026-12-06. Fixed 5-fold grouped evaluation using same folds for each feature set in each cohort. 83 unique normalized title+artist+album match candidates; sensitivity 189 unique title+artist candidates including album disagreements. Both cohorts contain unverified recording identities; not independent samples. Artist credit parsing shares known tokens across folds, does not resolve aliases. Mean, Ridge(lambda=1), KNN5 and 100-tree random regression forest with fixed depth and leaf sizes, inherited from V1. Basic uses Spotify continuous energy and tempo only (no source genre). Rich adds danceability, loudness, speechiness, acousticness, instrumentalness, liveness, duration, categorical key. Third variant adds provider Valence as separate ablation; provider-derived estimate not independent human target. No Mode in source. Features scaled by fixed constants; no target leakage in primary inputs. No hyperparameter tuning, external test, calibrated uncertainty, deployment, or clinical claim. PMEmo ratings are clip labels; features may describe whole tracks or different recordings. V1 and V2 metrics not directly comparable because cohorts and feature definitions differ. The album-match cohort is a conservative candidate set, not gold standard. Results produced by JS execution of the same saved functions; Node CLI not separately run.

```json
{
  "album_match": {
    "n": 83,
    "artist_groups": 68,
    "fold_sizes": [
      17,
      17,
      17,
      16,
      16
    ],
    "metrics": {
      "va|basic|Ridge": {
        "MAE": 0.12019706866210449,
        "RMSE": 0.1514723478308419,
        "R2": 0.2856064900701186,
        "CCC": 0.3880538497272252
      },
      "va|basic|KNN5": {
        "MAE": 0.12568729463306993,
        "RMSE": 0.15843758632133714,
        "R2": 0.2183951931971676,
        "CCC": 0.4596795545223854
      },
      "va|basic|RandomForest": {
        "MAE": 0.1294159798326846,
        "RMSE": 0.15671055918535304,
        "R2": 0.2353418761169257,
        "CCC": 0.4794028235802846
      },
      "va|basic|Mean": {
        "MAE": 0.1474634073483954,
        "RMSE": 0.18293491162018793,
        "R2": -0.04199101993226617,
        "CCC": -0.037127875753841355
      },
      "va|rich|Ridge": {
        "MAE": 0.12412639959108232,
        "RMSE": 0.1554211682312419,
        "R2": 0.2478730951545196,
        "CCC": 0.4175447133825865
      },
      "va|rich|KNN5": {
        "MAE": 0.14422782037239038,
        "RMSE": 0.181074437199801,
        "R2": -0.020904397230659066,
        "CCC": 0.14509266565920723
      },
      "va|rich|RandomForest": {
        "MAE": 0.11001310294574825,
        "RMSE": 0.13971055754991168,
        "R2": 0.3922440239174395,
        "CCC": 0.5096340165065255
      },
      "va|rich_plus_provider_valence|Ridge": {
        "MAE": 0.11988804965586969,
        "RMSE": 0.14906238705260105,
        "R2": 0.30815799009765144,
        "CCC": 0.4887044118129402
      },
      "va|rich_plus_provider_valence|KNN5": {
        "MAE": 0.13976725082146024,
        "RMSE": 0.17646088536985982,
        "R2": 0.030455618078579327,
        "CCC": 0.17355861334699063
      },
      "va|rich_plus_provider_valence|RandomForest": {
        "MAE": 0.10703617082995223,
        "RMSE": 0.13822685870243065,
        "R2": 0.4050839806892318,
        "CCC": 0.5135039972336926
      },
      "ar|basic|Ridge": {
        "MAE": 0.13090978299584888,
        "RMSE": 0.1625778520925474,
        "R2": 0.34278436443145843,
        "CCC": 0.4534382110521494
      },
      "ar|basic|KNN5": {
        "MAE": 0.1342524644030554,
        "RMSE": 0.172899916242131,
        "R2": 0.2566819315181694,
        "CCC": 0.48774694211813463
      },
      "ar|basic|RandomForest": {
        "MAE": 0.13835087614818117,
        "RMSE": 0.17376896013164334,
        "R2": 0.24919089891881285,
        "CCC": 0.5025172881041926
      },
      "ar|basic|Mean": {
        "MAE": 0.16852115814930044,
        "RMSE": 0.20749324315277642,
        "R2": -0.07051570156091924,
        "CCC": -0.062140925421104436
      },
      "ar|rich|Ridge": {
        "MAE": 0.1308052957773371,
        "RMSE": 0.16345893043152016,
        "R2": 0.3356416013211707,
        "CCC": 0.5321208652677232
      },
      "ar|rich|KNN5": {
        "MAE": 0.15977820372397597,
        "RMSE": 0.19876517042782332,
        "R2": 0.017651254769174618,
        "CCC": 0.19624695553759927
      },
      "ar|rich|RandomForest": {
        "MAE": 0.12813474980247644,
        "RMSE": 0.15896523482017882,
        "R2": 0.37166762742899206,
        "CCC": 0.514951862800082
      },
      "ar|rich_plus_provider_valence|Ridge": {
        "MAE": 0.1258008895505837,
        "RMSE": 0.16127335946359764,
        "R2": 0.35328878930799645,
        "CCC": 0.5523466426706634
      },
      "ar|rich_plus_provider_valence|KNN5": {
        "MAE": 0.15579956188388921,
        "RMSE": 0.19469854621243976,
        "R2": 0.057436666449590223,
        "CCC": 0.21637142344034194
      },
      "ar|rich_plus_provider_valence|RandomForest": {
        "MAE": 0.12783303001529803,
        "RMSE": 0.1586136141095524,
        "R2": 0.3744442135054513,
        "CCC": 0.5068910284146608
      }
    }
  },
  "all_unique": {
    "n": 189,
    "artist_groups": 140,
    "fold_sizes": [
      38,
      38,
      38,
      38,
      37
    ],
    "metrics": {
      "va|basic|Ridge": {
        "MAE": 0.11328178958325759,
        "RMSE": 0.14254569233107156,
        "R2": 0.2631970868579694,
        "CCC": 0.398735114793758
      },
      "va|basic|KNN5": {
        "MAE": 0.12441558441558193,
        "RMSE": 0.15683862126384254,
        "R2": 0.10803221224486448,
        "CCC": 0.3984041043367968
      },
      "va|basic|RandomForest": {
        "MAE": 0.11991625002225023,
        "RMSE": 0.15074988733966074,
        "R2": 0.17594323033597625,
        "CCC": 0.4082587981503422
      },
      "va|basic|Mean": {
        "MAE": 0.13320865268353252,
        "RMSE": 0.16656119461737035,
        "R2": -0.005983350658013142,
        "CCC": -0.005311280445484311
      },
      "va|rich|Ridge": {
        "MAE": 0.10814630391317548,
        "RMSE": 0.13486524804488606,
        "R2": 0.34045679561270115,
        "CCC": 0.4912953422572152
      },
      "va|rich|KNN5": {
        "MAE": 0.12595358345357985,
        "RMSE": 0.1615081216371432,
        "R2": 0.05412908471286848,
        "CCC": 0.22149138992061873
      },
      "va|rich|RandomForest": {
        "MAE": 0.109229443371613,
        "RMSE": 0.13595489973844463,
        "R2": 0.3297561049913761,
        "CCC": 0.436198904755009
      },
      "va|rich_plus_provider_valence|Ridge": {
        "MAE": 0.0998547673803975,
        "RMSE": 0.12796209428666236,
        "R2": 0.4062469990526404,
        "CCC": 0.5682390918063753
      },
      "va|rich_plus_provider_valence|KNN5": {
        "MAE": 0.12217291967291741,
        "RMSE": 0.15563747555968205,
        "R2": 0.12164213412922531,
        "CCC": 0.3058064931404762
      },
      "va|rich_plus_provider_valence|RandomForest": {
        "MAE": 0.10590269018205795,
        "RMSE": 0.13170935755776184,
        "R2": 0.3709626953555437,
        "CCC": 0.482679467155708
      },
      "ar|basic|Ridge": {
        "MAE": 0.11782925046183457,
        "RMSE": 0.14523355076647262,
        "R2": 0.40320870206361514,
        "CCC": 0.5409542412183702
      },
      "ar|basic|KNN5": {
        "MAE": 0.12549783549783278,
        "RMSE": 0.15705501770631786,
        "R2": 0.30210159901919265,
        "CCC": 0.522654402777306
      },
      "ar|basic|RandomForest": {
        "MAE": 0.12406576955200001,
        "RMSE": 0.15421589770744626,
        "R2": 0.32710567804651824,
        "CCC": 0.5283806819409897
      },
      "ar|basic|Mean": {
        "MAE": 0.15040790420931346,
        "RMSE": 0.1887432754202815,
        "R2": -0.007932725243129601,
        "CCC": -0.0070477352222751265
      },
      "ar|rich|Ridge": {
        "MAE": 0.11735690064301606,
        "RMSE": 0.1434045966582214,
        "R2": 0.4181450735961313,
        "CCC": 0.5853915391427003
      },
      "ar|rich|KNN5": {
        "MAE": 0.13618446368445922,
        "RMSE": 0.17618885624106415,
        "R2": 0.12169482099663087,
        "CCC": 0.281895189369955
      },
      "ar|rich|RandomForest": {
        "MAE": 0.11759529046369921,
        "RMSE": 0.1444606724161734,
        "R2": 0.40954359891966197,
        "CCC": 0.5316274661882758
      },
      "ar|rich_plus_provider_valence|Ridge": {
        "MAE": 0.11617914416489493,
        "RMSE": 0.1427719953822405,
        "R2": 0.4232672289001994,
        "CCC": 0.5949223694384409
      },
      "ar|rich_plus_provider_valence|KNN5": {
        "MAE": 0.13897907647907096,
        "RMSE": 0.17654966482843457,
        "R2": 0.1180938607567723,
        "CCC": 0.27252803795514685
      },
      "ar|rich_plus_provider_valence|RandomForest": {
        "MAE": 0.11666147412552179,
        "RMSE": 0.14225275457014772,
        "R2": 0.42745458566811856,
        "CCC": 0.5493778602428818
      }
    }
  }
}
```

Input blob: 59a1a9712fc6054cf4c6b0ad8e0b761bb8b4076e. V1 helper source blob: d3f940c1a05cf7099ceb571266e4a4c6c2630d6a. See MER_PMEMO_SPOTIFY_CROSSMATCH.md for source provenance. Reproduce: `node scripts/mer-tabular-v2.js /tmp/mer-v2.json`. Saved out-of-fold prediction rows: 5440. Do not apply to catalog before recording linkage, feature coverage checks and independent evaluation.
