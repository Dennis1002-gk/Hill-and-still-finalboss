# Biên bản kiểm định ngày 22/12/2026

Đã chạy ba subagent thực tế. data đảm nhận vai trò 01 và 02, rights đảm nhận vai trò 10, review đảm nhận vai trò 11, 12 và 13. Master xử lý tích hợp và các bản vá, rồi giao lại cho reviewer kiểm lại. Vai trò chưa được gán người chạy được giữ trong hồ sơ điều phối.

| Thay đổi | Maker | Checker | Bằng chứng |
| --- | --- | --- | --- |
| Bộ máy phát giữ phiên khi danh sách thay đổi | Master | review | Chrome 320/390/1440 giữ đúng iframe khi thu hẹp tìm kiếm hoặc xóa bài yêu thích khác. Bài đang phát bị lọc khỏi danh sách thì iframe đóng. |
| Mã nhà cung cấp | Master | review | Test thất bại trước bản vá khi ID null hoặc sai che ID hợp lệ. Sau bản vá giữ fallback hợp lệ và ưu tiên nguồn catalog hợp lệ. Lifecycle đạt 25 kiểm tra. |
| Tối thiểu hóa dữ liệu pilot | Master | rights và review | Tái hiện chuyển trường dư trước bản vá. Sau bản vá chỉ chuyển 15 trường và mã mời băm. Rights chạy 8 trường hợp độc lập bằng fetch giả lập, gồm gate đóng, lỗi dữ liệu, start/finish, lỗi upstream và timeout. |
| Bảng dữ liệu và MERP | data | review | Tính lại 1.040/1.524, 300 Valence thiếu, 147 giữ và 62 ứng viên ở 161 vị trí nguồn. Reviewer chạy lại với WAV và Parquet đã ghim. JSON trùng SHA-256 4bcac9b588a334bbdf9111f6c26a38923535baea3a201dd03b449087d51b125e. |
| Phạm vi bảo toàn nghiên cứu | Master | review | Hai đầu PR #16 và #19 nằm trong ancestry. Tệp recommender, catalog, bộ Khám phá và SQL giao thức trùng Work 9cf2120. Trọng số đọc từ runtime là 0,2111 / 0,4350 / 0,3539. |

## Quyền và dữ liệu

Rights kiểm thư phản hồi Music4All và thỏa thuận. Phía cung cấp yêu cầu hoàn tất, ký và gửi lại biểu mẫu trước khi cấp quyền tải. Không có bằng chứng gửi lại bản đã ký hoặc quyền tải đã cấp trong thư đã kiểm. Chủ dự án cần phối hợp với giáo viên hoặc nhà trường để xác định người ký có thẩm quyền. Phạm vi nghiên cứu và nghĩa vụ trích dẫn được ghi trong biểu mẫu. Việc công bố sản phẩm dẫn xuất hoặc chia sẻ ra ngoài cần xác nhận riêng.

API pilot đóng mặc định, dùng mã mời băm và giới hạn các trường upstream. Kiểm tra tĩnh xác nhận bản nháp SQL bật RLS và thu hồi các vai trò công khai. Phép kiểm API dùng dữ liệu tổng hợp và không gọi cơ sở dữ liệu thật. Trước khi mở intake cần xác minh chính sách đã triển khai, quy trình đồng thuận, quyền truy cập và lưu/xóa dữ liệu. Mốc 120 giây ở máy chủ là thời gian phiên, chưa chứng minh đã nghe nhạc.

## Kiểm thử và hiệu năng

Baseline Work đạt 15/15 tệp Node, 9/9 Python và ba kích thước Chromium. PR #16 riêng đạt 14 kiểm tra Python và kiểm tra Node. Bản tích hợp đạt 17/17 tệp Node, 14/14 Python và qua 320/390/1440 px với provider giả lập. Source review chạy thêm trên tình huống độc lập.

| Chiều rộng | Nội dung đầu tiên, ms trước → sau | DOM sẵn sàng, ms trước → sau |
| --- | ---: | ---: |
| 320 | 1.104 → 1.300 | 4.903 → 5.016 |
| 390 | 1.316 → 1.388 | 4.944 → 5.031 |
| 1440 | 1.272 → 908 | 4.964 → 4.898 |

Số đo đơn lẻ trên Cloud, CPU chậm 4 lần, thông lượng 200 kB/s và trễ 100 ms. Có tác vụ song song, số đo chưa đủ để kết luận tốc độ tăng hay giảm trên thiết bị thật. Lỗi dừng nhạc được xử lý bằng cách giữ cùng iframe, không dựa vào số đo tốc độ.

## Quyết định phát hành

Preview phục vụ tệp tĩnh và chặn đường dẫn intake, cấu hình Supabase và dữ liệu nghiên cứu. Đã kiểm các tệp runtime phục vụ trùng nội dung bản làm việc. YouTube API báo lỗi đường hầm và cả hai iframe đều hết thời gian chờ trong lần kiểm tra provider thật. Âm thanh thật chưa xác nhận. Chỉ đưa bản tích hợp vào PR nháp. Rollback preview bằng bản Work 9cf2120 đã đối chiếu nếu bản thử có hồi quy.

MERP cần mốc thời gian nhãn đã đối chiếu và trọng số HS-MER tin cậy trước khi suy luận. Bản 10_942 dài 32,784 giây, thấp hơn đầu vào 45 giây của chương trình V7 hiện có. [Kiểm tra tín hiệu](../../docs/MERP_SIGNAL_PREFLIGHT.md)

## PERF-01 — Khởi động và tìm kiếm thư viện

Master hoãn lập chỉ mục 1.524 bản ghi cho đến truy vấn có nội dung đầu tiên, rồi dùng lại chỉ mục và kết quả của truy vấn sau chuẩn hóa. Số lượng trong Cài đặt lấy từ chính catalog. Kiểm tra chất lượng toàn danh mục được thực hiện trong bộ test.

Đo ở 390 px với CPU chậm 4 lần, xen kẽ bảy lượt cho mỗi bản và giả lập Google Fonts. Trung vị thực thi đồng bộ của app.js giảm từ 139,6 ms xuống 5,4 ms. Lần tìm đầu tăng từ 4,9 ms lên 38,3 ms do lập chỉ mục một lần. Truy vấn tương đương về mặt chuẩn hóa mất 1,0 ms trên bản mới. Đây là thời gian khối mã được đo trong Cloud, chưa bao gồm tải trang từ mạng hoặc thiết bị thật. Tên bài, thứ tự và số lượng hiển thị khớp với baseline.

Reviewer độc lập xác minh chỉ lập chỉ mục một lần, sáu tình huống tìm kiếm, phân trang và số lượng 1.040 bài trong Cài đặt. Node 17/17 và Chromium 320/390/1440 qua kiểm thử, gồm giữ nguyên iframe khi bài đang phát còn trong kết quả. [Số đo](../../docs/results/library_performance.json)

```bash
python3 scripts/benchmark_library_preview.py http://127.0.0.1:3000/ --baseline 77e3cdb
```

## REC-01 — Phục hồi gợi ý và kiểm soát mở rộng

Mốc đối chiếu là `e10ba1a`. Master sửa luồng Khám phá tự do. Data kiểm độ bao phủ và luồng hoàn tác. Review kiểm thứ tự ưu tiên và hành vi khi người nghe mở rộng. Rights kiểm quyền riêng tư và thông báo dành cho trình đọc màn hình.

| Tình huống tái hiện trên thư viện thật | Kết quả |
| --- | --- |
| Bình thường, thư giãn, Country, căng thẳng 5 và năng lượng 3. Mở thể loại khác trước. | Danh sách có năm bài ngoài thể loại. Nút xem tham khảo vẫn mở được. Sau khi chọn, danh sách ưu tiên năm bài tham khảo đúng thể loại. Tắt mở rộng đưa về bộ lọc ban đầu. |
| Bình thường, thư giãn, Rap, cùng chỉ số. Tạo gợi ý, tải đợt kế tiếp và bỏ cả hai bài còn lại. | Màn hình hết bài hiển thị cả hoàn tác và xem lại. Hoàn tác khôi phục bài vừa bỏ. |
| Bản mở rộng Country có bài đáng tin cậy hơn và bản mở rộng Ballad nạp năng lượng cần bài tham khảo. | Chỉ phương án cần bài tham khảo có mô tả độ tin cậy thấp cho trình đọc màn hình. |
| Đổi cảnh theo tâm trạng ở trang chủ rồi tải lại. | Lựa chọn chỉ có hiệu lực ở trang hiện tại. Tải lại dùng cảnh mặc định và xóa khóa lưu cũ. |

Trên 360 tổ hợp tự đánh giá tổng hợp, chạy với nhãn và 1.040 bản ghi thật trong thư viện gợi ý. Có 1.008 bài được ánh xạ ít nhất một nguồn. Các con số đo khả năng tạo danh sách theo điều kiện.

| Chế độ | Đủ 5 bài | 1–4 bài | 0 bài |
| --- | ---: | ---: | ---: |
| Bộ lọc ban đầu | 135 | 65 | 160 |
| Cho phép bài tham khảo cùng thể loại | 293 | 47 | 20 |
| Cho phép cả bài tham khảo và thể loại khác | 360 | 0 | 0 |

Trong 160 tổ hợp trống theo bộ lọc ban đầu, 150 thiếu ứng viên đạt ngưỡng tin cậy và 10 thiếu ứng viên theo thể loại. Mở rộng do người nghe lựa chọn. Điểm xếp hạng, trọng số 21,11% / 43,50% / 35,39%, thuật toán nghiên cứu và dữ liệu đầu vào được giữ nguyên. Độ chính xác của nhãn cảm xúc, khả năng nghe thực tế từ mỗi nguồn và hiệu quả cảm xúc cần kiểm chứng riêng.

Trong 1.080 lượt tạo danh sách, script kiểm mã nguồn phát, bộ lọc mục tiêu, trùng định danh và điều kiện cho phép mở rộng. [Kết quả JSON](../../docs/results/discovery_matrix_2026-12-23.json)

```bash
node --test tests/*.test.js
node scripts/audit-discovery-strict.cjs
node scripts/audit_discovery_matrix.cjs
python3 scripts/smoke_work_preview.py http://127.0.0.1:3000/ --chromium /usr/bin/chromium
```

Node đạt 19/19 kiểm tra. Chromium đạt ở 320, 390 và 1440 px với CPU chậm 4 lần, mạng giả lập 200 kB/s và trễ 100 ms. Reviewer chạy lại trên Chromium riêng ở 390 và 1440 px. Bộ kiểm thử trình phát dùng nhà cung cấp giả lập. Preview tĩnh vẫn chặn các đường dẫn nghiên cứu.

## REC-02 — Độ bao phủ theo lựa chọn thực tế

Baseline `04c90c2`. Master sửa nhận diện Indie trong Khám phá. Thể loại Indie nay bao gồm các bài có nhãn phụ Indie pop, Indie rock và Indie folk, dù thể loại chính là Pop hoặc Rock. Reviewer tái hiện trên Chromium 390 và 1440 px. Với Giải tỏa + Indie ở thông số mặc định, ba bài S293, S208 và S204 qua bộ lọc ban đầu. Giới hạn nguồn, nhãn cảm xúc và độ tin cậy giữ nguyên.

Ma trận 19.800 tổ hợp gồm toàn bộ tâm trạng, mục tiêu, thể loại và mức trên hai thanh trượt. Chỉ kiểm lượt gợi ý đầu tiên với catalog hiện tại, trước khi có phản hồi hoặc lịch sử. [Ma trận và xác minh chéo](../../docs/results/discovery_form_coverage_2026-12-23.json)

| Chế độ | Tổ hợp trống trước | Tổ hợp trống sau |
| --- | ---: | ---: |
| Bộ lọc ban đầu | 9.576 | 9.191 |
| Cho phép tham khảo đúng thể loại | 1.821 | 1.721 |
| Cho phép tham khảo và mở rộng thể loại | 0 | 0 |

Ở mức căng thẳng 5 và năng lượng 3, số tổ hợp trống theo bộ lọc ban đầu giảm từ 160 xuống 154 trên 360. Trong ma trận đầy đủ, 385 tổ hợp có bài mới gồm 275 trường hợp Giải tỏa + Indie và 110 trường hợp Duy trì + Indie. Reviewer xác minh không mất ứng viên đủ điều kiện. Hai mục tiêu Nạp năng lượng và Cải thiện tâm trạng vẫn có tổng cộng 6.600 tổ hợp trống theo bộ lọc ban đầu. Không tìm được bản thu Jazz hoặc Nhạc không lời/Cổ điển có nhãn Giải tỏa trong thư viện. Các mục này cần bằng chứng mới. Chromium chạy qua cả 320, 390 và 1440 px.

Data xây hàng đợi cho 76 bản thu thiếu Valence mà thông số còn lại phù hợp để xem xét cho Cải thiện tâm trạng. Trong đó 54 bài cũng đủ các điều kiện ngoài Valence của Nạp năng lượng. Có 14 bản đã định vị nguồn nhưng đang chờ quyền, 2 bản vướng đối chiếu giá trị theo mã và 60 bản chưa có vị trí nguồn được ghim. [Hàng đợi và nguồn đầu vào](../../docs/results/positive_goal_evidence_queue.json)

Rights kiểm những nguồn có thể bổ sung. Nhãn Valence trong Music4All-Onion được tạo từ từ vựng lời hát, khác phương pháp cảm nhận bản thu. Nhãn MERP có giấy phép riêng, nhưng ba bản thu được sàng lọc chưa khớp thư viện hiện tại. AcousticBrainz hỗ trợ thông số âm thanh kỹ thuật. Cần nguồn cảm nhận âm thanh đúng bản thu và đoạn trích, có quyền công bố, trước khi nhập giá trị. Không có giá trị Valence mới nào được nhập. [Music4All-Onion](https://zenodo.org/records/15394646) · [MERP](https://huggingface.co/datasets/amaai-lab/MERP) · [AcousticBrainz](https://acousticbrainz.org/)

```bash
node --test tests/*.test.js
node scripts/audit_discovery_form.cjs
node scripts/audit_discovery_matrix.cjs
node scripts/build_positive_goal_evidence_queue.cjs
python3 scripts/smoke_work_preview.py http://127.0.0.1:3000/ --chromium /usr/bin/chromium
```
