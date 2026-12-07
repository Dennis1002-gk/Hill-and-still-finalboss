# Quyết định trọng số V2.2.0 (07/12/2026)

Chốt theo yêu cầu chủ dự án. Tập 475 phản hồi CSV, lọc đúng nhãn Lớp 10/11/12 còn 424 bản ghi; tách câu nhiều lựa chọn bằng dấu chấm phẩy. CSV SHA-256: b8c66d53ef635d0f7b75b55fb5577e95c31a80dfd8ab984b4266947b0a74ac28. Chỉ ba lựa chọn thuộc mô hình được tính: trạng thái 99, mục tiêu 204, sở thích 166; tổng 469 lượt. Chia từng số cho 469 và làm tròn tỷ lệ đến hai chữ số thập phân. Không công bố dữ liệu cá nhân. Nguồn gốc và tính hợp lệ của toàn bộ phản hồi chưa được xác minh độc lập.

| Yếu tố | V2.0.0 lịch sử | V2.2.0 |
|---|---:|---:|
| Trạng thái | 30% | 21,11% |
| Mục tiêu | 45% | 43,50% |
| Sở thích | 25% | 35,39% |

Score = 0.2111 × StateFit + 0.4350 × GoalFit + 0.3539 × PreferenceFit. Các thành phần nội bộ và A/B/D không đổi. V2.2 là phiên bản thiết kế dựa trên khảo sát, không phải trọng số tối ưu đã được kiểm chứng. Giữ nguyên V2.0.0 ở commit 0da243b76a8ffb4a0b147e60ad6818ef46056025; không tính lại dữ liệu lịch sử theo công thức mới. Kho 1040 bản ghi và thư viện nghe 1524 bản thu không đổi. Phiên mới mã hs-pilot-2.2, SQL riêng chưa áp dụng, API mặc định khóa. Không trộn phiên cũ/mới. Không sửa main hoặc Supabase.

Kiểm thử trực tiếp JavaScript trên 1.040 bài và 4 hồ sơ giả lập: 17 kiểm tra logic đạt; 4160 kết quả C đối chiếu điểm, A/B/D khớp toàn bộ đối tượng và thứ tự, Top 5 C đổi ở 1/4 hồ sơ. Đây là kiểm tra kỹ thuật, không chứng minh hiệu quả với học sinh. Chưa kiểm tra trình duyệt hay kết nối DB.
