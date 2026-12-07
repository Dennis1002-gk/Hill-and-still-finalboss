# MTG-Jamendo research candidate pilot (100 tracks)
2026-12-07. Public upstream MTG metadata, not recovered user uploads. Source: https://github.com/MTG/mtg-jamendo-dataset ; exact blobs and line ranges: data/autotagging_moodtheme.tsv b0cc0e89b89ceaec5d94043431ea1ef48c60e8ec lines 1–18487; data/autotagging.tsv f5374115efd89a521e3bd29cb8ee30709bffa5d9 lines 1–8000; data/raw.meta.tsv b04c274789a6de3c0f8d40ef69aa5699e48d5e4f lines 1–8000. Source metadata only. Restrict joined tracks to 60–360 sec; matching artist/album IDs; filter horror/sexy tags as preliminary screen only, not content suitability approval. Ten tracks per ten predefined mood/theme buckets, fill scarce buckets first, prioritize unused artists and underrepresented source genre tags, deterministic tie-break. Replaced mellow with melodic after initial artist-diversity constrained selections failed. Repeated artists allowed, no repeated track IDs. This is not representative of whole Jamendo and no inferred VA values; tags reflect uploader metadata, not human VA ground truth. All license/download flags pending. No audio fetched or analyzed. Before audio acquisition verify exact current license, permission to download/analyze, and intended research scope using official https://developer.jamendo.com/v3.0/tracks and https://devportal.jamendo.com/api_terms_of_use ; then hash, extract and check OOD with existing model. No changes to website or existing 1516 catalog. Reproduce using exact line ranges exported to three TSVs: node scripts/select-jamendo-research-pilot.js mood.tsv all.tsv meta.tsv > pilot.csv. JS execution in tool runtime only.

```json
{
  "joined_pool": 1271,
  "filtered_pool": 1241,
  "chosen": 100,
  "unique_artists": 79,
  "unique_tracks": 100,
  "max_artist_tracks": 4,
  "distinct_genre_tags": 65,
  "counts": {
    "inspiring": 10,
    "happy": 10,
    "uplifting": 10,
    "melancholic": 10,
    "sad": 10,
    "calm": 10,
    "energetic": 10,
    "meditative": 10,
    "relaxing": 10,
    "melodic": 10
  },
  "total_minutes": 341.70499999999987,
  "verified_license": 0,
  "analyzed_audio": 0,
  "strict_ready": 0
}
```
