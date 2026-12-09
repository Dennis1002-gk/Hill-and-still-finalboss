# Historical development and V2.2 documentation

Archived development instructions and V2.2 setup, preserved verbatim for reproducibility. These are not the current deployment instructions. Use the root README.md and PROJECT_PROGRESS.md for current status.

## Original file: `CODEX_HANDOFF.md`

[Original at pinned commit](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/0da243b76a8ffb4a0b147e60ad6818ef46056025/CODEX_HANDOFF.md)

# HILL AND STILL — Codex engineering handoff
Date: 2026-12-06. Base branch: library-v3-clean-audit. Production main must remain unchanged.

## Current state
The branch serves an isolated 1,040-track metadata preview; the 476 proposed additions are staging only, not a finalized V3 library. No clinical efficacy or independently verified emotional outcomes are established.
- app.js: listening buttons in Top 5 and My Music; stops playback on navigation, new session, refresh and quiet-rest start.
- playback.js: one third-party iframe, YouTube first when a historical ID exists, Spotify otherwise, explicit search links when neither exists.
- data/playback-links.js: 727 Spotify ID candidates, 26 YouTube ID candidates, all historical source matches; availability, correct recording and embeddability are not live-validated.
- index.html: loads playback scripts. Some old UI copy remains inconsistent with playback feature.
- data/v3/: audit manifests, expanded review, popularity screening, provenance notes. 1,516 total candidate entries including 476 additions. Do not treat them as finalized or validated. Do not alter research data or invent features.

## Codex work package
1. Pull latest branch, create a separate engineering branch from it (e.g. codex/playback-v3), inspect changes and existing test setup. Avoid concurrent edits on same files.
2. Test the actual static site in a browser via local HTTP on desktop and mobile sizes. Validate Top 5 and My Music buttons, title/artist correspondence, one active iframe, provider switching, closing, navigation, favorites, refresh, blocked/unavailable video fallback. Check JS errors and regressions. Fix inconsistent UI copy and any lifecycle issues.
3. Keep D quiet-rest condition silent; stop any player before D starts; avoid counting opening an iframe as evidence of listening. Do not send preview research data or change condition assignment, scoring weights, consent, or Supabase.
4. Improve playback reliability via official YouTube embed mechanisms; handle autoplay restrictions and errors honestly. Preserve player branding/controls and ads, no audio extraction, no shared Premium or forced sign-in. Keep volume user controlled. Do not send mood/stress responses to external services.
5. For additional video IDs, use official YouTube Data API if authorized (server-side or offline, never publish credentials). Store per-track source, video ID, title/channel, check date and embeddability result; do not guess IDs or select first search result blindly. Preserve external search links for unknown matches. If quota/credentials missing, record blocker, don't claim completion.
6. Keep 1,040 legacy tracks unchanged and 476 additions staged until separate catalog review. Do not train on Spotify content or redistribute restricted data; review applicable rights and policies. Do not claim video license flag grants reuse rights.
7. Add automated tests where feasible and a reproducible manual test report, including actual tested IDs and browser limitations. Report counts by verified/unverified playback and provider; distinguish static tests from live playback tests.
8. Open a draft PR back to library-v3-clean-audit with summary, tests, blockers and changed files; no merge to main or production deployment without owner approval.

## Research workstream
ChatGPT continues data provenance, catalog eligibility, genre cleanup, and experimental methodology separately when invoked. Use GitHub commits and PR as shared state. No autonomous agent-to-agent connection is assumed. Owner needs to launch/assign the Codex task once, then share the PR or commit for review.

---

## Original file: `CODEX_CATALOG_TASK.md`

[Original at pinned commit](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/0da243b76a8ffb4a0b147e60ad6818ef46056025/CODEX_CATALOG_TASK.md)

# Codex task 02 — Full catalog playback data matching (no paid API)
2026-12-06. Pull library-v3-clean-audit. Keep PR #10 playback engineering separate; use a new branch for catalog processing. No merge to main or production changes.

Inputs:
- data/v3/library_clean_audit.csv (1040 served legacy entries)
- research/HILL_AND_STILL_genre_balance_additions.csv (476 staged candidates)
- data/v3/source_match_manifest.csv, expanded_153_review.csv, full_catalog_popularity_audit.csv
- data/playback-links.js (727 historical Spotify IDs, 26 historical YouTube IDs)
- data/v3/youtube_candidate_batch_02.csv, batch_03.csv, batch_04.csv (historical candidates, not live verified)
- public source: https://github.com/connoraking/Spotify-YouTube-Multiavariate-Analysis/blob/main/Spotify_Youtube.csv (resolve actual branch if needed); original Kaggle dataset https://www.kaggle.com/datasets/salvatorerastelli/spotify-and-youtube . Review applicable source licenses and provider terms before reuse.

Tasks:
1. Obtain public dataset through supported download if accessible. Parse full CSV with a real CSV parser supporting multiline quoted descriptions; do not use physical-line slicing. Only retain necessary metadata, not lyrics/descriptions. Record exact source, revision, row counts, and errors.
2. Match all 1516 candidates using exact stored Spotify ID first, then normalized title + artist with explicit version checks. Preserve ambiguity; no invented IDs, no conflating remixes/live/cover recordings. Compare official video/channel evidence and source flags. Reconcile prior batches and identify duplicates.
3. Produce a candidate manifest with HS_ID, catalog, title, artist, Spotify ID, YouTube ID, source, match basis, version conflict, historical views, confidence, and live embeddability status. Separate historical matches from independently verified IDs, unknowns and conflicts. Report unique track counts, not number of rows.
4. Use only permitted official mechanisms and public data; no paid API, no credential extraction, no bypassing rate limits or access restrictions. If live playback/identity cannot be verified, report not verified. Do not use scraping of YouTube search results as a substitute for an API. Keep explicit search links for unknown tracks. Do not claim popular videos are safe or effective emotional interventions.
5. Audit both catalog groups for duplicate recordings, missing metadata, suspect genre, conflicting sources and rights. Produce a proposed selection/replacement manifest, not silent deletions or fabricated values. Preserve 1040 current served tracks and 476 staged tracks until review.
6. Save reproducible scripts, tests, report with counts, and staged manifests on new branch; open draft PR to library-v3-clean-audit. Do not modify app.js/playback.js or deploy production. If sources unavailable, document blocker and complete what is possible.
ChatGPT will review source quality, catalog eligibility, research methodology, and proposed selection. No need to ask owner about ordinary engineering decisions.

---

## Original file: `CODEX_FEATURE_COMPLETION.md`

[Original at pinned commit](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/0da243b76a8ffb4a0b147e60ad6818ef46056025/CODEX_FEATURE_COMPLETION.md)

# Codex task 03 — Complete the V3 feature evidence table
Date: 2026-12-06. Base: library-v3-clean-audit. No main changes, no production deployment, no paid APIs. This is a data-quality task separate from PR #10/11 playback. Use a separate branch from latest base; retain all original records.

## Inputs already created
- data/v3/feature_staging_1516.csv (commit d6578d6): 1516 unique tracks; original candidate values consolidated without manufacturing missing numbers.
- data/v3/feature_source_locator_batch01.csv (commit e2239f9): 822 source record references across 539 tracks, 445 tracks with exact stored ID/title/artist references. All 822 rows contain 13 numerical fields in the referenced snapshot, not independently verified. Source data reuse remains pending.
- data/v3/source_match_manifest.csv, expanded_153_review.csv, library_clean_audit.csv, research/HILL_AND_STILL_genre_balance_additions.csv.
- research/V3_ALGORITHM_VALIDATION_PROTOCOL.md: distinguish audio feature estimates, listener annotations and outcomes.

## Retrieve and complete permitted feature data
1. Use robust CSV parser, pinned source revisions and SHA-256, inspect source licenses/terms and preserve provenance. Prior source locations are in data/v3/SOURCE_MATCH_NOTES.md. In particular the 114000-row SpotifyTracks2022 mirror, 32833-row TidyTuesday Spotify table, Vietnam and Music-Mood-Classifier tables. Do not assume a mirror license overrides rights or Spotify's developer terms. No Spotify content ingestion into AI/ML training; do not redistribute restricted data. If reuse is uncertain, output only source pointers, availability and review status to the public repository; keep any permitted source working files local, never commit secrets or copyrighted audio. Use no scraping/bypass of access restrictions. 
2. Join exact track ID and normalized title/artist plus recording edition first. Candidate-only title matches, conflicts, alternate versions and missing fields must remain explicitly marked. Do not select an arbitrary recording. Preserve multiple candidates and field-level disagreement. Maintain raw scales and units (energy 0–1; legacy 1–5 bin; BPM decimals; loudness dB; duration ms; key 0–11 or unknown; mode 0/1; time signature source integer). Record source name, revision/blob, row locator, field, value if reuse permitted, unit, method, confidence, source agreement, and rights status.
3. Fill recoverable BPM, raw energy, valence proxy, loudness, danceability, acousticness, instrumentalness, speechiness, liveness, duration, key, mode, time signature, historical popularity and explicit flag. Separate recorded country/genre from guesses. Do not infer vocals solely from instrumentalness, and don't equate audio energy or Spotify valence with annotated human arousal/valence.
4. Independently sourced option: DEAM official dataset https://cvml.unige.ch/databases/DEAM/ (1802 annotated excerpts/tracks) and metadata. Match actual recording/segment IDs only; no nearest-title copying. Use official source scales and annotation spread/count if available. If no match, leave arousal unknown; do not transfer across recordings. Identify authorized/open audio alternatives for direct feature extraction via Essentia https://essentia.upf.edu/documentation.html or other licensed tools. Only analyze audio that may be lawfully obtained and analyzed. Keep extractor features distinct from provider features unless calibrated. For annotation/goal validation, propose separate consented school-approved listening study, not fabricated listener data.
5. Correct schema ambiguity: distinguish audio valence proxy from annotated perceived valence, perceived arousal from felt arousal, vocal presence from lyrical content, content suitability from explicit flag, popularity snapshot from current popularity. Keep mood as heuristic, goal as unvalidated hypothesis. Familiarity and personal response are participant-specific and not static track attributes. Unknown is null not 0.
6. Deliver reproducible script + tests + coverage report by field and genre, before/after counts, exact-ID vs candidates/conflicts, missing counts, eligible counts under documented rights and evidence gates. Preserve all 1516 entries with separate recommendation/research eligibility; do not silently replace/delete songs. Do not claim every feature is objectively verified just because present or source-consistent. Require school-appropriate content review before student-facing rollout.
7. Commit safe outputs and documentation to new draft PR into library-v3-clean-audit. Keep algorithm, website, research submissions unchanged. If source access or rights prevent completing values, report exact blockers and finish all allowed work. No paid service required.

---

## Original file: `docs/README.md`

[Original at pinned commit](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/0da243b76a8ffb4a0b147e60ad6818ef46056025/docs/README.md)

# HILL AND STILL — V2.2 Research Website

**Tagline:** Find Your Own Rhythm.

Một website tĩnh dùng để trình diễn và kiểm tra mô hình gợi ý âm nhạc theo trạng thái, mục tiêu và sở thích cá nhân. Phiên bản V2.2 giữ bố cục MAIN và DISCOVER của V2.1, đồng thời chuẩn hóa kiểu chữ tiếng Việt, xử lý ngắt dòng và tăng khả năng đọc trên màn hình nhỏ.

## 1. Cấu trúc dự án

```text
HILL_AND_STILL_V2/
├── index.html
├── style.css
├── app.js
├── supabase-config.js
├── ai/
│   └── recommender.js
├── data/
│   └── sounds.js
├── assets/
│   ├── hero-soundscape.svg
│   └── cover-*.svg
├── docs/
│   ├── ALGORITHM_SPEC_V2.md
│   ├── DATA_AUDIT.md
│   ├── RESEARCH_LIMITATIONS.md
│   ├── SUPABASE_SETUP.md
│   └── songs-300.csv
└── tests/
    ├── recommender.test.js
    └── full-library-audit.test.js
```

## 2. Chạy website

- Cách đơn giản: mở `index.html` bằng Chrome hoặc Edge.
- Cách ổn định hơn: dùng VS Code Live Server hoặc một static hosting như GitHub Pages.
- Không cần cài Node.js để người tham gia sử dụng website. Node.js chỉ cần để chạy các bài test.

## 3. Đưa lên GitHub mới

1. Tạo repository mới, ví dụ `hill-and-still-v2`.
2. Giải nén ZIP này.
3. Mở thư mục `HILL_AND_STILL_V2` và tải **toàn bộ nội dung bên trong** lên root của repository (không tải thêm một lớp thư mục lồng nhau).
4. Commit các file.
5. Nếu muốn xuất bản qua GitHub Pages: vào Settings → Pages → Deploy from a branch → `main` → `/ (root)` → Save.
6. Mở URL Pages được GitHub cấp để kiểm tra.

## 4. Supabase

`supabase-config.js` đang dùng Project URL và Publishable key của dự án Supabase hiện tại. Publishable key được thiết kế để dùng ở trình duyệt; tuyệt đối không thay bằng `service_role` hoặc database password.

Website dùng:

- RPC: `next_hs_participant_code`
- Table: `public.hs_discover_submissions`
- Các cột: `participant_code`, `condition`, `pre_discover`, `discover_data`, `post_discover`, `consent_to_submit`, `created_at`

Giữ RLS bật. Chỉ cho phép INSERT khi `consent_to_submit = true`; không cấp SELECT cho người dùng ẩn danh. Nếu tạo dự án Supabase mới, xem `docs/SUPABASE_SETUP.md` trước khi cấu hình.

## 5. Thuật toán và điều kiện nghiên cứu

- A: bộ 5 bài tham chiếu cố định, được chọn theo các nhóm thể loại; đây không phải playlist trung tính cảm xúc đã được kiểm định.
- B: chỉ xếp hạng theo thể loại yêu thích.
- C: kết hợp trạng thái hiện tại, mục tiêu cảm xúc và sở thích âm nhạc. B/C cho phép tạo lại danh sách bằng lấy mẫu có trọng số trong nhóm bài có điểm cao; số lần tạo lại và từng danh sách đã hiển thị được lưu trong payload nghiên cứu.
- D: nghỉ yên tĩnh 2 phút, không tạo danh sách nhạc.

V2 là thuật toán gợi ý theo luật (rule-based content matching), không phải mô hình machine learning đã huấn luyện. Điểm xếp hạng là chỉ số tương thích nội bộ, không phải xác suất hoặc hiệu quả trị liệu.

## 6. Giới hạn dữ liệu và diễn giải

- Thư viện gồm 300 bản ghi theo bảng dữ liệu nhóm cung cấp.
- Valence được để `null` vì cả 300 giá trị ban đầu đều là `NA`; thuật toán tự bỏ qua Valence.
- Các trường BPM, Energy, Mood, Goal và Confidence được giữ theo dữ liệu nguồn nhóm cung cấp. Nhãn `Editorial`/Confidence không tự động chứng minh các giá trị đã được xác minh độc lập.
- Website không có trình phát nhạc. Payload gửi Supabase luôn ghi `audio_played: false`.
- Thời lượng trải nghiệm hiện chưa đồng nhất: A/B/C không giới hạn thời gian xem danh sách, trong khi D có bộ đếm nghỉ 2 phút. Đây là yếu tố gây nhiễu khi so sánh các điều kiện; cần chuẩn hóa và thử nghiệm trước nếu muốn so sánh công bằng, hoặc nêu rõ giới hạn khi phân tích.
- Do chưa có phiên nghe nhạc thực tế, kết quả chỉ dùng để đánh giá cách đề xuất, mức độ phù hợp và hài lòng với gợi ý; không kết luận việc nghe nhạc làm thay đổi cảm xúc.
- Trước khi thu thập dữ liệu từ học sinh vị thành niên, nhóm cần tuân thủ quy định đồng thuận/đồng ý tham gia của nhà trường và phụ huynh/người giám hộ khi áp dụng.

## 7. Kiểm tra dữ liệu

Kết quả audit cấu trúc 300 bản ghi nằm trong `docs/DATA_AUDIT.md`. Đây là kiểm tra định dạng, ID và dữ liệu thiếu; không phải xác minh độc lập độ chính xác các chỉ số âm nhạc.

## 8. Giao diện V2.2

- Trang MAIN bỏ khối “THE IDEA” và chú thích dài về phiên bản nghiên cứu; giữ lại hướng dẫn “HOW IT WORKS” theo bố cục ba bước.
- Trang DISCOVER được chia thành hai nhóm trực quan: trạng thái hiện tại (Stress, Energy, Mood) và định hướng (Goal, Genre, Condition).
- Có chỉ báo quy trình ba bước và số lượng 300 bài trong thư viện.
- Bố cục tự chuyển sang một cột trên màn hình nhỏ; mọi ID điều khiển trong `app.js` được giữ nguyên.

## 9. Chạy kiểm thử

Cài Node.js rồi chạy tại thư mục dự án:

```bash
node tests/recommender.test.js
node tests/full-library-audit.test.js
```

Hai bài test kiểm tra logic A/B/C/D, chuẩn hóa schema 13 cột, xử lý Valence thiếu, ID và tổng số 300 bài. Chúng không thay thế kiểm thử trình duyệt và Supabase thật.


## 10. Kiểu chữ và bố cục V2.2

- Dùng Be Vietnam Pro cho văn bản và tiêu đề để hiển thị dấu tiếng Việt đồng nhất; có fallback Segoe UI/Arial khi ngoại tuyến.
- Điều chỉnh chiều rộng và cách ngắt dòng của tiêu đề HOW IT WORKS; cụm “bắt đầu” được giữ cùng nhau.
- Chuẩn hóa line-height, kích thước chữ của biểu mẫu, mô tả, thẻ gợi ý và nút bấm.
- Tinh chỉnh breakpoint điện thoại để hạn chế tiêu đề/nhãn bị ngắt khó đọc.
