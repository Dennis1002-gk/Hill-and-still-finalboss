# Compact MTG-Jamendo academic pilot
Separate 30-track candidate batch for noncommercial internal academic analysis only. The previous 100-track list remains unchanged. Source official MTG distribution explicitly scoped to academic/noncommercial research: https://mtg.github.io/mtg-jamendo-dataset/ . No API or redistribution permission inferred. Exclude ND and non-CC licenses as conservative choice; archival licenses must be retained and attribution respected. No audio copied or downloaded. Network DNS failed in this environment. Greedy selection of archive groups to fill three candidates each across ten source tag categories, not a proof of minimal packages. Distinct expected hashes; no claimed listener labels. No content suitability or deployment approval. Input blobs: data/autotagging_moodtheme.tsv b0cc0e89b89ceaec5d94043431ea1ef48c60e8ec lines 1–18487; data/autotagging.tsv f5374115efd89a521e3bd29cb8ee30709bffa5d9 lines 1–8000; data/raw.meta.tsv b04c274789a6de3c0f8d40ef69aa5699e48d5e4f lines 1–8000; audio_licenses.txt 0672e1840650a4e1352dfe9ab487f67de8954171 lines 1–32000; data/download/autotagging_moodtheme_audio_sha256_tracks.txt 1b59a5056b9b9380b24660e21bf5e3f9a0538c6e lines 1–18487; data/download/autotagging_moodtheme_audio_sha256_tars.txt 5e5f05fa53b95e9a359cd8dba5a96e2e8e167e96 lines 1–100. Reproduce with six source text slices passed in the order above to scripts/select-jamendo-compact-pilot.js.

```json
{
  "pool": 293,
  "tracks": 30,
  "packages": [
    "00",
    "43",
    "89",
    "29",
    "39",
    "85",
    "24",
    "12",
    "27"
  ],
  "unique_hashes": 30,
  "unique_artists": 27,
  "minutes": 104.94166666666666,
  "buckets": {
    "happy": 3,
    "uplifting": 3,
    "calm": 3,
    "energetic": 3,
    "inspiring": 3,
    "meditative": 3,
    "melancholic": 3,
    "sad": 3,
    "melodic": 3,
    "relaxing": 3
  },
  "downloaded": 0
}
```
