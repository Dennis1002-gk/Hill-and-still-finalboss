# Historical recommendation-library releases

Original version notes, preserved verbatim. The 300-, 600- and 1,040-track snapshots are historical versions, not interchangeable experimental inputs. The V3 listening catalog is separate.

## Original file: `data/LIBRARY_600_NOTES.md`

[Original at pinned commit](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/0da243b76a8ffb4a0b147e60ad6818ef46056025/data/LIBRARY_600_NOTES.md)

# HILL AND STILL: 600-track draft (2026-11-26)

- Main branch retains the original 300-track library; do not merge during active data collection.
- S001–S300 unchanged. S301–S308 reproduce the reviewed sample, with SongBPM/editorial estimates as supplied (not independently re-verified here).
- S309–S405: Vietnam Music Data, https://github.com/KamDaXay/vietnam-music-data/blob/main/Data%20%281%29.csv
- S406–S600: Music Mood Classifier CSV, https://github.com/CANDRA2006/Music-Mood-Classifier/blob/main/data/raw/spotify_music.csv
- Each new dataset row retains the Spotify track ID in Source. BPM rounded from tempo; energy 1–5 = min(5, 1+floor(5*energy)); valence rounded to 3 decimals. Dataset figures are third-party values, not independently measured by the project.
- Genre/subgenre derived from artist tags (Vietnam) or playlist tags (international), not verified track genres. Mood/Goal generated from energy, valence and instrumentalness thresholds; all 300 new rows LOW confidence. No lyrics examined; no clinical claims. No full audio files included. Review age suitability, source rights and label quality before release; the datasets do not include explicit flags.
- 100 Vietnam + 200 international additions. Checked 600 unique IDs, 300 added distinct normalized titles, no new titles overlapping original by normalized base title, and all 13 fields populated in added rows. Original rows retain their previous missing valence.
- New library version recorded in discover_data JSON for the draft. Existing algorithm weights unchanged. A reference list and B/C ranking may differ because of the expanded candidate set; do not combine versions as identical conditions without accounting for this.

---

## Original file: `data/LIBRARY_1040_NOTES.md`

[Original at pinned commit](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/0da243b76a8ffb4a0b147e60ad6818ef46056025/data/LIBRARY_1040_NOTES.md)

# HILL AND STILL 1040 preview

S001–S600 unchanged; S601–S1040 add 440 tracks. Intended quotas: Pop/Ballad 70, Vietnam 55, Hip-Hop/Rap 40, Rock 35, EDM 35, R&B/Soul 25, Indie 25, K-pop 25, Latin 20, Ambient/Lo-fi 20, J-pop/Japanese contemporary 25, Country/Folk 25, Jazz/Blues 20, Classical/neo-classical 20. Quotas are selection groups, not verified exclusive genres. K/J-pop map to Pop; Latin maps to Other for V2 compatibility.

Sources: S601–S605 reviewed sample from earlier Deep Research (Spotify-derived snapshots; values carried forward, not independently re-verified). Vietnam rows from https://github.com/KamDaXay/vietnam-music-data/blob/main/Data%20%281%29.csv (explicit status unavailable, requires content review). Other new rows from https://github.com/sai-chaitanya-reddy/spotify-tracks-dataset/blob/main/spotify-tracks-dataset-detailed.csv (blob 4f7bcc6f7d81918e2ad7f4c647dc8d345cad5274, historical 2022 Spotify popularity and audio features, explicit=false). Prioritize historical popularity; not current YouTube views. BPM rounded; energy = min(5,1+floor(5*energy)); valence rounded to 3 decimals. Mood/Goal heuristic, LOW confidence. Genre tags can overlap; obvious mismatches screened, not exhaustive. Exact normalized titles and track IDs checked; different recordings/translations or differently formatted work titles can still overlap. No independent audio/lyrics verification, no claims of emotional efficacy. Review content and dataset reuse rights before public rollout.

Preview is isolated from research data. Keep main on 300 tracks and V2 until current research collection ends.
