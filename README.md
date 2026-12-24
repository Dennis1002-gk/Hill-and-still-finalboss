# HILL AND STILL
### Find Your Own Rhythm

Ứng dụng nghiên cứu âm nhạc cá nhân hóa hỗ trợ điều hòa cảm xúc ở học sinh THPT — STEMPETITION 2026–2027, THPT FPT Quy Nhơn.

**[Website chính thức](https://hillandstill.vercel.app/)** · [Thuật toán](#thuật-toán) · [Phương pháp](#phương-pháp-nghiên-cứu) · [Tài liệu](#tài-liệu-và-minh-chứng)

## Tổng quan

HILL AND STILL khảo sát khả năng lựa chọn âm nhạc dựa trên trạng thái hiện tại, mục tiêu cảm xúc và sở thích. Đây là công cụ nghiên cứu, không phải công cụ chẩn đoán hay điều trị.

| Thành phần | Quy mô |
|---|---:|
| Thư viện nghe nhạc | 1.524 bản thu |
| Kho gợi ý nghiên cứu | 1.040 bài |
| Bài trong kho gợi ý có ánh xạ nguồn phát chính | 1.008 |
| Mẫu DEAM dùng nghiên cứu học máy | 1.802 |

Số liệu danh mục kiểm đếm từ commit Production `6fcb88a`. Ánh xạ nguồn phát không bảo đảm phát thành công; metadata có mức độ tin cậy khác nhau.

## Thuật toán

Tên dưới đây là tên trình bày mới, không thay đổi mã nhóm, công thức, phiên bản hoặc hành vi hệ thống.

| Mã | Tên | Phương pháp |
|---|---|---|
| A | **HS Anchor** | Danh sách tham chiếu cố định |
| B | **HS Affinity** | Xếp hạng theo sở thích thể loại |
| C | **HS Resonance** | Cá nhân hóa theo trạng thái, mục tiêu và sở thích |
| D | **HS Stillness** | Điều kiện đối chứng không gợi ý nhạc (không phải thuật toán xếp hạng) |

### HS Resonance — V2.3.0

```math
Score = 0.2111S + 0.4350G + 0.3539P
```

S = StateFit; G = GoalFit; P = PreferenceFit. Các trọng số thiết kế dựa trên khảo sát lịch sử, chưa chứng minh tối ưu. Bộ lọc mục tiêu sàng lọc ứng viên trước khi xếp hạng; tối đa 5 gợi ý. Điểm phù hợp không phải xác suất cải thiện cảm xúc.

[Mã nguồn](ai/recommender.js) · [Căn cứ trọng số](docs/ALGORITHM_WEIGHTS_V22.md) · [Bộ lọc mục tiêu](docs/GOAL_SCREEN_V23.md)

### HS Affective Lab — nghiên cứu học máy độc lập

Extra Trees V1 và LightGBM V2 nghiên cứu dự đoán valence/arousal từ DEAM. Chưa tích hợp vào HS Resonance; không đồng nghĩa với dự đoán thay đổi cảm xúc của người nghe.

## Phương pháp nghiên cứu

Đồng thuận tự nguyện → đánh giá trước → tự chọn A/B/C/D → trải nghiệm tự chọn → đánh giá sau → lưu kết quả.

- Stress: 0–10; Energy: 1–5.
- Không bắt buộc nghe nhạc hoặc thời lượng tối thiểu.
- Phản hồi từng bài là tùy chọn.
- Tự chọn nhóm và mức tiếp xúc không chuẩn hóa hạn chế suy luận nhân quả.
- Người dưới 18 tuổi cần đồng thuận phù hợp của phụ huynh/người giám hộ; triển khai dưới sự hướng dẫn của giáo viên.
- Không trộn dữ liệu thử hoặc giao thức lịch sử với đợt khảo sát chính thức.

## Kiến trúc

```mermaid
flowchart LR
  U[Website] --> R[HS Resonance / A-B-C-D]
  K[Kho 1040 bài] --> R
  L[Thư viện 1524 bản thu] --> P[Trình phát]
  R --> P
  U --> API[API nghiên cứu]
  API --> DB[(Supabase)]
```

| Thành phần | Vị trí |
|---|---|
| Giao diện | index.html, app.js, assets/ |
| Thuật toán | ai/ |
| Danh mục và minh chứng dữ liệu | data/ |
| API và kiểm tra phiên | api/, research/ |
| Kiểm thử và tái lập | tests/, scripts/ |
| Tài liệu khoa học | docs/ |

Production đang bật lưu dữ liệu thật. Supabase có hai bảng chính: `research_results` và `recommendation_feedback`. Không công bố dữ liệu cá nhân hoặc khóa bí mật trong GitHub.

## Tài liệu và minh chứng

- [Đặc tả thuật toán lịch sử](docs/ALGORITHM_SPEC_V2.md)
- [Kiểm chứng đặc trưng](docs/V3_FEATURE_COMPLETION_REPORT.md)
- [Danh mục bản thu](data/v3/listening_editions_1524.csv)
- [Nguồn phát](docs/V3_PLAYBACK_HANDOFF.md)
- [Giao thức nghiên cứu lịch sử](docs/RESEARCH_PILOT.md) — đối chiếu với quy trình LIVE ở trên.
- [Giới hạn nghiên cứu](docs/RESEARCH_LIMITATIONS.md)
- [DEAM](https://cvml.unige.ch/databases/DEAM/) · [Aljanaki et al., 2017](https://doi.org/10.1371/journal.pone.0173392)
- [Lịch sử README đầy đủ và kết quả kỹ thuật trước đây](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/6fcb88ab3912f796a7c972e1c571991aae929f03/README.md)

## Phát triển an toàn

Chạy giao diện tĩnh bằng `python -m http.server 8000`; API serverless cần môi trường tương thích. Thử nghiệm trên Preview với dữ liệu riêng. Không thay đổi thuật toán, danh mục hoặc giao thức Production giữa đợt thu thập nếu chưa lập kế hoạch phiên bản hóa.

**HILL AND STILL — Find Your Own Rhythm**
