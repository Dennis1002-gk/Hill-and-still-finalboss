# V3 listening integration

Updated 2026-12-07 (Vietnam time) · Work/Codex · branch `codex/full-catalog-listening` · [draft PR #14](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/14)

**My Music → Thư viện nghe nhạc** displays all 1,516 tracks from the V3 staging catalog, with accent-insensitive search and 24 tracks per page. The existing 1,040-track recommendation pool, scoring, and research flow are unaffected.

| Source coverage | Tracks |
| --- | ---: |
| At least one mapped provider | 1,325 |
| Spotify | 1,273 |
| YouTube | 286 |
| Both | 234 |
| Search links only | 191 |

- Spotify includes 476 stored identifiers recovered from staged rows. These identifiers are historical pointers, as are the 727 legacy mappings. A separate check examined 370 candidate track pages, 369 with provider metadata. [70 added mappings](../data/v3/listening_spotify_evidence.csv) had one exact title/artist candidate and no unresolved alternate IDs or edition flags under the checked rules. 65 tracks had multiple exact matches among those reviewed and were held for recording-edition review.
- YouTube: 295 distinct IDs checked via official oEmbed, with 293 metadata responses, one 401 and one 404. [257 additions](../data/v3/listening_youtube_evidence.csv) combine historical stored-ID pairs with official channel evidence (206), previously audited publisher candidates (20), and separately reviewed official watch pages (31). Title/channel/release evidence is an identity check. Live embed behavior and full duration require browser playback observations.
- [191 unresolved tracks](../data/v3/listening_unmapped.csv) retain title/artist search links. Some have ambiguous releases, unsupported providers, or lack performer details required to identify the recording.
- Browser smoke test on preview commit `5eb47db`: opened My Music, saw 1,516 entries and 64 pages, moved to page 2, searched without accents, opened the YouTube iframe for Nàng Thơ, switched Hey There Delilah to its exact Spotify iframe, and checked the empty search state and player cleanup. This test observed player integration, not audio start, duration or regional coverage. Existing Node catalog/recommender suites and nine Python tests passed.
- Chat handoff: use the unresolved list to independently look up official releases, starting with Vietnamese titles. Return `HS_ID`, watch link, title, publisher and version evidence in a separate audit-only PR. Keep playback and generated website catalog files on Work's branch. Keep metadata/model work on the research branch.
