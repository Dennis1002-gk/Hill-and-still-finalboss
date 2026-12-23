# Nhiệm vụ và phụ thuộc

```mermaid
flowchart LR
  A[SYNC-01 đồng bộ và baseline] --> B[WEB-01 trình phát]
  A --> C[API-01 tối thiểu hóa]
  A --> D[DATA-01 dữ liệu và MERP]
  A --> F[PERF-01 chi phí khởi động thư viện]
  F --> R
  A --> G[REC-01 phục hồi gợi ý]
  G --> R
  G --> H[REC-02 độ bao phủ và bằng chứng Valence]
  H --> R
  L[RIGHTS-01 Music4All] --> M[DATA-02 nguồn mới]
  D --> E[ML-01 suy luận có nhãn]
  B --> R[REL-01 preview]
  C --> R
```

Vòng đời TODO → IN_PROGRESS → REVIEW → TEST → FIX khi cần → RETEST → VERIFIED → INTEGRATED. Nhánh tích hợp là codex/multi-agent-hardening, dựa trên Work 9cf2120. Trạng thái báo cáo ở commit chứa bảng, commit và PR tham chiếu được ghi trong nhật ký tiến độ.

| ID | Ưu tiên | Người làm → kiểm tra | Phạm vi | Tiêu chí | Trạng thái và bằng chứng | Điểm chặn |
| --- | --- | --- | --- | --- | --- | --- |
| SYNC-01 | P0 | 00 → 13 | agents/, research tooling | Baseline và đầu PR xác minh, trọng số đóng băng | INTEGRATED, merge 8f93d7f và biên bản | |
| RIGHTS-01 | P0 | rights → review | agents/reviews/ | Trạng thái và phạm vi bằng chứng | VERIFIED cho trạng thái | Thỏa thuận Music4All cần người có quyền ký |
| DATA-01 | P1 | data → review | scripts/merp_signal_preflight.py, docs/results/ | Số liệu catalog, kiểm WAV và timing tái hiện | VERIFIED cho preflight, reviewer chạy lại khớp SHA | Gốc timestamp nhãn chưa xác minh |
| WEB-01 | P1 | 00 → review | playback.js, app.js, index.html, test | Cùng iframe qua lọc hợp lệ, fallback giữ ID | VERIFIED qua lifecycle và Chromium | Âm thanh nhà cung cấp cần đo riêng |
| API-01 | P1 | 00 → rights và review | api/research-pilot.js, test | Chỉ gửi trường giao thức trong mock cục bộ | VERIFIED qua tái hiện và kiểm lại | Triển khai DB thật cần quyền và xác minh riêng |
| ML-01 | P1 | 03 → 11, 12 | Công cụ nghiên cứu | Chạy trọng số cố định và kiểm tra độ dài | TODO | Thiếu artifact tin cậy và mốc nhãn, một WAV ngắn hơn hợp đồng 45 giây của V7 |
| DATA-02 | P2 | 01 → 10, 11 | Nguồn mới và provenance | Bản thu cùng định danh và quyền dùng | TODO | RIGHTS-01 hoặc nguồn khác có giấy phép |
| REL-01 | P1 | 00 → 13, 14 | Preview tĩnh | Test, quyền riêng tư, hiệu năng và rollback | VERIFIED cho preview tĩnh | DB thật, audio thật và mô hình độc lập còn mở |
| PERF-01 | P1 | 00 → review | app.js, scripts/benchmark_library_preview.py | So sánh startup và hành vi tìm kiếm giữa hai đầu nhánh | VERIFIED bằng benchmark và Chromium | Tìm lần đầu chịu chi phí lập chỉ mục |
| REC-01 | P0 | 00 → data, review, rights | ai/discovery-v24.js, app.js, index.html, kiểm thử | Ưu tiên đúng thể loại khi người dùng chọn bài tham khảo, tắt mở rộng, hoàn tác khi hết bài | Chromium 320/390/1440 và bộ kiểm thử xếp hạng. [Biên bản kiểm định](../reviews/README.md#rec-01--phục-hồi-gợi-ý-và-kiểm-soát-mở-rộng) | Độ bao phủ theo bộ lọc ban đầu còn phụ thuộc bằng chứng dữ liệu |
| REC-02 | P0 | 00, data → review, rights | Bộ lọc Indie, ma trận form, hàng đợi Valence | Tăng độ bao phủ theo nhãn hiện có và xác minh các khoảng trống còn lại | Kiểm định ma trận và hàng đợi có thể chạy lại. [Biên bản kiểm định](../reviews/README.md#rec-02--độ-bao-phủ-theo-lựa-chọn-thực-tế) | Bổ sung nhãn cần bằng chứng Valence có quyền sử dụng và khớp bản thu |
