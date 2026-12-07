# Goal screening V2.3.0 — 2026-12-07

User-reported S009 mismatch reproduced at rank 4 in old V2.2.0, score 89.1. Original metadata unchanged; C and personal recommender withhold S009 pending independent annotation review. No claim about true lyrical valence is made; no title-based fabricated descriptors. Screen all 1,040 rows on each goal. Positive goals require UPLIFT tag, UPLIFTING mood and stored valence >=0.5; energize additionally energy >=4. Relax/focus require calm/neutral mood, relax/focus label, energy <=3 and no available valence below 0.35. Release/maintain unchanged apart from S009 review hold. Thresholds are provisional engineering choices, not clinical or empirically optimal. Existing labels and valence are historical proxies, not independently verified, so passing is not proof of suitability. No invented lyric theme or audio measurement. A/B/D unchanged for comparison; school review of the complete pool still required before real study. Same survey weights. No DB writes. New draft protocol 2.3 and separate gated intake; main untouched.

## Full-pool screen counts (same synthetic inputs, different goals)
- energize: 182 eligible, 858 withheld
- uplift: 220 eligible, 820 withheld
- calm: 250 eligible, 790 withheld
- focus: 250 eligible, 790 withheld
- release: 1039 eligible, 1 withheld
- maintain: 1039 eligible, 1 withheld

## Reproduced user input
Stress 3, energy 2, tense, energize, ballad. Old top 5: Sau Tất Cả (90.4); Hơn Cả Yêu (89.9); Từ Đó (89.9); Chạm Đáy Nỗi Đau (89.1); Waiting For You (81.9). New top 5: Dynamite (81.7); Rush Hour (Feat. j-hope of BTS) (81.7); Harleys In Hawaii (81.7); Cheap Thrills (81.7); きらり (81.7). Candidate metadata screening only; these are not independently assessed lyric annotations. 36 direct JS assertions, exact A/B/D comparisons across six goals. Browser/DB/actual listener evaluation pending.
