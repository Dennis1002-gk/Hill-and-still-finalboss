# Follow-up: recording candidates and VA source overlap (2026-12-06)

## Expanded recording candidates

Opened all 59 exact Spotify URLs belonging to 37 catalog entries in expanded_153_review.csv. Indexed title and credit only; full page text, ISRC, audio and current playback were not available. 41 IDs match displayed title/credit; 2 aliases need review, 5 missing credits, 1 edition mismatch, 6 performer reviews, 3 inaccessible URLs, 1 missing indexed title. 17 catalog entries have exactly one metadata-matching candidate, 12 have multiple, 8 have none. No recording independently verified. Of 20 single-candidate entries, 15 title/credit matches, 5 require review. The remaining 116 entries without expanded candidates were not searched in this pass. See the two CSVs for every URL and result.

Eight source feature conflicts are retained in a separate queue. Original per-source values have not been reconciled; do not average conflicts or relabel them as verified.

## Actual external dataset crossmatch

Read the complete source ID list from MusAV, blob 532d7568fdeb7eaa20c8f2cc9fe213bc377fa596 (2,100 distinct IDs in annotated chunks), and MER-Dataset.csv from Talaghat et al., blob ba1a2715fc6e828955885af0fad9adec7d7dbd05 (9,087 unique Spotify IDs). Joined exactly against 1,598 distinct stored/candidate IDs across all 1,516 HS tracks; no fuzzy matching. 12 HS IDs overlap the MusAV chunk pool, including 4 candidate-only IDs, 8 stored IDs. Membership is not proof of a valid individual comparison; MusAV provides relative pair judgments rather than absolute per-song scores. The source paper reports 2,092 track previews; the distributed chunk-ID list has 2,100. Need to inspect pair-level annotations, agreement and availability.

One HS entry (S471, Sparks, Coldplay) matches the Talaghat dataset by stored ID and title/artist. Raw values V=-0.163081281, A=-0.643957258; source split validation. Full source raw range V=-2.148097204 to 1.546714445; A=-2.333604153 to 2.755090781. Label provenance and scale transformation need verification; do not normalize by observed extrema or describe as human-rated without evidence. No validated absolute VA imported. No clinical effect established.

Sources:
- https://mtg.github.io/musav-dataset/ (relative annotations, CC BY-NC-SA 4.0 metadata)
- https://github.com/MTG/musav-dataset/blob/main/data/audio.chunk_000-006.songids (check repository branch if link changes)
- https://github.com/alitalaghat/multi-modal-music-emotion-dataset/blob/main/MER-Dataset.csv
- https://ieeexplore.ieee.org/document/11177191/
- https://github.com/HuiZhangDB/PMEmo (794 clips, direct annotations; original dataset archive not downloaded)
- https://cvml.unige.ch/databases/DEAM/ (1,802 excerpts/full songs; catalog join pending)
- https://cms.mus.cam.ac.uk/datasets/globalmood/ (mood-tag ratings; not interchangeable with absolute VA)

All records stay pending strict AEP readiness. No changes to website, source catalog, or old research data.