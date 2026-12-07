<div align="center">

# HILL AND STILL

### Find Your Own Rhythm

**Bản trình diễn V2.3.0 — cập nhật ngày 07/12/2026**

**Ứng dụng âm nhạc cá nhân hóa giúp hỗ trợ điều hòa cảm xúc ở học sinh trung học phổ thông**

STEMPETITION 2026–2027 · THPT FPT Quy Nhơn

[**TRẢI NGHIỆM WEBSITE**](https://hillandstill-demo.vercel.app/) · [Thuật toán](#3-mô-hình-thuật-toán) · [Thực nghiệm](#5-mô-hình-thực-nghiệm) · [Minh chứng](#7-minh-chứng)

</div>

> README này giới thiệu phiên bản demo V2.3.0. Nhánh `main` vẫn giữ mã nguồn lịch sử; [mã nguồn đúng phiên bản demo](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/tree/412166d26c0b1f80b22c7fe5c02fb1add199868c) và các minh chứng được liên kết theo phiên bản. Không có thay đổi mã nguồn hay cơ sở dữ liệu khi công bố README.

---

## 1. Giới thiệu

**HILL AND STILL** là một đề tài nghiên cứu khoa học và ứng dụng web, được xây dựng nhằm khám phá khả năng sử dụng âm nhạc cá nhân hóa để hỗ trợ học sinh hướng đến trạng thái cảm xúc mong muốn.

Thay vì chỉ đề xuất những bài hát mà người dùng yêu thích, hệ thống xem xét đồng thời ba yếu tố: **họ đang cảm thấy thế nào, họ muốn cảm thấy thế nào và họ thích nghe loại nhạc nào**.

Câu hỏi nghiên cứu: liệu cách lựa chọn âm nhạc dựa trên cả ba yếu tố có đem lại trải nghiệm phù hợp hơn so với chỉ chọn theo sở thích, nghe danh sách cố định hoặc nghỉ yên tĩnh?

**Mục tiêu:** xây dựng hệ thống gợi ý có thể giải thích, chuẩn hóa dữ liệu âm nhạc và kiểm chứng giả thuyết bằng đánh giá trước–sau trải nghiệm.

| 1.524 | 1.040 | 1.802 | 520 |
| :---: | :---: | :---: | :---: |
| Bản thu có nguồn phát | Bài trong kho gợi ý V2 | Mẫu dữ liệu DEAM | Đặc trưng âm thanh DEAM |

*Các con số thuộc những tập dữ liệu khác nhau, không phải số lượng người tham gia hay tỷ lệ hiệu quả.*

## 2. Phương thức hoạt động

```mermaid
flowchart TD
    U["NGƯỜI DÙNG"] --> W["HILL AND STILL"]
    W --> M["MAIN<br/>Không gian âm nhạc"]
    W --> D["DISCOVER<br/>Khám phá theo cảm xúc"]
    W --> L["MY MUSIC<br/>Thư viện 1.524 bản thu"]
    D --> I["Check-in<br/>Căng thẳng · Năng lượng · Tâm trạng"]
    I --> G["Mục tiêu cảm xúc và thể loại yêu thích"]
    G --> R["Bộ gợi ý V2.3"]
    R --> Q["Sàng lọc mục tiêu trước khi xếp hạng"]
    K["Kho nghiên cứu 1.040 bài"] --> R
    Q --> T["Top 5 và lý do gợi ý"]
    T --> P["Trình phát nhạc"]
    L --> P
    P --> F["Tự đánh giá sau trải nghiệm"]
    F -.-> S["Nghiên cứu tự nguyện<br/>API và Supabase — chưa mở đợt mới"]
    classDef user fill:#e7f3ef,stroke:#367a68,color:#173d33;
    classDef engine fill:#e9e5fa,stroke:#7561ae,color:#302653;
    classDef result fill:#fdf0d9,stroke:#b68b42,color:#654415;
    classDef pending fill:#f1f2f4,stroke:#788390,color:#303846,stroke-dasharray:5 4;
    class U,W,I,G user;
    class K,R engine;
    class T,P,F result;
    class S pending;
```

Người dùng có thể vào trang chủ, khám phá và nghe nhạc mà không cần đăng nhập. Phần nghiên cứu tự nguyện là luồng riêng; bản trình diễn hiện không gửi dữ liệu nghiên cứu mới. Trình phát sử dụng các nguồn YouTube/Spotify đã được ánh xạ theo bản thu, tùy khả năng phát của từng nền tảng.

## 3. Mô hình thuật toán

### 3.1. Cá nhân hóa bằng ba thành phần

```mermaid
flowchart TD
    A["Trạng thái hiện tại<br/>Stress · Energy · Mood"] --> S["StateFit<br/>21,11%"]
    B["Mục tiêu cảm xúc<br/>Thư giãn · Tập trung · Nâng tâm trạng…"] --> G["GoalFit<br/>43,50%"]
    C["Thể loại yêu thích"] --> P["PreferenceFit<br/>35,39%"]
    K["Metadata bản nhạc<br/>Energy · Mood · Goal · Genre · Valence nếu có"] --> S
    K --> G
    K --> P
    S --> T["Tổng điểm phù hợp"]
    G --> T
    P --> T
    T --> X["Sắp xếp điểm giảm dần<br/>Chỉ ứng viên qua bộ lọc"]
    X --> Y["Danh sách tối đa 5 bài"]
    classDef input fill:#e7f3ef,stroke:#367a68,color:#173d33;
    classDef calc fill:#e9e5fa,stroke:#7561ae,color:#302653;
    classDef output fill:#fdf0d9,stroke:#b68b42,color:#654415;
    class A,B,C,K input;
    class S,G,P,T,X calc;
    class Y output;
```

<div align="center">

```math
Score = 0.2111S + 0.4350G + 0.3539P
```

</div>

| Thành phần | Trọng số | Ý nghĩa |
| --- | ---: | --- |
| StateFit (S) | 21,11% | Mức phù hợp với tâm trạng và năng lượng hiện tại; xét căng thẳng trong quy tắc phù hợp |
| GoalFit (G) | 43,50% | Mức phù hợp với mục tiêu, mood và năng lượng; bộ lọc mục tiêu tích cực yêu cầu valence có dữ liệu |
| PreferenceFit (P) | 35,39% | Mức phù hợp với thể loại hoặc thể loại phụ yêu thích |

Mỗi thành phần có thang điểm 0–100. Đây là trọng số thiết kế V2.2.0 dựa trên 99, 204 và 166 lượt chọn trong 424 bản ghi THPT (469 lượt chọn ba yếu tố). Chưa xác minh độc lập nguồn gốc tất cả phản hồi và chưa chứng minh tối ưu về hiệu quả. V2.0.0 lịch sử giữ nguyên 30/45/25. [Cách tính và quyết định phiên bản](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/docs/ALGORITHM_WEIGHTS_V22.md). BPM được lưu làm metadata, không trực tiếp tính điểm. Thông tin thiếu không được tự suy ra như số đo. Điểm phù hợp không phải xác suất cải thiện cảm xúc.

**Ví dụ minh họa phép tính** (điểm giả định, không phải kết quả đo của một bài cụ thể): S = 70, G = 90, P = 80 → điểm phù hợp = 82,2/100.

[Mã nguồn](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/ai/recommender.js) · [Đặc tả kỹ thuật V2 (lịch sử)](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/docs/ALGORITHM_SPEC_V2.md)

### 3.2. Sàng lọc mục tiêu (V2.3.0)

Trước khi xếp hạng C, phiên bản mới loại các nhãn mâu thuẫn hoặc thiếu bằng chứng theo quy tắc thận trọng, tách nạp năng lượng và cải thiện tâm trạng. S009 tạm dừng gợi ý C do phản hồi không phù hợp; giữ nguyên metadata gốc. Đây là bộ lọc thử nghiệm dựa trên metadata lịch sử, chưa phải kiểm chứng ca từ hoặc hiệu quả. [Báo cáo rà soát](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/docs/GOAL_SCREEN_V23.md).

### 3.3. Hai kho nhạc, hai mục đích

```mermaid
flowchart LR
    A["Dữ liệu và nguồn đối chiếu"] --> B["Kho gợi ý V2<br/>1.040 bài cố định"]
    A --> C["Thư viện nghe V3<br/>1.524 bản thu"]
    B --> D["Thuật toán A/B/C/D"]
    C --> E["My Music và trình phát"]
    classDef input fill:#e7f3ef,stroke:#367a68,color:#173d33;
    classDef store fill:#e9e5fa,stroke:#7561ae,color:#302653;
    classDef output fill:#fdf0d9,stroke:#b68b42,color:#654415;
    class A input;
    class B,C store;
    class D,E output;
```

Kho nghiên cứu được giữ riêng để tránh thay đổi đầu vào thuật toán giữa các phiên. Bản thu thay thế hoặc mới thêm được cấp ID mới, không kế thừa tùy tiện thông số của bản cũ.

## 4. Mô hình học máy — hướng phát triển

Bên cạnh thuật toán V2.3 theo luật, nhóm nghiên cứu mô hình dự đoán **valence** (sắc thái dễ chịu/khó chịu) và **arousal** (mức kích hoạt) được người nghe đánh giá ở bản nhạc, sử dụng bộ DEAM.

```mermaid
flowchart TD
    A["DEAM<br/>1.802 mẫu · 520 đặc trưng"] --> B["Kiểm tra dữ liệu<br/>Nhóm vector trùng"]
    B --> C["Tập huấn luyện 1.440 mẫu"]
    B --> H["Tập kiểm tra giữ riêng 362 mẫu"]
    C --> D["Kiểm định chéo 4 fold<br/>So sánh các mô hình"]
    D --> E["Extra Trees V1"]
    H --> F["Đánh giá V1"]
    E --> F
    F --> G["MAE · RMSE · R²"]
    C --> I["Tối ưu LightGBM V2<br/>Chỉ trên tập huấn luyện"]
    I -.-> J["Kiểm định ngoài DEAM của V1/V2<br/>Chưa hoàn tất"]
    classDef input fill:#e7f3ef,stroke:#367a68,color:#173d33;
    classDef model fill:#e9e5fa,stroke:#7561ae,color:#302653;
    classDef output fill:#fdf0d9,stroke:#b68b42,color:#654415;
    classDef pending fill:#f1f2f4,stroke:#788390,color:#303846,stroke-dasharray:5 4;
    class A,B,C,H input;
    class D,E,I model;
    class F,G output;
    class J pending;
```

Mô hình học máy là mô-đun nghiên cứu độc lập, chưa tích hợp vào V2.3 hoặc dự đoán cho toàn bộ thư viện HILL AND STILL. Dự đoán sắc thái của nhạc không đồng nghĩa với dự đoán thay đổi cảm xúc của người nghe.

**Minh chứng bổ sung:** các mô hình HS-MER trước đây đã có đánh giá thăm dò trên MERP. Kết quả được tính lại từ bảng dự đoán lưu trữ, gồm 149 đoạn từ 43 bản thu và 3.463 cặp thời điểm từ 50 bản thu. Đây không phải kiểm định độc lập của hai mô hình 520 đặc trưng hiện tại; độ tương thích nhãn và độc lập bản thu còn cần xác minh. [Báo cáo đối chiếu MERP](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/1216e95182e06d79888fd8955130f942f4bf9c4f/docs/results/MERP_ARCHIVE_AUDIT.md).

## 5. Mô hình thực nghiệm

```mermaid
flowchart TD
    A["Tham gia tự nguyện"] --> B["Đánh giá trước<br/>Stress 0–10 · Energy 1–5"]
    B --> C["Phân nhóm theo quy trình nghiên cứu"]
    C --> D["A<br/>Nhạc tham chiếu cố định"]
    C --> E["B<br/>Theo sở thích"]
    C --> F["C<br/>Theo trạng thái + mục tiêu + sở thích"]
    C --> G["D<br/>Nghỉ yên tĩnh"]
    D --> H["Đánh giá sau trải nghiệm"]
    E --> H
    F --> H
    G --> H
    H --> I["So sánh mức thay đổi<br/>và mức đạt mục tiêu"]
    classDef input fill:#e7f3ef,stroke:#367a68,color:#173d33;
    classDef group fill:#e9e5fa,stroke:#7561ae,color:#302653;
    classDef focus fill:#d9ebfb,stroke:#4079b4,color:#173d64;
    classDef output fill:#fdf0d9,stroke:#b68b42,color:#654415;
    class A,B,C input;
    class D,E,G group;
    class F focus;
    class H,I output;
```

Nhóm C kiểm tra giả thuyết cá nhân hóa theo mục tiêu cảm xúc. Nhóm B giúp so sánh với cách chỉ xét sở thích; nhóm D giúp đánh giá vai trò của nghỉ ngơi. Nhóm A là danh sách tham chiếu, không phải danh sách trung tính đã được kiểm định.

Quy trình mới đề xuất phân nhóm có kiểm soát và chuẩn hóa thời lượng 120 giây cho cả bốn nhóm. Phiên bản lịch sử dùng thời lượng tự chọn cho A/B/C, 120 giây cho D. Không gộp hai quy trình như một thử nghiệm đồng nhất.

**Chỉ số đề xuất:** mức giảm stress = stress trước − stress sau; mức thay đổi năng lượng = năng lượng sau − năng lượng trước; mức đạt mục tiêu và hài lòng là chỉ số bổ sung. Báo cáo kết quả theo từng nhóm và độ bất định, không loại kết quả bất lợi một cách tùy tiện.

[Quy trình nghiên cứu và điều kiện triển khai](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/docs/RESEARCH_PILOT.md)

## 6. Kết quả hiện có

*Cập nhật 07/12/2026; kết quả kỹ thuật và kết quả trên người tham gia được trình bày riêng.*

### Kỹ thuật: kiểm tra Extra Trees V1 trên 362 mẫu DEAM giữ riêng

| Chỉ số | Valence | Arousal |
| --- | ---: | ---: |
| MAE | 0,6562 | 0,6620 |
| RMSE | 0,8368 | 0,8337 |
| R² | 0,4877 | 0,5878 |

LightGBM V2 giảm MAE kiểm định chéo từ 0,6915 xuống 0,6637 (khoảng 4,02%); chưa có kiểm tra độc lập mới. Việc tách theo nghệ sĩ/bản thu gần trùng chưa được xác minh.

### Thực nghiệm: kết quả thống kê sơ bộ từ 43 lượt gửi

Dữ liệu được ghi nhận ngày 26–27/11/2026, truy xuất từ Supabase ngày 07/12/2026. Tất cả sử dụng thuật toán lịch sử V2.0.0 (trọng số 30/45/25), không phải V2.3.0 hiện tại.

| Chỉ số | A | B | C | D | Tổng |
| --- | ---: | ---: | ---: | ---: | ---: |
| Số lượt gửi | 12 | 10 | 11 | 10 | 43 |
| Căng thẳng trước (0–10) | 4,33 | 5,10 | 5,73 | 4,70 | 4,95 |
| Căng thẳng sau (0–10) | 3,92 | 4,50 | 3,36 | 3,80 | 3,88 |
| Mức giảm căng thẳng | 0,42 | 0,60 | **2,36** | 0,90 | 1,07 |
| Năng lượng trước (1–5) | 3,08 | 2,60 | 2,64 | 2,80 | 2,79 |
| Năng lượng sau (1–5) | 3,50 | 3,80 | 4,36 | 3,30 | 3,74 |
| Mức tăng năng lượng | 0,42 | 1,20 | **1,73** | 0,50 | 0,95 |
| Hài lòng (1–5) | 3,00 | 3,90 | **4,64** | 3,40 | 3,72 |
| Đạt mục tiêu (1–5) | 2,92 | 3,90 | **4,36** | 3,50 | 3,65 |

*Các mức thay đổi tính trên dữ liệu từng lượt trước khi làm tròn. Nguồn: bảng `hs_discover_submissions`, tổng hợp chỉ các bản ghi có đánh dấu đồng ý gửi và điểm trong phạm vi thang đo.*

Nhóm C có mức giảm căng thẳng trung bình cao nhất (2,36 điểm, khoảng 41,27% so với mức ban đầu) và mức hài lòng 4,64/5. Đây là thống kê mô tả, không phải bằng chứng về quan hệ nhân quả hoặc hiệu quả vượt trội. Mức tăng năng lượng cũng không đồng nghĩa với đạt mọi mục tiêu cảm xúc.

**Giới hạn:** 43 mã tham gia khác nhau không xác nhận 43 học sinh thật; nguồn gốc các bản ghi cần được rà soát. Trong A/B/C, 32/33 lượt tự báo cáo đã nghe nhạc, một lượt B báo chưa nghe; thời lượng nghe chưa được xác minh. Nhóm D ghi nhận nghỉ 120 giây. Các nhóm có mức xuất phát khác nhau. Đợt thu thập mới chưa mở.

### Khảo sát thực tiễn

475 lượt phản hồi khảo sát, trong đó 424 bản ghi thuộc khối 10–12. Trên toàn bộ 475 lượt, 84,8% nghe khi nghỉ ngơi, 68,8% khi học tập, 67,4% khi buồn hoặc căng thẳng và 89,1% đổi thể loại theo tâm trạng ít nhất ở mức thỉnh thoảng. Nguồn gốc phản hồi cần được xác minh độc lập.

### Kiểm thử thuật toán

- V2.2: đối chiếu 4.160 kết quả C trên bốn hồ sơ nhân tạo và kho 1.040 bài.
- V2.3: 36 kiểm tra logic đạt, sàng lọc theo sáu mục tiêu; A/B/D giữ nguyên trong kiểm thử. Chưa đánh giá hiệu quả của phiên bản này trên người thật.

### Thư viện

1.524 bản thu có ít nhất một mã nguồn phát: 1.109 YouTube, 1.283 Spotify, 868 có cả hai. Đây là kết quả đối chiếu nguồn, không phải chứng nhận phát đầy đủ hoặc thông số âm thanh chính xác của toàn bộ bài.

## 7. Minh chứng

| Minh chứng | Đường dẫn |
| --- | --- |
| Website | [Trải nghiệm MAIN, DISCOVER, MY MUSIC](https://hillandstill-demo.vercel.app/) |
| Thuật toán | [Mã nguồn V2.3](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/ai/recommender.js) · [Trọng số mới](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/docs/ALGORITHM_WEIGHTS_V22.md) · [Đặc tả V2 lịch sử](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/docs/ALGORITHM_SPEC_V2.md) |
| Nguồn dữ liệu | [Báo cáo kiểm chứng đặc trưng](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/docs/V3_FEATURE_COMPLETION_REPORT.md) · [Danh mục bản thu](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/data/v3/listening_editions_1524.csv) |
| Trình phát | [Báo cáo kiểm thử và nguồn phát](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/docs/V3_PLAYBACK_HANDOFF.md) |
| Học máy | [Script benchmark](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/4863f41743ff7cf9527e7ec4a84694a6199d670b/scripts/benchmark_deam_release1.py) · [Kết quả V1](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/4863f41743ff7cf9527e7ec4a84694a6199d670b/docs/results/deam_release1_benchmark.json) · [Kết quả V2](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/4863f41743ff7cf9527e7ec4a84694a6199d670b/docs/results/deam_tuning_v2.json) |
| Phương pháp | [Giao thức thực nghiệm](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/docs/RESEARCH_PILOT.md) · [Giới hạn](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/docs/RESEARCH_LIMITATIONS.md) |
| Cơ sở dữ liệu nghiên cứu nhạc | [DEAM](https://cvml.unige.ch/databases/DEAM/) · [Aljanaki et al., 2017](https://doi.org/10.1371/journal.pone.0173392) |

<details>
<summary><strong>Cấu trúc kỹ thuật và lịch sử phát triển</strong></summary>

HTML/CSS/JavaScript · Python · scikit-learn · LightGBM · GitHub · Vercel · Supabase

| Thư mục | Vai trò |
| --- | --- |
| ai/ | Thuật toán gợi ý |
| data/ | Kho nhạc, nguồn và đối chiếu |
| assets/ | Giao diện và hình ảnh |
| research/ | Quy trình, kiểm thử nghiên cứu |
| api/ | API nghiên cứu đang khóa |
| scripts/ | Xử lý dữ liệu và tái lập |
| tests/ | Kiểm thử |
| docs/ | Tài liệu và minh chứng |

Trên nhánh demo đã liên kết ở đầu README: chạy preview bằng `python -m http.server 8000` rồi mở localhost:8000. Máy chủ tĩnh không chạy API serverless. Tạo lại thư viện: `python scripts/build_listening_catalog.py`.

[Nhật ký phát triển](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/codex/feature-completion-v3/PROJECT_PROGRESS.md) · [Lịch sử kỹ thuật](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/docs/archive/DEVELOPMENT_HISTORY.md) · [Lịch sử kho nhạc](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/blob/412166d26c0b1f80b22c7fe5c02fb1add199868c/data/LIBRARY_HISTORY.md).

</details>

---

<div align="center">

**HILL AND STILL — Find Your Own Rhythm**

Công cụ khám phá âm nhạc, không phải công cụ chẩn đoán hoặc điều trị. Tôn trọng quyền tự nguyện, bảo mật và tính trung thực của nghiên cứu.

</div>
