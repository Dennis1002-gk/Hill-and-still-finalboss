# DEAM feature bridge — 2026-12-09

## Verified source compatibility clues, not verified extraction
- [DEAM paper](https://doi.org/10.1371/journal.pone.0173392) describes 65 descriptors and derivatives, window mean/std, 260 features per 0.5 s, 60 ms frames/10 ms hop.
- [MERP paper](https://doi.org/10.3390/s23010382) uses the MediaEval 2015 IS13 feature configuration; [MERP processing code](https://github.com/dorienh/MERP/blob/master/processing/extract_audio_feats.py) reads semicolon CSV, [pruning code](https://github.com/dorienh/MERP/blob/master/processing/feat_prune.py) cuts first 30 half-second frames for its dynamic labels. Do not apply that cut automatically to DEAM song-level features.
- [DEAM derived release](https://github.com/asher0913/deam-song-level-features) aggregates each of the 260 window features by temporal mean and std, exact 520 columns. Release checksum verified locally. Exact ddof, original extractor configuration/version, and window inclusion convention have not been established by the readme; do not assume the MERP pipeline is identical.
- MERP repository inspected: code, no raw feature CSV archive; current local runtime lacks openSMILE and WAV/MP3 corpus. No fresh audio extraction or external inference. Existing DEAM aggregated table is not a substitute for original per-window files.

## Delivered
`scripts/feature_bridge.py` validates the pinned reference release, derives 260 exact names, aggregates to ordered 520 columns, rejects missing/duplicate/unexpected/nonfinite inputs and requires explicit ddof. Anchor report compares independently produced 260-column files to the pinned DEAM table by song ID, reports numeric discrepancies and hashes; always REVIEW_REQUIRED. It does not generate catalog labels or authorize extraction rights. No fake feature values or auto-approval.

Executed local Python test with real DEAM reference header and artificial 260-column frames: exact 520-column order, 520 aggregation values, ddof=0 vs 1, reversed input order, five malformed inputs rejected. No raw anchor comparisons run. Reproduce with:
```
python scripts/test_feature_bridge.py /path/to/deam_song_level_features.csv
python scripts/feature_bridge.py /path/to/deam_song_level_features.csv --anchor DEAM_ID /path/to/frames.csv --ddof 0 --out anchor_report.json
```
Replace DEAM_ID with a real recording's numeric dataset ID. Repeat with ddof 1 only for protocol investigation on known anchor material. Require exact recording and authorized use, original unmodified reference frames, reproduced extraction config/version/window span and multiple independent anchor checks before any inference. Per-track review of rights and edition still required. No website, database, research protocol or catalog changes. No claim of new emotional accuracy or playback coverage.
