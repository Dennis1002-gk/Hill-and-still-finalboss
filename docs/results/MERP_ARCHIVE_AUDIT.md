# MERP archived cross-corpus result audit — 2026-12-07
Status: exploratory cross-corpus evidence for earlier HS-MER models; NOT external validation of the 520-feature Extra Trees/LightGBM models.

Retrieved project Library archives HS_MER_MERP_Results.zip, HS_MER_V9_MERP_Results.zip and HS_MER_Unified_MERP.zip, plus annotations_filtered.parquet. Recalculated aggregate MAE from stored prediction CSVs in Python, grouping by song and checking all three alignment assumptions 15.5/16/16.5 seconds. Maximum absolute discrepancy against archived MAE reports: 6.94e-17. No fresh audio inference, training or alignment optimization. No audio or individual rater information committed.

Archive SHA256:
- HS_MER_MERP_Results.zip: ca27634b508e6f467968fe030cd9f7b3061ff522bfcaad88b949b0e912f13c71
- HS_MER_V9_MERP_Results.zip: b6d4053af99d6b0d3c1598ae81c26d42172b7979fbde128f165da283117f7f26
- HS_MER_Unified_MERP.zip: bd8d3d289a78482db2714d6ef4aee7668bf4ea6657b4201c77fd87c0ec253604

## Recalculated central alignment (assumed 16s)
50 distinct non-anchor song IDs in archived audio audit; static 149 excerpts from 43 songs, dynamic 3463 adjacent pairs from 50 songs. Ratings normalized to 0–1. Song-macro MAE (lower better).

| Static model | Valence | Arousal |
|---|---:|---:|
| PMEmo Ridge | .126362 | .173019 |
| DEAM Ridge | .123515 | .094354 |
| Pooled Ridge | .125478 | .092180 |
| Pooled training-mean baseline | .093251 | .113498 |
| V7 | .116169 | .097155 |

Pooled Ridge reduces arousal MAE by 18.78% vs its own training-mean baseline, but increases valence error. V7 valence segment R² -0.7366; pooled Ridge arousal segment R² 0.3607. V9 delta arousal MAE .00897264 vs zero-change .00929070; valence .00850437 vs zero .00850607. Archived V9 confidence interval for valence improvement crosses zero. No robust valence improvement.

## Limitations and next gate
MERP dataset card https://huggingface.co/datasets/amaai-lab/MERP documents 54 tracks including four DEAM anchors, 10 Hz annotation collection, per-rater rescaling, CC licenses. Archived alignment assumes 2 Hz arrays with 16s origin; conversion provenance unresolved. Prior MERP findings informed later development; this is not an untouched prospective final test. Non-anchor recording/artist overlap and per-track license not comprehensively verified. Do not compare normalized 0–1 errors directly with 1–9 DEAM scores. No clinical outcome claims.

Current 520-feature model packages verified locally: DEAM release CSV SHA matches publisher; both packages match exact 520 column names and order. Recomputed Extra Trees V1 held-out 362-row MAE .65617129/.66195406, R² .48771033/.58784709. External V1/V2 test still blocked: no verified compatible MERP 520-feature table or exact extraction reproduction, raw WAVs not mounted, openSMILE absent and network DNS failed in this runtime. Do not substitute prior 139-feature Ridge/HS-MER scores. Require original DEAM feature config and calibration against matching source audio, licensed MERP recordings, verified alignment and overlap; then apply frozen models without fitting on external labels. Prefer a new untouched corpus for final prospective evaluation.
