# AcousticBrainz CC0 preflight — 2026-12-07
Official source https://acousticbrainz.org/ (CC0, new submissions discontinued 2022); API https://acousticbrainz.readthedocs.io/api.html. Live low-level GET requests for S027, S197, S198 unavailable via web; Python request for S027 failed DNS. No live catalog features retrieved. Existing candidate MBIDs from data/v3/additional_source_investigation.md, not independently confirmed exact recordings. Official server test fixtures 0dad432b-16cc-4bf0-8961-fd31d124b01b blob 4a64a69fdf900d9e89afa9dcbfae79add39c0275; e8afe383-1478-497e-90b1-7885c7f37f6e blob bf09358eb2c3a0d7d458477ab6fd1388081ef212 used to exercise 12 selected raw feature paths. No Spotify feature reuse. No V/A targets; not an emotion model and no actual catalog coverage claim. Fixture values not catalog evidence. Require compatible extractor versions, recording identity verification and independently permitted human-rated labels for subsequent model training. Node >=18: node scripts/acousticbrainz-preflight.js from repository root; output local JSON, no production writes. Live API script untested over working network. Actual fixture checks:

```json
{
  "results": [
    {
      "mbid": "0dad432b-16cc-4bf0-8961-fd31d124b01b",
      "extractor": "music 1.0",
      "essentia": "2.1-beta2",
      "title": [
        "Nascence"
      ],
      "artist": [
        "Austin Wintory"
      ],
      "features": {
        "rhythm.bpm": 139.925872803,
        "rhythm.danceability": 0.812176525593,
        "rhythm.onset_rate": 1.06887590885,
        "lowlevel.average_loudness": 0.048737552017,
        "lowlevel.dynamic_complexity": 6.21206188202,
        "lowlevel.spectral_centroid.mean": 671.523498535,
        "lowlevel.spectral_flux.mean": 0.0373168922961,
        "lowlevel.spectral_rms.mean": 0.00398988043889,
        "lowlevel.dissonance.mean": 0.356335282326,
        "tonal.key_strength": 0.605484127998,
        "tonal.chords_changes_rate": 0.0345125123858,
        "metadata.audio_properties.length": 107.572242737
      },
      "missing": [],
      "complete": true,
      "recording_match_to_hs": "PENDING",
      "valence": null,
      "arousal": null,
      "strict_ready": false
    },
    {
      "mbid": "e8afe383-1478-497e-90b1-7885c7f37f6e",
      "extractor": "music 1.0",
      "essentia": "2.1-beta2",
      "title": [
        "Soul Love"
      ],
      "artist": [
        "David Bowie"
      ],
      "features": {
        "rhythm.bpm": 146.650299072,
        "rhythm.danceability": 1.0918302536,
        "rhythm.onset_rate": 4.60615777969,
        "lowlevel.average_loudness": 0.28302448988,
        "lowlevel.dynamic_complexity": 5.1763920784,
        "lowlevel.spectral_centroid.mean": 1804.97106934,
        "lowlevel.spectral_flux.mean": 0.0550795532763,
        "lowlevel.spectral_rms.mean": 0.00299822445959,
        "lowlevel.dissonance.mean": 0.461660951376,
        "tonal.key_strength": 0.820412218571,
        "tonal.chords_changes_rate": 0.0696917101741,
        "metadata.audio_properties.length": 213.826660156
      },
      "missing": [],
      "complete": true,
      "recording_match_to_hs": "PENDING",
      "valence": null,
      "arousal": null,
      "strict_ready": false
    }
  ],
  "tests": [
    {
      "name": "official fixture A",
      "pass": true
    },
    {
      "name": "official fixture B",
      "pass": true
    },
    {
      "name": "reject wrong MBID",
      "pass": true
    },
    {
      "name": "missing value remains null",
      "pass": true
    },
    {
      "name": "no synthetic labels",
      "pass": true
    },
    {
      "name": "reject invalid BPM",
      "pass": true
    }
  ]
}
```
