# HILL AND STILL — V3 library audit (2026-12-06)

Source: [1040-preview sounds.js](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/library-600-draft/data/sounds.js), blob e4fdd3001f05f7849f91645464b8fac31286a8de. Production branch main remains untouched. The CSV is an audit/staging catalog, not a recommender input.

- 1040 records, 1040 distinct IDs and Unicode normalized title/artist keys. 727 source track identifiers, all distinct. Title/artist equality is not proof of recording identity; do not merge cover versions.
- NFC/whitespace canonicalization; no title/artist values needed a change. NFKC, lowercase, Unicode letters/numbers/marks for matching keys. Preserve all legacy numeric values and labels with explicit legacy column names.
- 313 lack an embedded source track ID; 300 lack legacy valence; 732 source labels mention heuristic mood/goal; 747 legacy LOW confidence; 120 high-energy/intense RELAX/FOCUS flags; 233 SAD RELAX/FOCUS flags. Flags overlap and are review prompts, not proof of error.
- P1 (418): missing source ID or missing valence or high activation with RELAX/FOCUS. P2 (622): remaining candidates. Both require validation. Keep pending review; no deletion. No track is newly independently verified, so all verified feature fields remain blank and V3_eligible_verified=NO.
- Source URLs based on stored IDs are identifier pointers, not proof of feature values. The underlying data snapshots and permitted reuse must be verified before publication. Content suitability is not established by legacy explicit status. No newly licensed external track data is copied here.
- DEAM: separate reference set (1802 annotations, user-supplied archives); Jamendo: separate reference source. Previous title/artist comparison found no confirmed recording match; do not transfer values between unrelated recordings. Music4All access pending.
- BPM, energy, valence, arousal and perceived mood are separate constructs; goal suitability needs independent listener evidence. Missing values must not be fabricated, and energy must not be treated as arousal.

Next: retrieve original source records by track ID, verify exact recordings and license, populate verified fields with per-field provenance, then review eligibility before V3 experiments.
