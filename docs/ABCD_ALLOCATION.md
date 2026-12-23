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

## Luồng dùng một link chung

Khi bộ phận phụ trách chọn chế độ link chung, không cần phát mã mời hay chia nhóm thủ công. Trình duyệt nhận cookie phiên sau khi người tham gia đồng thuận. Sau phần đánh giá trước trải nghiệm, API yêu cầu cơ sở dữ liệu chọn ngẫu nhiên một trong các nhóm còn lại của khối bốn. Suất cấp, nhóm và giới hạn mẫu được kiểm tra trong cùng một giao dịch.

Cookie chỉ chứa mã ngẫu nhiên, có giới hạn 14 ngày và không phải tài khoản. Cơ sở dữ liệu dùng bản băm của mã này. Gửi lại yêu cầu do lỗi mạng trong cùng trang giữ nguyên nhóm. Nếu tải lại sau khi đã cấp nhóm nhưng trước khi kết thúc, hệ thống đánh dấu tình huống bằng thông báo phiên gián đoạn và giữ suất cũ. Nếu kết quả đã lưu, cùng trình duyệt có thể mở lại biên nhận. Thiết bị khác hoặc việc xóa cookie có thể tạo lượt mới. Link chung không xác minh danh tính hay đủ điều kiện tham gia.

Hai cờ máy chủ `HS_PILOT23_ENABLED` và `HS_PILOT23_SHARED_ENABLED` mặc định đóng. Cần cấu hình `HS_PILOT23_STUDY_ORIGIN` là origin HTTPS của trang nghiên cứu và `HS_PILOT23_SHARED_CAPACITY` là cỡ mẫu đã duyệt, bội số của 4 trong khoảng 4–400. Khi luồng dùng chung mở, API chỉ nhận các thao tác của luồng này. Dùng bí mật Supabase phía máy chủ. Không đưa bí mật lên trình duyệt hoặc repo.

Kiểm thử kỹ thuật có thể tái hiện bằng `node --test tests/research-shared-link.test.js tests/research-api-payload.test.js tests/research-pilot.test.js` và `python3 scripts/smoke_shared_study.py --chromium /usr/bin/chromium`. Chromium dùng transport giả lập cho cả bốn nhóm và trạng thái đang đóng.

## Một link, chọn nhóm theo hướng dẫn

Đặt `HS_PILOT23_SHARED_MODE=guided` cho đợt dùng chỉ dẫn nhóm từ người phụ trách. Biểu mẫu hiển thị A/B/C/D ngay dưới thể loại. Người tham gia chọn nhóm đã được hướng dẫn, đồng thuận ở đầu phiên và gửi kết quả bằng một lần bấm ở cuối. Không dùng link sản phẩm để lấy kết quả A/B/C/D. Bản QA cho phép thử các lựa chọn mà không ghi phản hồi.

Bảng phân nhóm ghi `method=guided` cho cách này. Một đợt đã có lượt phân nhóm sẽ từ chối chuyển giữa chế độ theo hướng dẫn và chế độ ngẫu nhiên. Khi tổng hợp, trình bày kết quả theo nhóm được hướng dẫn; không mô tả là thử nghiệm phân nhóm ngẫu nhiên.
