# Source matching audit — 2026-12-06

Scope: 1,040 legacy catalog entries. The manifest is an audit, not an approved recommender dataset. All original songs are retained. No production files changed.

Sources inspected:
- vn: https://github.com/KamDaXay/vietnam-music-data/blob/main/Data%20(1).csv — 2,456 rows; blob d21b83930ed82d768dc83be69a42e47f44dece2d.
- sp: https://github.com/idoyell/spotify-audio-features-eda/blob/main/dataset.csv — 114,000 rows; blob 623114a306a820ed68a77be900643aa1f10764f8. Dataset upstream: https://huggingface.co/datasets/maharshipandya/spotify-tracks-dataset
- tidy: https://github.com/rfordatascience/tidytuesday/blob/main/data/2020/2020-01-21/spotify_songs.csv — 32,833 rows; blob ee61502c75c7e9a3c68ecf689a9604c834d02139.
- music: https://github.com/CANDRA2006/Music-Mood-Classifier/blob/main/data/raw/spotify_music.csv — 1,686 rows; blob 20af34a9382b4206874151a8390c1b3956d0b869.

Results: 727 stored IDs found with title/artist agreement in at least one source; 720 of those have usable tempo/energy/valence with no flagged same-ID disagreement and agree with the legacy values using nearest integer tempo, energy bin min(5,floor(energy*5)+1), and valence tolerance 0.0051. Seven ID matches remain flagged. 77 tracks without stored ID have one candidate ID, 83 have multiple candidate IDs, and 153 have no candidate. One of the 77 single candidates has a same-ID discrepancy. Total 887 with candidates, 153 without. Total 8 same-ID discrepancies (tempo >1 BPM or energy/valence >0.01 across rows). These thresholds are project audit rules, not universal standards. Matching used existing IDs when available, otherwise exact NFKC/lowercase Unicode title+artist keys; no fuzzy matching. Distinct IDs may represent the same recording or different releases; do not merge automatically.

Source counts include repeated rows and overlap; these are not independent measurements. Spotify-derived features are estimates, not validated listener emotion or clinical outcomes. No arousal or goal effects are validated. No new feature values are published in the manifest; licensing and applicable Spotify terms must be reviewed before integration or redistribution. See https://developer.spotify.com/policy and https://developer.spotify.com/terms. Do not use these data to train an AI model without appropriate permission. DEAM remains a separate listener-annotation reference.
