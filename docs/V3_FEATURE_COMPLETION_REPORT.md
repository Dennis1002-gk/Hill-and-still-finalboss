# V3 feature evidence completion

Audit date: 2026-12-06. Base: `library-v3-clean-audit` at `aa0c7c9`. All 1,040 legacy preview entries and 476 staged entries are represented. Existing source values, audio, application behavior, scoring, and research submissions were kept in their original locations.

## Deliverables

- [Track-level result](../data/v3/feature_completion_1516.csv) keeps the catalog identity, recording-match status, fields with historical evidence or conflicts, open values with a single supported result, and both eligibility gates.
- [Source pointers](../data/v3/feature_source_evidence.csv) identifies 6,738 catalog-to-source-row links by source revision, blob and logical record. Each row lists the schema-valid, unknown and invalid fields.
- [Field evidence](../data/v3/feature_field_evidence.csv) contains 60,640 track-field rows, with units, confidence, candidate and exact source pointers, and field-level agreement. Its public value column is reserved for the reviewed open data.
- [Coverage by field and genre](../data/v3/feature_coverage_by_genre.csv) gives counts for the whole catalog, each catalog group, each inherited genre, and their intersections.
- [Open recording checks](../data/v3/feature_open_recording_checks.csv) keeps Wikidata entity revisions, MusicBrainz recording pointers, AcousticBrainz offsets, extractor versions, response hashes and open observations. Any repeated file submissions remain grouped as evidence for one recording.

## Historical sources and recording identity

| Track disposition | Legacy | Staged | Total |
| --- | ---: | ---: | ---: |
| Exact stored ID, normalized title and artist, no conflicting identity row | 607 | 427 | 1034 |
| Stored ID has at least one source row with conflicting identity/edition | 120 | 49 | 169 |
| More than one possible ID with no confirmed exact link | 104 | 0 | 104 |
| One possible ID with no confirmed exact link | 73 | 0 | 73 |
| Prior pointer found with unconfirmed title or artist | 35 | 0 | 35 |
| No recording candidate in these inputs | 101 | 0 | 101 |

All 1,203 catalog records with a stored Spotify ID had at least one historical source row with the same ID, title and artist. The 169 tracks in the conflict row also had a contradictory row. Across the whole catalog, 221 tracks have a disagreement in one or more comparable exact-source technical fields. All 822 older locators reproduced the claimed source blob, logical record and recording ID. Other recordings and alternate editions remain visible for review.

| Source key | Parsed records | SHA-256 | Pinned source |
| --- | ---: | --- | --- |
| sp | 114,000 | `b202fa49909b2d5cef71a04b1d21243cfeb36414535f2ca9272aa646721177bd` | [CSV](https://github.com/idoyell/spotify-audio-features-eda/blob/7f30456404a1a8e9f5f5319874f5fe30f00417f4/dataset.csv) |
| tidy | 32,833 | `9902920cfe4940f0914ebb6716801a42f7f19ac88fbd6693eaae7e2822b16845` | [CSV](https://github.com/rfordatascience/tidytuesday/blob/0880eb1f0ce5cbf229bead72c4e17dd19cfd1eb3/data/2020/2020-01-21/spotify_songs.csv) |
| vn | 2,456 | `ab360c00f64de2304cc2361a2522606ff40ee7bdee1aca3042d746dcda430aeb` | [CSV](https://github.com/KamDaXay/vietnam-music-data/blob/afb089ff3d71ffa23d62b5c92000268747afe513/Data%20%281%29.csv) |
| music | 1,686 | `f9135ea1ed2e6afce3d506662ea457864341f38a20065354d9455c014953fa24` | [CSV](https://github.com/CANDRA2006/Music-Mood-Classifier/blob/1e1b9c1f45ec827f2f5d2b13266ef2a62af95f3a/data/raw/spotify_music.csv) |
| sy | 20,718 | `a08bda951ec1c62a2fbaeb5547141ba23dd7b16347f0e83bd043b1ba9cf168cd` | [CSV](https://github.com/connoraking/Spotify-YouTube-Multiavariate-Analysis/blob/a8657f74d5189955cff3ef662cd3231e26ee58b1/Spotify_Youtube.csv) |

Parsed 171,693 logical CSV records. The quoted descriptions in `sy` were parsed as fields within records and were excluded from the output. Thirteen rows across the five snapshots lacked a usable title or artist. Eight linked observations had a meter outside the documented 3–7 range. Those fields stay invalid in the evidence.

- `sp`, `vn` and `music` had no repository data license identified. The TidyTuesday repository reports CC0, and its original project describes sourcing the table from Spotify. The `sy` file matches Kaggle v2, for which the publisher states CC0. These labels do not settle redistribution rights for Spotify-derived feature values. All five snapshots are therefore public pointers and availability states only. The audit made no Spotify API calls and did no machine learning or audio extraction from provider content. [Spotify Developer Policy](https://developer.spotify.com/policy) · [Spotify Developer Terms](https://developer.spotify.com/terms) · [TidyTuesday dataset notes](https://github.com/rfordatascience/tidytuesday/tree/main/data/2020/2020-01-21) · [Spotify–YouTube public dataset](https://www.kaggle.com/datasets/salvatorerastelli/spotify-and-youtube)

## Field coverage and normalization

`Before` counts nonempty values inherited from staging. `Exact` and `Candidate only` record where a schema-valid value was observed in the historical inputs. These categories do not transfer rights or resolve contradicting editions. `Missing` means no usable observation in the audited sources. All provider values are held from this export, including entries with previous staging values.

| Provider field | Before | Exact | Candidate only | Missing | Exact disagreement | Staging disagreement |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| `tempo_bpm` | 1516 | 1203 | 212 | 101 | 43 | 21 |
| `energy_raw` | 476 | 1203 | 212 | 101 | 25 | 8 |
| `audio_valence_proxy` | 1216 | 1203 | 212 | 101 | 40 | 23 |
| `loudness_db` | 476 | 1203 | 212 | 101 | 18 | 8 |
| `danceability` | 0 | 1203 | 212 | 101 | 37 | 0 |
| `acousticness` | 476 | 1203 | 212 | 101 | 26 | 12 |
| `instrumentalness` | 476 | 1203 | 212 | 101 | 26 | 12 |
| `speechiness` | 0 | 1203 | 212 | 101 | 39 | 0 |
| `liveness` | 0 | 1203 | 212 | 101 | 10 | 0 |
| `duration_ms` | 476 | 1203 | 212 | 101 | 187 | 64 |
| `key_pitch_class` | 0 | 1203 | 212 | 101 | 1 | 0 |
| `mode` | 0 | 1203 | 207 | 106 | 0 | 0 |
| `time_signature` | 0 | 1199 | 193 | 124 | 0 | 0 |
| `popularity_historical` | 476 | 1203 | 207 | 106 | 0 | 0 |
| `explicit_flag` | 911 | 923 | 114 | 479 | 0 | 0 |

- Title/artist normalization uses Unicode NFKC, case folding and punctuation boundaries, preserving diacritics. Stored ID wins only with equivalent title and artist and without a conflicting recorded album-edition cue. Explicit remix, live, edit, remaster and other edition alternatives are review evidence.
- Tempo remains decimal BPM. Raw energy and the audio valence proxy remain in 0–1. Legacy energy is a separate 1–5 ordinal bin, checked as `min(5, 1 + floor(5 × raw energy))`. Loudness is dB, duration is integer ms, key is pitch class 0–11, mode is 0/1, meter stays the source integer, popularity is a dated 0–100 score, and explicitness is boolean. True zero values keep their meaning. Missing keys and unusable meters stay blank.
- Exact observations agree when their range is at most 0.001 BPM for tempo or 0.000001 for continuous features. Discrete fields and duration compare exactly. Staging comparison separately uses whole-BPM rounding and the existing 0.0051 valence tolerance for legacy values. Changing historical popularity is snapshot variation. No discrepant value is resolved by averaging, selecting the highest score or copying a nearby recording. [Spotify field definitions](https://developer.spotify.com/documentation/web-api/reference/get-audio-features)
- Country, genre and subgenre in the track result are inherited catalog fields. Provider playlist tags and artist genre labels only supply source availability clues. No country or genre was inferred from a person's name, language or an artist's country. Current popularity and content suitability require their own evidence.

## Open recording checks

The free Wikidata query covered all 1,203 stored Spotify IDs. It found 141 IDs on items, 94 of them with at least one MusicBrainz recording pointer. Five recordings passed the stricter check: a recording-level item with one Spotify ID and one MBID, no mapping qualifiers, and compatible title and credits. Song/work entries, competing IDs, and unclear credits were held. The raw response bundle used for this audit was kept locally with SHA-256 `d728c8c315a0ca0805bdc1f4d868dfb5b6dccb471b6eabfe2ce952bd7a69570b`.

AcousticBrainz returned 477 documents from the nine selected or previously suggested MBIDs. The strict title, artist, edition and duration check accepted 427 offset-level documents across 2 recordings. The file-duration check required agreement with all available references within 3 seconds or 1%, whichever is greater. Three otherwise compatible MBIDs had no available AcousticBrainz submissions. Prior name-only candidates kept at most one sample pointer for availability review, with their values held.

The track-level table has 6 open field values across 2 tracks. It includes two Wikidata duration references and two community vocal-track claims. The other two values are a consensus Essentia key or mode from the matched technical submissions. Disagreements in the open BPM, duration, replay gain and DFA danceability estimates remain in the offset-level receipts. The track-level cell stays blank wherever the qualifying open observations differ. The source DFA danceability scale, replay gain, and analyzed file duration remain separate from Spotify danceability, loudness and duration. The vocal track type is a source claim and does not verify lyrics, age suitability or audible vocal presence.

MusicBrainz returned basic title and length for the five MBIDs, but that response omitted artist credits. The separate artist-credit request returned HTTP 503 and was stopped. MusicBrainz lengths were left unset under the independent metadata gate. Wikidata and AcousticBrainz release their structured data and numerical descriptors under CC0. The open fields are metadata and extractor estimates, with no audio rights or listening outcomes implied. [Wikidata licensing](https://www.wikidata.org/wiki/Wikidata:Licensing) · [MusicBrainz data license](https://musicbrainz.org/doc/About/Data_License) · [AcousticBrainz licensing and methodology](https://acousticbrainz.org/) · [Essentia DFA danceability](https://essentia.upf.edu/reference/std_Danceability.html)

## DEAM, lawful audio and research gates

- DEAM metadata and annotation archives linked below were read locally. They contain 1,802 unique segment or recording IDs with static ratings, spread and counts for 5–20 raters. The manual documents static means and spread on a 1–9 scale and dynamic annotations from −1 to +1 at 2 Hz. The audit found zero exact catalog recording/segment links and transferred zero annotations. Rater IDs, excerpts and ratings were never exported. The dataset manual specifies CC BY-NC and attribution. [DEAM dataset](https://cvml.unige.ch/databases/DEAM/) · [DEAM manual](https://cvml.unige.ch/databases/DEAM/manual.pdf) · [Aljanaki, Yang and Soleymani (2017)](https://doi.org/10.1371/journal.pone.0173392)
- MTG-Jamendo exposed 56,637 usable metadata rows. The pinned TSV contained two records with an extra field at physical lines 29,540 and 29,543. The audit found no exact catalog recording IDs there and downloaded no audio. Authorized alternatives include a specific Jamendo, FMA or MedleyDB recording with verified catalog ID, per-track license, matching edition and segment boundaries, or audio cleared directly by a rights holder. Use the pinned Essentia music extractor on authorized local files, record its version and measured units, and store technical estimates separately unless a calibration supports comparison. An open tool license does not license any input recording. Zenodo API metadata probes for Music4All-Onion and an earlier candidate dataset timed out, so they did not contribute values or recording crosswalks. [MTG-Jamendo metadata and audio licenses](https://github.com/MTG/mtg-jamendo-dataset) · [Essentia licensing](https://essentia.upf.edu/licensing_information.html) · [Music4All-Onion](https://zenodo.org/records/15394646)
- Perceived arousal and valence require annotations on the exact item or excerpt. Felt arousal and valence, familiarity and personal response belong to the participant. Vocal presence, lyrical content, explicit flag and age suitability require separate evidence. Mood stays a heuristic and goal fit stays an unvalidated hypothesis.

V3 recommendation eligibility is **0/1,516**. Before a track qualifies it needs an edition-resolved recording, provenanced features appropriate to the intended use, permission to use the data and audio, and school-appropriate content review. Research eligibility is **0/1,516**. It additionally needs validated track/segment evidence and a separate school-approved protocol with voluntary participation, appropriate consent or assent, minimal data and the option to skip. A BPM estimate, an explicit flag, popularity, or an externally annotated song alone cannot establish a listener benefit. [Existing V3 validation protocol](../research/V3_ALGORITHM_VALIDATION_PROTOCOL.md)

## Reproduction and validation

Download the five pinned CSVs above as `sp.csv`, `tidy.csv`, `vn.csv`, `music.csv` and `sy.csv` in a local source directory. The script refuses differing SHA-256 hashes. Include these additional files in that directory:

- [DEAM metadata.zip](https://cvml.unige.ch/databases/DEAM/metadata.zip) · `3d1d5ab42e852803a770f2cfbd685c6b464e1ebe76f26b0e10954597902b90f8`
- [DEAM_Annotations.zip](https://cvml.unige.ch/databases/DEAM/DEAM_Annotations.zip) · `809b0feb4ba6196c1eda9b2b7b33b892b11fa71457cfceb0d47e832ed1a5f15f`
- [Pinned Jamendo raw.meta.tsv](https://github.com/MTG/mtg-jamendo-dataset/blob/9694effe4964cecb7c85c0905f72d5a649e5114e/data/raw.meta.tsv) as `jamendo.tsv` · `bb1efa2876536cbe1a8b67db5dda15249ca144f0cff69e481b638803cbdc9aca`

With Python 3.11 or later, run from the repository root. Open services change over time. The exported receipts pin the observed Wikidata revisions and hash the AcousticBrainz responses. The collected source bundle can also be passed directly to the offline audit to reproduce these CSVs.

```sh
python -m scripts.fetch_feature_open_sources --checked-on YYYY-MM-DD --output /path/to/local-open.json
python -m scripts.feature_completion --source-dir /path/to/sources --open-inputs /path/to/local-open.json --output /tmp/hs-feature-audit
PYTHONDONTWRITEBYTECODE=1 python -m unittest discover -s tests -p test_feature_completion.py -v
node --test tests/recommender.test.js
```

The fetch command supports `--resume` from a saved local checkpoint on the same check date. It uses public APIs, respects service response limits and requires no paid service or credentials.

- Feature tests passed. The recommender test also passed. Full Node discovery still has the same baseline failure as the latest base: the older catalog regression expects 300 rather than 1,040 tracks. The updated Node assertion is in the separate catalog PR. [Catalog PR #11](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/11)
