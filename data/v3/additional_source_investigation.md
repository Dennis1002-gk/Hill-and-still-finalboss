# Additional source investigation — 2026-12-06

The previous 153-track expanded audit found 37 with Spotify-derived candidates and 116 without. This investigation adds recording identity candidates, not verified feature values.

| HS ID | Recording | MusicBrainz recording URL | Status |
|---|---|---|---|
| S027 | Lose Yourself — Eminem | https://musicbrainz.org/recording/8161a810-91d2-45fd-86d4-577c9c405705 | 2002 single candidate; audio features not retrieved |
| S197 | Let It Be — The Beatles | https://musicbrainz.org/recording/0cdc9b5b-b16b-4ff1-9f16-5b4ba76f1c17 | album recording candidate; audio features not retrieved |
| S198 | Imagine — John Lennon | https://musicbrainz.org/recording/ec04e3c5-0548-4e73-bfc3-19a26108f302 | original studio mix candidate; audio features not retrieved |
| S199 | Hotel California — Eagles | https://musicbrainz.org/recording/40bd0203-bc3f-4b15-9ab3-ceeb2ef35d7a | full recording candidate linked from single edit; audio features not retrieved |

Additional sources:
- https://acousticbrainz.org/download — independent audio feature estimates by recording MBID; individual pages could not be retrieved in this session; do not treat missing access as absence of data.
- https://millionsongdataset.com/ — Echo Nest features; coverage not tested.
- https://zenodo.org/records/15394646 — Music4All-Onion; coverage not tested.
- https://doi.org/10.5281/zenodo.11453410 — 931.4 MB CSV; not downloaded or scanned.
- https://huggingface.co/datasets/P-Arpan/Mood_Based_Music_Search — 2.57 million Spotify-derived tracks; filter endpoint inaccessible in current web tool; not scanned.
- https://developer.spotify.com/policy and https://developer.spotify.com/terms — restrictions on AI/ML usage; no Spotify feature values newly published here.
- https://musicbrainz.org/doc/MusicBrainz_API/Search — recording identification; does not establish emotional effect.

Attempted connector reads of three additional public GitHub CSV paths returned 404. No claim of exhausted coverage. No original catalog rows removed. No website edits. Do not equate recording identity with verified BPM, energy, valence, arousal, or clinical effect.