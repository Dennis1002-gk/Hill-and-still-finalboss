# Phân nhóm A/B/C/D

Trang công khai phục vụ khám phá và phản hồi sản phẩm. Lượt truy cập công khai không được tính là người tham gia nghiên cứu.

## Trình tự phân nhóm

1. Người phụ trách lưu riêng thứ tự phân nhóm. Công cụ QA hiện tại xáo trộn một suất A, B, C và D trong từng khối bốn. Ví dụ 20 khối tương ứng 80 suất dự kiến và 20 suất cho mỗi nhóm.
2. Sau khi hoàn thành quy trình đồng thuận, người phụ trách cấp mã mời riêng cho một người đủ điều kiện. Cấp tuần tự theo danh sách đã khóa, tránh tự chọn nhóm dựa trên thông tin người tham gia. Người tham gia không nhìn thấy các suất tiếp theo.
3. Sau đánh giá trước trải nghiệm, máy chủ mở đúng nhóm đã gán cho mã. Dùng lại cùng mã giữ nguyên nhóm. Máy chủ chỉ lưu một kết quả hoàn tất theo mã và trả lại cùng biên nhận khi thử lại.
4. Ghi nhận số được phân và số hoàn tất theo từng nhóm. Dừng hoặc bỏ cuộc không dẫn đến phân lại nhóm. Số suất được phân bằng nhau không đảm bảo số hoàn tất bằng nhau.

A dùng danh sách tham chiếu; B dùng thể loại; C dùng trạng thái, mục tiêu và thể loại; D nghỉ yên tĩnh. Báo cáo chênh lệch trước và sau theo nhóm. Các so sánh trực tiếp đã định trước nên gồm C với B và C với D. Báo cả số thiếu dữ liệu và gián đoạn. Khoảng 120 giây của phiên không tự xác minh âm thanh đã phát.

## Trạng thái triển khai

Bảng lời mời và kết quả nằm riêng trong Supabase. Quyền người dùng công khai bị khóa. Cổng nhận nghiên cứu đóng theo mặc định và không cấp mã mời thật trong giai đoạn kiểm thử. Trang QA dùng tình huống giả lập riêng. Phản hồi sản phẩm trên link công khai không được đưa vào phân tích A/B/C/D.

Trước khi mở nghiên cứu với học sinh, người phụ trách cần có xác nhận của nhà trường và đồng thuận phù hợp, chốt số mẫu và cách phân tích, xác minh bản thu dùng trong nghiên cứu, quyền truy cập, thời hạn lưu và quy trình rút dữ liệu.
