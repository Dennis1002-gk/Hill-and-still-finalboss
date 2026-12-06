# PMEmo dual-mirror and partial DEAM check

2026-12-06. Read full PMEmo metadata and static labels from a second third-party repository; compared earlier candidates by source-specific musicId and compared title/artist independently. PMEmo values refer to chorus clips. Agreement across mirrors does not constitute independent annotation or verified audio identity. DEAM metadata and static annotations are a partial mirror, not the complete official dataset; no extrapolation to unseen records. Official archives were not accessible from the execution environment; prior DEAM uploads were not found in the available file search. All source labels remain candidate-only. No rights, clinical outcomes, or playback decisions changed.

```json
{
  "catalog": 1516,
  "prior_PMEmo": 52,
  "pm_metadata": 794,
  "pm_annotations": 767,
  "malformed_rows": [
    0,
    0,
    0,
    0,
    0,
    0,
    0
  ],
  "prior_valid_pairs": 52,
  "prior_A_agrees": 52,
  "prior_A_disagrees": 0,
  "prior_metadata_agrees": 34,
  "prior_both_agree": 34,
  "new_PMEmo_unique_tracks": 11,
  "new_PMEmo_rows": 11,
  "DEAM_metadata": 744,
  "DEAM_annotations": 744,
  "DEAM_matches": 0,
  "DEAM_metadata_label_overlap": 744
}
```

Source blobs:
- Dennis1002-gk/Hill-and-still-finalboss/data/v3/library_clean_audit.csv: `70a0c9a54ad9014adb28c305257a7fb5c791dc2a`
- Dennis1002-gk/Hill-and-still-finalboss/research/HILL_AND_STILL_genre_balance_additions.csv: `88ce48e6c5ee0758acf769d9555e936d41ee1a54`
- Dennis1002-gk/Hill-and-still-finalboss/data/v3/external_emotion_source_candidates.csv: `79edfa4929ecdc32437a82e4cbb9cf12386dbb00`
- Silicon23/Music-Emotion-Model/PMEmo2019/metadata.csv: `d4e8dbe06936e8bae253803c9c313d6491e9c372`
- Silicon23/Music-Emotion-Model/PMEmo2019/annotations/static_annotations.csv: `95d03e96aeb4c2c5325936f3c7a0b37c17d6a8c3`
- ty-martz/audiologic/data/annotations/songs_info.csv: `f338ceb783692c68249292bc91e272981dc12289`
- ty-martz/audiologic/data/annotations/static_annotations.csv: `581cbdc4800809444557733aa32f3459097f5a10`

Official sources: https://github.com/HuiZhangDB/PMEmo ; https://doi.org/10.1145/3206025.3206037 ; https://cvml.unige.ch/databases/DEAM/ . Next: obtain official PMEmo metadata and static_annotations.csv, and DEAM metadata and song-level labels. Compare exact recording/segment, rights, label scope, uncertainty. Do not average conflicting labels or normalize using observed extrema.
