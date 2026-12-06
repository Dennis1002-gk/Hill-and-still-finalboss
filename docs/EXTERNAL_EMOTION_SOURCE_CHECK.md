# External emotion source follow-up (2026-12-06)

Pinned HS snapshot 29091f1bf133c5bf18e0e795206c37452930ff61. Exact normalized title/artist token-set matching; no fuzzy matching or version stripping. GlobalMood also joined historical/supplemental video candidates, not verified recording IDs. PMEmo metadata and A_static.csv came from a third-party research mirror, not original archive. Malformed rows excluded. Arousal means and SD are for chorus excerpt, not whole recording or listener outcome; original archive and redistribution rights must be checked before use. V_static.csv is absent from this mirror. GlobalMood song metadata only; no tag scores extracted. MusAV pair evidence is full-agreement and triplet-consistent relative judgments, not absolute VA. MusAV metadata CC BY-NC-SA 4.0; cite Bogdanov et al. (2022), https://mtg.github.io/musav-dataset/. Do not merge any of these values into runtime or claim clinical effect.

```json
{
  "catalog": 1516,
  "unresolved": 116,
  "PMEmo_metadata_valid": 784,
  "PMEmo_malformed_excluded": 14,
  "PMEmo_A_static": 767,
  "PMEmo_matches": 52,
  "PMEmo_matches_with_A": 52,
  "GlobalMood_metadata": 1180,
  "GlobalMood_matches": 6,
  "GlobalMood_exact_video": 1,
  "unresolved_hits": 2,
  "MusAV_full_agreement_consistent_pairs_arousal": 519,
  "MusAV_full_agreement_consistent_pairs_valence": 381,
  "MusAV_matched_pairs": 12,
  "MusAV_tracks_with_pair_evidence": 6,
  "MusAV_pairs_both_catalog": 0
}
```

Source blobs:
- Dennis1002-gk/Hill-and-still-finalboss/data/v3/library_clean_audit.csv: `70a0c9a54ad9014adb28c305257a7fb5c791dc2a`
- Dennis1002-gk/Hill-and-still-finalboss/research/HILL_AND_STILL_genre_balance_additions.csv: `88ce48e6c5ee0758acf769d9555e936d41ee1a54`
- Dennis1002-gk/Hill-and-still-finalboss/data/v3/expanded_153_review.csv: `fd2c9fb5a3844c40bfa3eef382640c41b5119c3c`
- Dennis1002-gk/Hill-and-still-finalboss/data/v3/catalog_playback_candidates.csv: `f912c62743748422bcadf57a08d4d550e10d59c4`
- Dennis1002-gk/Hill-and-still-finalboss/data/v3/playback_supplemental_candidates.csv: `1fb6bec318129c222b3c036d0c934aadfc8230c0`
- santoshchapaneri/EDA_PMEMO_Dataset/metadata.csv: `e7042c31d0440f91a7e2f83cdaf5f6ee0c17b411`
- santoshchapaneri/EDA_PMEMO_Dataset/A_static.csv: `49f60870ad14b900a9164b9ea9080b6a18d6454d`
- harin-git/GlobalMood/Data/songmeta_GlobalMood.csv: `160b430ea0d831f7a4a737c9e43b541b37413fdd`
- MTG/musav-dataset/data/annotations/annotations.arousal.all.agreement.gt.ct.fa: `8f87bb9ee06dedc1e13a54f46457d9c9d461998e`
- MTG/musav-dataset/data/annotations/annotations.valence.all.agreement.gt.ct.fa: `9a3132f6722bff7280eed2d1149fe6e63b0bd6b0`
- Dennis1002-gk/Hill-and-still-finalboss/data/v3/va_external_source_overlap.csv: `4e75b5ff217c6a7d23ff71680d00a724f350d378`

PMEmo paper: https://doi.org/10.1145/3206025.3206037; original dataset: https://github.com/HuiZhangDB/PMEmo; mirror: https://github.com/santoshchapaneri/EDA_PMEMO_Dataset. GlobalMood: https://cms.mus.cam.ac.uk/datasets/globalmood/. No rights or playback decisions changed. No independent audio or exact ISRC check. The 116 entries were checked against these two metadata sources only, not exhaustively searched across music providers. DEAM annotations/metadata and conflict per-source numeric reconciliation remain pending.
