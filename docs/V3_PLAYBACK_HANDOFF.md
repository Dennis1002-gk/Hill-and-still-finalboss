# V3 listening integration

Updated 2026-12-07 (Vietnam time) · Work/Codex · branch `codex/full-catalog-listening` · [draft PR #14](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/14)

**My Music → Thư viện nghe nhạc V3** displays 1,524 active recordings, with accent-insensitive search and 24 tracks per page. The existing 1,040-track recommendation pool, scoring, and research flow are unaffected.

| Source coverage | Tracks |
| --- | ---: |
| At least one mapped provider | 1,524 |
| Spotify | 1,283 |
| YouTube | 1,109 |
| Both | 868 |
| Search links only | 0 |

- Spotify includes 476 stored identifiers recovered from staged rows. These identifiers are historical pointers, as are the 727 legacy mappings. A separate check examined 370 candidate track pages, 369 with provider metadata. [70 added mappings](../data/v3/listening_spotify_evidence.csv) had one exact title/artist candidate and no unresolved alternate IDs or edition flags under the checked rules. 65 tracks had multiple exact matches among those reviewed and were held for recording-edition review.
- Initial pass: 295 distinct YouTube IDs checked via official oEmbed, with 293 metadata responses, one 401 and one 404. [257 additions](../data/v3/listening_youtube_evidence.csv) combine historical stored-ID pairs with official channel evidence (206), previously audited publisher candidates (20), and separately reviewed official watch pages (31). Title/channel/release evidence is an identity check. Live embed behavior and full duration require browser playback observations.
- [32 unresolved tracks](../data/v3/listening_unmapped.csv) retain title/artist search links. Some have ambiguous releases, unsupported providers, or lack performer details required to identify the recording.
- Browser smoke test on preview commit `5eb47db`: opened My Music, saw 1,516 entries and 64 pages, moved to page 2, searched without accents, opened the YouTube iframe for Nàng Thơ, switched Hey There Delilah to its exact Spotify iframe, and checked the empty search state and player cleanup. This test observed player integration, not audio start, duration or regional coverage. Existing Node catalog/recommender suites and nine Python tests passed.
- Chat handoff: use the unresolved list to independently look up official releases, starting with Vietnamese titles. Return `HS_ID`, watch link, title, publisher and version evidence in a separate audit-only PR. Keep playback and generated website catalog files on Work's branch. Keep metadata/model work on the research branch.

## Follow-up pass · 2026-12-07

- Read the updated shared coordination file and the open PRs. The research metadata audit remains in PR #13. Changes in this pass are limited to playback source evidence and the unresolved queue in PR #14.
- Searched for all 191 previously unresolved entries, did targeted follow-up on ambiguous results, and checked provider metadata on shortlisted candidates. Added 152 YouTube mappings. Search results or matching titles alone were insufficient. Compared the watch page and YouTube oEmbed title and channel, reviewed the version, and retried transport errors. For S051, Monstercat's original release uses “New World” with Hoaprox and Rogue, while the catalog has “The New World” with Hoaprox.
- Checked 77 Spotify candidates for tracks left out of the first YouTube pass. No additional Spotify-only mapping survived the final combined review.
- The 39 remaining entries have a review status in the queue. For example, *Clair de Lune* lists the composer without identifying a performance, *Người Đàn Bà Hóa Đá* returned live recordings, and one candidate for *Cuộc Gọi Cuối* returned a different artist. Keep search available for these entries until a recording or a corrected catalog credit can be confirmed.
- Node catalog integrity and recommendation tests and nine Python tests passed. Source metadata checks do not establish playback duration, country availability, or absence of ads.

## Release and credit reconciliation · 2026-12-07

Coverage is now **1,484 of 1,516** with an embed mapping (1,274 Spotify, 444 YouTube, 234 both). The 32 remaining entries retain search links and a review reason.

| Catalog entry | Release evidence |
| --- | --- |
| S025 · Thiên Đàng | Spotify identifies Wowy and JoliPoli on the 2020 single, independently corroborated by [Apple Music](https://music.apple.com/us/album/thi%C3%AAn-%C4%91%C3%A0ng-feat-jolipoli-single/1535969711). The earlier video candidate was a live performance. |
| S084 · 1/1 | The official [2004 remaster](https://www.youtube.com/watch?v=fcwNdkqDJys) preserves Brian Eno's original *Ambient 1* recording. The catalog does not specify a particular mastering. |
| S085 · An Ending (Ascent) | The official [2019 remaster](https://www.youtube.com/watch?v=OlaTeXX3uH8) preserves the original *Apollo* recording. The catalog does not specify a particular mastering. |
| S088 · Rhubarb | Warp lists [#3](https://aphextwin.bandcamp.com/track/3) as the original album track, commonly called Rhubarb. [The released recording](https://www.youtube.com/watch?v=BiGMDCV3VbU) is distinct from the orchestral rework. |
| S128 · Người Lạ Thoáng Qua | The [Euphoria Media Group upload](https://www.youtube.com/watch?v=O6CBBcaIcm4) credits Đinh Tùng Huy, matching the [single](https://music.apple.com/us/song/1804536544). |
| S216 · Đố Anh Đoán Được | [Official music video](https://www.youtube.com/watch?v=9yNEi6WBVFk) on Bích Phương's channel. |
| S242 · Lời Tạm Biệt Chưa Nói | The [label upload](https://www.youtube.com/watch?v=rTBisJn155Q) includes Kai Đinh in the display credits. [Release credits](https://music.apple.com/us/song/1824692769) identify GREY D and Orange as vocalists and Kai Đinh as songwriter. |

Keep the identity issues separate from playback. For S142 the [official upload](https://www.youtube.com/watch?v=gOtfJ151ue4) credits KHOA, Kay Trần and Duck V, while the catalog identifies Khoa Vũ and Kay Trần. For S247 the [Sony-supplied track](https://www.youtube.com/watch?v=bFih02b3F8o) specifically credits Minh Vương M4U and Thùy Chi. The current catalog names the group, so the exact edition still needs review.

## Second-provider pass · 2026-12-07

- Searched the 1,040 formerly Spotify-only tracks for an official YouTube counterpart. Reused eligible pointers from the prior playback audit. Checked 1,266 distinct video IDs with YouTube oEmbed (1,265 metadata, 1 HTTP 404).
- Added YouTube to **624** tracks (376 in the 1,040-track recommendation pool). Required agreement between the catalog and provider on track title and artist, an official artist or distributor source, edition consistency, and a unique video ID. Conflicting editions and uncertain credits keep the original source. Each addition has a row in [YouTube source evidence](../data/v3/listening_youtube_evidence.csv).
- **1,068** tracks now have YouTube and **1,274** have Spotify, including **858** with both. **416** are Spotify-only. In the existing player, YouTube is selected first when present and Spotify remains available on player error. This pass did not change the 32 search-only rows.
- Node catalog and recommender suites, nine Python tests and a before/after source audit passed. The audit checked that all pre-existing sources were preserved and all new IDs had evidence. Platform metadata checks do not establish whether each video will play, play in full, or be ad-free.

## V3 release · 2026-12-07

- Applied the owner-confirmed decisions in [Chat PR #15](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/15), pinned at `019dffb`. The [recording decisions](../data/v3/listening_editions_1524.csv) include 32 reconciled slots and eight owner-requested songs. Each revised recording gets a fresh ID. The previous rows and descriptors remain in the historical staging table and the existing A/B/C/D recommendation pool.
- Seven classical works now have named performers. For Bach BWV 1052, the catalog key is corrected to D minor and the selected YouTube source is the 1957 Gould/Bernstein recording from Sony Classical. The Spotify candidate in PR #15 instead credits Mitropoulos and is excluded as a fallback for this slot.
- The official live releases selected for *Người Đàn Bà Hóa Đá* and *Hoang Mang* are labeled in the UI. BPM, energy and other audio features have not been measured for these editions. New recordings do not inherit historical measurements and are excluded from the frozen recommendation pool.
- The Jamendo proposals lacked a verified playback source in the supported providers. Replacements use directly verified official artist/distributor publications or exact Spotify track metadata. *Một Đêm Say (X)* by Thịnh Suy was already present as S378, so the old S112 slot uses Thịnh Suy's *Thắc Mắc (MĐX)*. The original *Tết Đong Đầy* candidate in PR #15 had unresolved rights evidence, so its slot uses KHOA and A6lonely's separately verified single *Tết Đong Đầy 6*.
- All eight requested additions have checked YouTube oEmbed metadata, including *Tình Cờ* on SpaceSpeakers Label. All four pre-existing requests stay on their existing IDs. Added YouTube for *Die With A Smile* (S406) and for George Benson's *Nothing's Gonna Change My Love for You* (S1314). Their Spotify IDs are preserved.
- All 1,524 active recordings have at least one mapped provider. YouTube is preferred, with Spotify selected automatically on a YouTube player error when the same recording has both sources. The web app requires no Premium account; providers may show ads, restrict individual embeds by region, or serve Spotify previews. oEmbed and provider credits validate mappings but do not establish full-duration playback.
- Regenerate with `python scripts/build_listening_catalog.py`. The generator checks catalog size, duplicate identities and provider IDs, evidence, and reconciliation coverage. Full library and recommender Node tests and nine Python tests passed.
