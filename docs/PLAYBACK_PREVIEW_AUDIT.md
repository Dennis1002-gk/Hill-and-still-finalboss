# Playback preview audit — 2026-12-07
Active branch library is 1040 tracks, not the 1516 audit catalog. Existing links preserved. Add only P3 candidates with exact catalog title/artist, unique candidate row/video, historical official and licensed flags, valid video ID, no conflict with existing ID. Flags are historical, not current rights proof. Artist evidence limited to two previously checked videos. Explicit provider choice; official embed with autoplay disabled; manual watch/search fallback. No audio extraction, recommendation changes, API key or persistent playback telemetry. Real browser and network playback not tested; no API onError handler added yet. Eight mock-DOM checks executed in tool runtime, not browser test. No main merge or deployment.

Source blobs: data/v3/p3_video_evidence_audit.csv 8267e473e5fe17521e0563fb90b5b53d4e262594; data/v3/catalog_playback_candidates.csv f912c62743748422bcadf57a08d4d550e10d59c4; scripts/mer-shadow-bridge.js 0ff1b5e6b1e9550ace7272de06be3afb30f7f789; data/sounds.js e4fdd3001f05f7849f91645464b8fac31286a8de; data/playback-links.js 2a346ca7927a6c8865addd662a3adaf99b725036; playback.js f2953283639b8708f93b8af823cdcda55e30eb9d

```json
{
  "summary": {
    "active_tracks": 1040,
    "old_youtube": 26,
    "new_youtube": 146,
    "artist_source": 2,
    "historical_candidates": 140,
    "legacy_unverified": 4,
    "excluded_conflict_or_flags": 28,
    "live_tested": 0
  },
  "checks": [
    "no frame until provider choice",
    "official iframe correct ID",
    "external watch fallback present",
    "previous panel removed",
    "candidate clearly labelled",
    "unknown ID search fallback",
    "no unknown embed",
    "close removes panel"
  ]
}
```
