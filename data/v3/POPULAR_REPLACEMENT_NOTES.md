# Popular replacement screening — 2026-12-06

User authorized replacing difficult-to-verify tracks with popular tracks with complete information. Original catalog retained for audit; no production replacement applied yet.

Source: https://github.com/shainamighty/spotify-sql-analytics/blob/main/cleaned_dataset.csv (blob 9c75460234cad692ca72a34d796c8e71cd01e957; 20,594 parsed rows). The source has historical YouTube views but no Spotify track ID or video URL. Cross-matched the existing 476 draft additions on normalized title and artist and compared tempo within 1 BPM, energy and valence within 0.01; required at least one million historical views, licensed/official flags, non-explicit Spotify flag, no normalized title/artist or stored track ID duplicate with legacy catalog. 110 candidates passed. These thresholds are project choices, not external standards. Matching features across Spotify-derived sources is not independent validation. The video license flags do not grant the project redistribution rights. Genre mapping needs review (e.g. Dark Necessities and How to Save a Life have implausible inherited genre labels). No mood or goal effectiveness is verified.

Five additional legacy songs among 116 unresolved have plausible matching title/artist rows with official licensed video flags and complete numeric features; these are not confirmed recording matches because this source lacks track IDs. Views are historical and must not be presented as current.
- S057 Unity — TheFatRat: 240818982
- S601 Flowers — Miley Cyrus: 154519342
- S030 Alright — Kendrick Lamar: 162336573
- S193 Juice — Lizzo: 119140763
- S270 Golden — Harry Styles: 214177834

Next: verify recording identity and rights, review content suitability and genre distribution, preserve Vietnam/instrumental coverage, and only then create replacement mapping and eligible catalog. 110+5 is not equivalent to 115 verified songs. No new feature values have been published in this shortlist.