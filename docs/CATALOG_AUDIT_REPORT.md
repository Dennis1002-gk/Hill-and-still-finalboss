# HILL AND STILL catalog playback audit

Audit date: 2026-12-06. Base: `library-v3-clean-audit` at `d9286d5` (task file last updated in `843b9dc`). This audit covers all 1,040 legacy preview tracks and all 476 staged tracks. The existing catalogs and playback links were kept intact.

## Results by unique catalog track

| Disposition | Legacy | Staged | Total |
| --- | ---: | ---: | ---: |
| Historical match with consistent recording and video metadata | 255 | 101 | 356 |
| Conflicting recording details, stored ID or competing playback pairs | 174 | 74 | 248 |
| Video candidate with incomplete title, artist or channel evidence | 69 | 33 | 102 |
| No usable YouTube candidate in the input sources | 542 | 268 | 810 |
| **Total** | **1,040** | **476** | **1,516** |
| Any historical YouTube candidate, including review cases | 498 | 207 | 705 |
| Stored Spotify ID in the catalog | 727 | 476 | 1,203 |
| Independently verified recording identity or live embeddability | 0 | 0 | 0 |

[Playback candidate manifest](../data/v3/catalog_playback_candidates.csv) contains 1,543 rows. More than one row can belong to an HS ID when the source has alternate ID pairs or a separate row with a missing video. The 705 tracks with video evidence point to 715 distinct YouTube IDs. The table counts HS IDs. It excludes neither conflicts nor unknowns from the total.

## Source and provenance

- The mirror's `main` branch resolved to file revision `a8657f74d5189955cff3ef662cd3231e26ee58b1`, Git blob `f24bb98a5d194dee3e3830bf4284f97c35046ab3`. The downloaded CSV was 30,782,016 bytes. SHA-256 `a08bda951ec1c62a2fbaeb5547141ba23dd7b16347f0e83bd043b1ba9cf168cd`. [Pinned GitHub CSV](https://github.com/connoraking/Spotify-YouTube-Multiavariate-Analysis/blob/a8657f74d5189955cff3ef662cd3231e26ee58b1/Spotify_Youtube.csv)
- The Kaggle public metadata endpoint listed v2 and a CC0 dataset license. Its public v2 ZIP downloaded successfully and its extracted CSV matched the mirror byte for byte. The publisher describes the numbers as collected on 2023-02-07. View counts are historical snapshots. [Kaggle dataset v2](https://www.kaggle.com/datasets/salvatorerastelli/spotify-and-youtube/versions/2) · [Kaggle metadata endpoint](https://www.kaggle.com/api/v1/datasets/view/salvatorerastelli/spotify-and-youtube)
- Python's strict CSV reader processed 20,718 logical records spanning 673,092 physical lines including the header. There were zero malformed records, 470 missing video URLs and view counts, and one record without usable track-and-artist text. The snapshot contained 18,862 distinct Spotify IDs, 18,154 distinct YouTube IDs, and 18,820 distinct ID pairs. The output retains selected identity and audit metadata. The source file, audio, descriptions and lyrics are excluded from the PR.
- The script checked catalog IDs against `source_match_manifest.csv`, `expanded_153_review.csv`, `full_catalog_popularity_audit.csv` and the prior replacement shortlist. In the playback table, `spotify-youtube-kaggle-v2#N` points to the one-based logical data record. Each old batch ref keeps its original reported index and a one-based row number within the batch. All 89 batch citations matched the snapshot's zero-based export index and ID pair. All 26 historical pairs from `data/playback-links.js` also occur in the snapshot, for 115 pairs across 115 tracks. Among those, 87 tracks are historical matches, 12 have conflicts and 16 need more video evidence.

## Matching and review

1. Prefer exact stored Spotify ID when present in the snapshot. Otherwise look up exact normalized title and artist. Normalization uses Unicode NFKC and case folding, preserves diacritics and non-Latin titles, and treats punctuation as token separators. Base-title comparisons surface editions for review.
2. Compare title and artist evidence from the historical video title and channel with the catalog recording. Version cues such as live, remix, cover, acoustic, remastered and radio edit trigger review when the catalog and source differ or a claimed edition cannot be confirmed. Keep multiple candidate pairs and exact-ID title/artist disagreements. Historical channel and source flags can support a match and still require independent verification.
3. Keep title, channel, official-video flag and licensed flag from the source as historical evidence. A value in `historical_views` is attached to a specific candidate pair. If values disagree, leave that field blank and list the observed alternatives. This happened on 47 catalog tracks. The prior popularity audit provides a cross-check for title and channel. Its views lack a video ID and were kept separate.
4. The generated YouTube and Spotify search links use the catalog title and artist. They are available even when a track has no usable video ID. The script makes zero provider calls or search-result requests during matching.

Examples for review:

- **S445 · In the End · Linkin Park** has matching historical Spotify and YouTube pointers. The historical title ends in an artist credit and its version labels agree with the catalog entry.
- **S966 · Wonderful Tonight · Eric Clapton** is held because the recorded video title says “Official Live” and the catalog does not identify a live edition.
- **S168 · Stay · Zedd ft. Alessia Cara** has an old pair that can be located in the full snapshot by its IDs. The catalog has no stored Spotify ID and the historical artist credits do not confirm the exact catalog identity under the matching rules.
- **S042 / S1506 · Seven Nation Army** keeps the original and the staged The Glitch Mob remix separate. The queue flags the inherited Rock/Jazz labels for review.

## Selection proposal

[Selection and replacement review manifest](../data/v3/catalog_selection_proposal.csv) contains one row for each catalog ID.

| Proposal | Tracks |
| --- | ---: |
| Retain in the existing preview | 180 |
| Retain in the preview and review flagged evidence | 860 |
| Prioritize for staged replacement review | 79 |
| Keep in the regular staged review queue | 397 |

The priority queue is drawn from the prior shortlist. It requires a consistent exact-ID historical match, positive official and licensed source flags, and no flagged metadata conflict. Geographic coverage is still open because all 476 staged entries have unknown country. The file proposes review priority without assigning one-to-one replacements. Existing preview coverage, especially Vietnamese or less-represented genres, should be checked before any replacement is approved.

- The audit flagged 7 legacy and 10 staged tracks for shared candidate IDs or related editions. It found zero shared stored Spotify IDs and zero exact normalized title/artist duplicate tracks in these two catalog inputs. Shared candidate IDs and close versions remain separate records.
- Genre review covers 42 legacy and 7 staged tracks, including inherited broad genre tags and genre discrepancies across shared IDs or editions. No genre labels were rewritten.
- The legacy set has 313 missing stored Spotify IDs and 300 missing valence values. The staged set has 476 unknown countries. Eight legacy tracks retain an existing same-ID feature conflict. Source and missing-field flags may overlap.
- The metadata license covers the dataset as posted by its publisher. Rights to underlying music or video, provider terms, and suitability for the study remain separate review items. The source `Licensed` field records a historical flag, so every proposal keeps `PENDING_RIGHTS_REVIEW` and `NOT_VERIFIED` suitability. Plays, views, and historical flags establish no emotional or clinical outcomes. [Spotify Developer Policy](https://developer.spotify.com/policy) · [Spotify Developer Terms](https://developer.spotify.com/terms) · [YouTube Developer Policies](https://developers.google.com/youtube/terms/developer-policies)

## Provider verification limits

An unauthenticated `videos.list` capability check returned HTTP 403 `PERMISSION_DENIED`. No YouTube Data API credential was configured. A single official oEmbed request was blocked by the network proxy before reaching YouTube. Neither result establishes whether the attempted video is available. Every candidate is marked `NOT_VERIFIED` for independent identity and live embeddability, or `NO_VIDEO_ID` when applicable. A future authorized `videos.list` check can confirm current title/channel and `status.embeddable`. Actual media playback may still depend on the browser, region and account. [YouTube Data API videos.list](https://developers.google.com/youtube/data/reference/rest/v3/videos/list)

## Reproduction and tests

Requires Python 3.11+ and curl. Run from the repository root.

```sh
catalog_tmp=$(mktemp -d)
curl -fSL 'https://raw.githubusercontent.com/connoraking/Spotify-YouTube-Multiavariate-Analysis/a8657f74d5189955cff3ef662cd3231e26ee58b1/Spotify_Youtube.csv' \
  -o "$catalog_tmp/Spotify_Youtube.csv"
python scripts/catalog_audit.py --source "$catalog_tmp/Spotify_Youtube.csv" --output "$catalog_tmp/generated"
PYTHONDONTWRITEBYTECODE=1 HS_CATALOG_SOURCE="$catalog_tmp/Spotify_Youtube.csv" \
  python -m unittest discover -s tests -p test_catalog_audit.py -v
node --test tests/recommender.test.js
git diff --check
```

- **Passed:** 14 Python tests with the pinned CSV, including byte-identical reproduction of the two committed manifests, complete catalog coverage, 115 reconciled pairs, 89 confirmed batch indices, multiline ingestion, version conflicts, ambiguous candidates, source errors, view disagreements and missing IDs.
- **Passed:** Node recommender test and `git diff --check`.
- **Known baseline failure:** `node --test tests/*.test.js` also runs the legacy audit test, which still expects a 300-track data file on the catalog base. It fails against the 1,040-track preview before and after this audit. Its update belongs to separate playback PR #10. The catalog-specific tests validate the full 1,040-and-476 scope. [Playback PR #10](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/10)

## Review follow-up (2026-12-06)

- Reused the exact 1,040-track regression test from PR #10 (blob `98df8655a3c71bdf59495981adeda21701d035c5`) on this branch in commit `9324883`. The original baseline failure described above is historical, not the current test expectation. Independently parsed the current served dataset and playback map: 1,040 sequential unique IDs, valid identity/genre/BPM/energy fields, first 300 valence values null, remaining values in range, allowed mood/goal tags, 727 Spotify and 26 YouTube IDs with correct syntax and catalog membership. These static checks passed. That review did not run Node. The playback verification follow-up below records the later full local run.
- Staged `data/v3/playback_priority_verification.csv`: 235 unique HS IDs and 235 unique YouTube IDs (153 legacy, 82 staged). Selection: HISTORICAL_MATCH, exact stored Spotify ID, both historical source flags true, no version conflict, no review flags, valid provider IDs and no duplicate_with flag. This is a conservative QA queue, not a released or verified library. Of 153 legacy candidates, 129 are new relative to the 26 existing YouTube mappings, and 24 overlap. S797 (Dancing Queen, remaster conflict) and S957 (Wind Song, unconfirmed video title) are held for review. Do not remove or overwrite any current links solely on this basis.
- Next QA: check title/channel and recording identity using official watch pages or authorized provider checks; separately record actual playback in the preview browser, date/region and result (including unavailable, blocked, preview-only or unknown). A player load or HTTP response is not proof of playback. Require source rights review and age-appropriate content review before student-facing release. Keep unknown and conflicting tracks searchable by title/artist rather than guessing IDs. No paid API required for manual checks. Do not treat metadata availability as evidence of emotional benefit.
- All 1,516 tracks remain in their respective catalogs. No changes to runtime player, recommender, production main, or PR #10. Keep the draft PR open until the Node suite is rerun and review findings are addressed.

## Playback verification follow-up (2026-12-06)

The latest catalog branch was pulled at `9d77e58`. Running the complete discovery command `node --test` with Node v24.22.3 passed both test files, with zero failures. The audit also reran the explicit glob `node --test tests/*.test.js`. The older 300-track failure above is historical.

[Priority review results](../data/v3/playback_priority_results.csv) keeps the original 235 input rows and records one outcome per track. The 153 legacy tracks were checked before the 82 staged tracks. The metadata checks opened exact official YouTube watch URLs through the public web index and searched for the same video IDs where needed. The reported crawl age comes from that index. Where the index omitted the channel, the historical channel stays in its own column. A cached watch title or its channel label provides metadata evidence and leaves exact recording identity and live YouTube embeddability unverified.

| Watch metadata result | Legacy | Staged |
| --- | ---: | ---: |
| Indexed title and channel agree | 6 | 4 |
| Indexed title agrees, channel missing | 134 | 59 |
| Indexed title agrees, channel label needs review | 6 | 16 |
| Indexed title needs review | 6 | 0 |
| Indexed title flags an edition difference | 1 | 2 |
| Watch page inaccessible to the index | 0 | 1 |

The title checks retain visible changes for review. A visual HD upgrade can differ from a remastered audio recording. The follow-up leaves existing IDs such as S797 and S957 in place and retains the historical catalogue and priority queue inputs.

### Playback observed in Chrome Cloud

On 2026-12-06 the local preview used the player from commit `42675ca` (PR #10). For **S508 · Under the Bridge**, YouTube `GLvohMXgcBo` never exposed a Play control. The application reported that player readiness could not be confirmed. One official oEmbed capability request was blocked by the network proxy. These are environment results and do not establish availability in other browsers or regions.

The same track on Spotify (`3d9DChrdc6BOeFsbrZ3Is0`) displayed the expected track and artist and labeled the stream **Preview**. After pressing Play, the UI showed Pause and advanced to an offset of 13 seconds. The recorded status is preview playback, with audibility and full-track playback unverified. The Cloud browser region was not established. Other tracks in the queue were not played.

### Free supplemental sources for missing video IDs

[Supplemental candidate manifest](../data/v3/playback_supplemental_candidates.csv) covers all 810 tracks with no usable video in the historical audit. It records unresolved lookups alongside new pointers. The public Wikidata query used exact title-label lookups, performer credit comparison and the P1651 video identifier. Its results are community-maintained pointers. A separate publisher search checked 36 Vietnamese legacy tracks through official YouTube watch listings and accepted only artist-channel or distributor evidence tied to the track credit. No YouTube search-results page was scraped and no paid API was called.

| Supplemental results by unique track | Legacy | Staged |
| --- | ---: | ---: |
| At least one new video pointer | 68 | 1 |
| Multiple candidate video IDs | 14 | 1 |
| Still without an evidenced video pointer | 474 | 267 |
| Wikidata returned a candidate | 44 | 1 |
| Wikidata had no exact title/performer/video match | 474 | 21 |
| Wikidata batch returned an error | 24 | 24 |
| Wikidata pending after rate limit | 0 | 222 |

The official-source index produced candidates for 24 of the 36 targeted tracks. Of the older 153-track expanded Spotify review, 141 were still missing a video at the start of this pass, and 22 now have at least one supplemental pointer. Examples include the original artist's video and distributor audio for S001 and S002. Several tracks have multiple plausible IDs. A different edition, live performance, karaoke or missing featured credit is kept for review. Making-of and other non-recording material is excluded.

Wikidata returned timeouts, gateway errors and HTTP 429. A retry stopped when it returned `Retry-After: 120`. A slower continuation resumed after that cooldown, retained completed batches and stopped when it was rate-limited again. The manifest explicitly records unavailable batches and the 222 staged tracks left unqueried. MusicBrainz was also sampled for S001/S002. Some lookups returned HTTP 503 and the accessible recordings checked there exposed no linked video. No pointer was attributed to MusicBrainz. [Wikidata music properties](https://www.wikidata.org/wiki/Wikidata:WikiProject_Music) · [Wikidata query guidance](https://www.wikidata.org/wiki/Wikidata:SPARQL_query_service) · [MusicBrainz API](https://musicbrainz.org/doc/MusicBrainz_API)

All supplemental links remain research candidates. Review recording identity, rights and age suitability before any student-facing use. Useful historical and current source evidence conveys nothing about emotional or clinical effectiveness. Both catalogs, the runtime player, recommender and production branch remain unchanged.

To reproduce the Wikidata lookup, run the following from the repository root. The public data will change over time. The candidate and priority CSVs record the evidence observed in this pass.

```sh
PYTHONDONTWRITEBYTECODE=1 python -m scripts.catalog_wikidata --checked-on YYYY-MM-DD --output /tmp/hs-wikidata.csv
node --test
PYTHONDONTWRITEBYTECODE=1 python -m unittest discover -s tests -p 'test_playback_followup.py' -v
```
