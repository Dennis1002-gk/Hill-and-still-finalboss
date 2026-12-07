# HILL AND STILL

**Find Your Own Rhythm**

*Ứng dụng âm nhạc cá nhân hóa giúp hỗ trợ điều hòa cảm xúc ở học sinh trung học phổ thông.*

STEMPETITION 2026–2027 · THPT FPT Quy Nhơn · Nghiên cứu khoa học

[**Trải nghiệm website**](https://hillandstillfinalbosssiuu-d304fxshk-dennis1002-gk.vercel.app/) · [**Phương pháp nghiên cứu**](#phương-pháp-nghiên-cứu) · [**Kết-quả-và-minh-chứng**](#kết-quả-và-minh-chứng)

> Bản trình diễn ngày 07/12/2026. Nghe nhạc và khám phá tự do; chức năng thu thập dữ liệu của đợt nghiên cứu mới chưa mở. Không phải công cụ chẩn đoán hoặc điều trị.

## 1. Vấn đề và giải pháp

Nghe nhạc theo sở thích không nhất thiết đáp ứng trạng thái cảm xúc mà người nghe mong muốn. HILL AND STILL kết hợp trạng thái hiện tại, mục tiêu cảm xúc và sở thích để xếp hạng bài hát; đồng thời thiết kế quy trình tự đánh giá trước và sau trải nghiệm nhằm kiểm chứng giả thuyết nghiên cứu.

```mermaid
flowchart LR
    A["Trạng thái hiện tại"] --> D["Thuật toán V2"]
    B["Mục tiêu cảm xúc"] --> D
    C["Sở thích âm nhạc"] --> D
    E["Kho nhạc nghiên cứu"] --> D
    D --> F["Gợi ý Top 5"]
    F --> G["Trải nghiệm"]
    G --> H["Đánh giá sau"]
```

**Điểm riêng của đề tài:** đưa mục tiêu cảm xúc vào cơ chế lựa chọn âm nhạc, thay vì chỉ dựa trên sở thích. Hiệu quả trên người nghe là giả thuyết cần kiểm chứng, không phải kết luận đã được chứng minh.

## Phương pháp nghiên cứu

### Thuật toán V2
Điểm phù hợp = **30% trạng thái + 45% mục tiêu + 25% sở thích**.

Các thành phần có thang 0–100. Đây là trọng số thiết kế, không phải trọng số tối ưu đã được xác thực. Nhãn nhạc có nguồn và mức tin cậy khác nhau; thông tin thiếu không được tự điền thành dữ liệu đo.

| Điều kiện | Phương pháp |
| --- | --- |
| A | Danh sách tham chiếu cố định |
| B | Gợi ý theo thể loại yêu thích |
| C | Trạng thái + mục tiêu cảm xúc + sở thích |
| D | Nghỉ yên tĩnh, không nghe nhạc |

Phiên bản lịch sử cho A/B/C nghe tự chọn thời lượng, D nghỉ 2 phút. Quy trình mới dự kiến chuẩn hóa 120 giây cho cả bốn nhóm, phân nhóm có kiểm soát và ghi nhận gián đoạn; chưa mở thu thập chính thức. Không gộp hai quy trình như một thử nghiệm đồng nhất.

[Mã nguồn thuật toán](ai/recommender.js) · [Đặc tả V2 (lịch sử)](docs/ALGORITHM_SPEC_V2.md) · [Quy trình thực nghiệm mới](docs/RESEARCH_PILOT.md)

## Kết quả và minh chứng

| Hạng mục | Kết quả đến 07/12/2026 | Diễn giải |
| --- | ---: | --- |
| Thư viện nghe nhạc | 1.524 bài | Có mã nguồn phát; không đồng nghĩa phát đầy đủ từng bài |
| Kho gợi ý nghiên cứu | 1.040 bài | Cố định riêng trên bản preview V2 |
| Bản ghi Supabase lịch sử | 43 lượt | Đánh dấu đồng ý gửi; cần xác minh nguồn gốc và tính hợp lệ |
| Dữ liệu huấn luyện DEAM | 1.802 mẫu | 520 đặc trưng âm thanh |
| Tập kiểm tra AI V1 | 362 mẫu | Giữ riêng khi huấn luyện V1 |

### Nghiên cứu Machine Learning (mô-đun độc lập)

Extra Trees được chọn bằng kiểm định chéo trên tập huấn luyện. Kết quả ghi nhận trên 362 mẫu DEAM giữ riêng:

| Chỉ số | Valence | Arousal |
| --- | ---: | ---: |
| MAE | 0,6562 | 0,6620 |
| RMSE | 0,8368 | 0,8337 |
| R² | 0,4877 | 0,5878 |

LightGBM V2 có MAE kiểm định chéo 0,6637 so với 0,6915 của Extra Trees (giảm khoảng 4,02%); chưa có kiểm tra độc lập mới. Mô hình dự đoán sắc thái cảm xúc được đánh giá của bản nhạc, không dự đoán hiệu quả điều hòa cảm xúc của từng người. Chưa áp dụng cho toàn bộ thư viện, chưa tích hợp vào thuật toán thực nghiệm.

[Code benchmark DEAM](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/4863f41743ff7cf9527e7ec4a84694a6199d670b/scripts/benchmark_deam_release1.py) · [Kết quả V1](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/4863f41743ff7cf9527e7ec4a84694a6199d670b/docs/results/deam_release1_benchmark.json) · [Kết quả tối ưu V2](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/4863f41743ff7cf9527e7ec4a84694a6199d670b/docs/results/deam_tuning_v2.json) · [Bộ dữ liệu DEAM](https://cvml.unige.ch/databases/DEAM/)

### Danh mục minh chứng dành cho giám khảo

| Câu hỏi | Mở minh chứng |
| --- | --- |
| Website hoạt động như thế nào? | [Bản trình diễn](https://hillandstillfinalbosssiuu-d304fxshk-dennis1002-gk.vercel.app/) |
| Vì sao hệ thống chọn bài này? | [Đặc tả thuật toán](docs/ALGORITHM_SPEC_V2.md) |
| Dữ liệu bài hát đến từ đâu? | [Báo cáo đối chiếu nguồn](docs/V3_FEATURE_COMPLETION_REPORT.md) |
| Thư viện 1.524 bài được tạo như thế nào? | [Báo cáo phát nhạc](docs/V3_PLAYBACK_HANDOFF.md) · [Manifest bản thu](data/v3/listening_editions_1524.csv) |
| AI được huấn luyện, kiểm tra ra sao? | [Code và kết quả DEAM (PR #16)](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/16) |
| Thử nghiệm A/B/C/D ra sao? | [Phương pháp và điều kiện phát hành](docs/RESEARCH_PILOT.md) |
| Giới hạn nghiên cứu là gì? | [Giới hạn](docs/RESEARCH_LIMITATIONS.md) · [Giao thức kiểm định đề xuất](research/V3_ALGORITHM_VALIDATION_PROTOCOL.md) |

## Công nghệ

HTML · CSS · JavaScript · Python · scikit-learn · LightGBM · GitHub · Vercel · Supabase

<details>
<summary><strong>Cấu trúc mã nguồn và hướng dẫn kỹ thuật</strong></summary>

| Thư mục | Nội dung |
| --- | --- |
| `ai/` | Thuật toán gợi ý |
| `data/` | Kho nhạc, nguồn và đối chiếu dữ liệu |
| `assets/` | Hình ảnh, giao diện |
| `api/` | API thu thập nghiên cứu (đang khóa) |
| `research/` | Giao thức và kiểm thử |
| `scripts/` | Tái lập xử lý dữ liệu |
| `tests/` | Bài kiểm thử |
| `docs/` | Minh chứng và tài liệu |
 
Chạy thử cục bộ: `python -m http.server 8000`; mở localhost:8000. Máy chủ tĩnh không chạy API serverless.
Tạo thư viện: `python scripts/build_listening_catalog.py`.
Kiểm tra: `node tests/recommender.test.js`, `node tests/full-library-audit.test.js`, `node --test tests/research-pilot.test.js`, `python -m unittest discover -s tests`.

[Nhật ký phát triển](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/codex/feature-completion-v3/PROJECT_PROGRESS.md) · [Lịch sử kỹ thuật](docs/archive/DEVELOPMENT_HISTORY.md) · [Lịch sử kho nhạc](data/LIBRARY_HISTORY.md).

</details>

---

**Nguyên tắc nghiên cứu:** tự nguyện, bảo mật, tách dữ liệu mô phỏng khỏi dữ liệu người thật; không công khai bản ghi cá nhân, không coi chỉ số tương thích hoặc sai số AI là bằng chứng hiệu quả trị liệu. Phiên bản này dùng để trình diễn và kiểm tra, không phải bản phát hành chính thức.
