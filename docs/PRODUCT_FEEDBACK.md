# Phản hồi bản công khai

Bản công khai xin xác nhận tự nguyện trước khi gửi hai điểm từ 1 đến 5 về mức phù hợp của gợi ý và mức hài lòng. Mã yêu cầu ngẫu nhiên dùng để chống ghi lặp khi thử lại. Supabase ghi thêm ngày UTC. Biểu mẫu không gửi các thanh trượt, mục tiêu đã chọn, bài đã nghe, tài khoản hoặc mã nghiên cứu. Nhà cung cấp hạ tầng có thể xử lý dữ liệu kết nối phục vụ vận hành.

Phản hồi sản phẩm lưu trong `public.hs_product_feedback` ở dự án Supabase hiện có, tách khỏi bảng nghiên cứu. Trình duyệt dùng khóa công khai tại Edge Function `product-feedback`. RPC ghi dữ liệu chỉ cấp quyền cho vai trò máy chủ. Cơ chế giới hạn 1.000 phản hồi mỗi ngày giảm lượng ghi công khai. Khóa công khai và kiểm tra origin không xác thực danh tính người trả lời, nên số liệu cần được sàng lọc trước khi phân tích. Bản ghi cũ hơn 30 ngày được dọn khi có lượt ghi mới.

Xem mức đánh giá tổng hợp trong Supabase SQL Editor bằng tài khoản quản trị:

```sql
select received_on, count(*) as submissions,
       round(avg(goal_fit), 2) as average_goal_fit,
       round(avg(satisfaction), 2) as average_satisfaction
from public.hs_product_feedback
group by received_on
order by received_on desc;
```

Các số liệu mô tả trải nghiệm người gửi phản hồi. Giao thức A/B/C/D và luồng nghiên cứu có mã mời dùng hệ thống riêng.
