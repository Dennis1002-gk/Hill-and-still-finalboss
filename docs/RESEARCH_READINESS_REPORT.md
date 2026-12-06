# V3 research-readiness takeover audit

Snapshot: `29091f1bf133c5bf18e0e795206c37452930ff61` (2026-12-06). All data read from pinned GitHub blobs; 1,040 preview + 476 staged, no deletion or deployment. This is a conservative snapshot audit, not independent validation of any recording, feature, media, or clinical outcome.

## Results

```json
{
  "total": 1516,
  "strict_ready": 0,
  "stored_valence": {
    "NO": 300,
    "YES": 1216
  },
  "next_recording_action": {
    "DISAMBIGUATE_RECORDING": 83,
    "VERIFY_CANDIDATE": 76,
    "SEARCH_NEW_SOURCE": 116,
    "REVIEW_EXPANDED_CANDIDATE": 37,
    "RESOLVE_FEATURE_CONFLICT": 8,
    "VERIFY_SOURCE_FEATURES": 720,
    "VERIFY_STAGED_SOURCE": 476
  },
  "source_match": {
    "NAME_MULTIPLE_RECORDINGS_REVIEW": 83,
    "NAME_SINGLE_RECORDING_CANDIDATE": 77,
    "NO_MATCH": 153,
    "ID_NAME_MATCH": 727,
    "STAGED_SOURCE_ID_CLAIM": 476
  },
  "expanded_status": {
    "NOT_APPLICABLE": 1363,
    "NO_CANDIDATE_IN_EXPANDED_PASS": 116,
    "MULTIPLE_CANDIDATES_REVIEW": 17,
    "SINGLE_CANDIDATE_REVIEW": 20
  },
  "supplemental_video_tracks": 69
}
```

The original 153 missing recording matches split into 116 with no expanded candidate, 20 single expanded candidates, and 17 multiple expanded candidates. No candidate is promoted to verified. Eight exact-ID source feature conflicts require reconciliation. Stored Spotify valence is not a validated human VA annotation and Energy is not Arousal. Strict AEP eligibility is zero under the current benchmark policy; this does not mean zero tracks are playable or no track has useful metadata. All staged tracks require review and all tracks require rights and suitability review before student-facing use. Supplemental pointers cover 69 tracks, but actual playback has not been verified by this audit.

## Next steps

1. Verify 20 single expanded candidates and disambiguate 17 multiple candidates; seek independent source for 116 remaining (preserve rows). Resolve eight conflicts before use.
2. Obtain track-level or segment-level human valence/arousal annotations, or a separately validated model with explicit provenance and recording mapping. Never impute arousal from energy.
3. Independently confirm recording identity, playback, rights and age suitability. No secrets or API keys in repository.
4. Run the benchmark after eligible records exist; keep V2 and historical research protocols unchanged. No clinical outcome is established.

## Reproduce

`node scripts/research-readiness.js /tmp/research-readiness.csv`

In this takeover pass the same parser/build logic ran on all six pinned source files. Validated unique IDs, join cardinalities, 1,516 output records, zero strict-ready records, 69 supplemental pointer tracks and 116 no-candidate rows. Node CLI itself has not yet been executed in a cloned repository.
