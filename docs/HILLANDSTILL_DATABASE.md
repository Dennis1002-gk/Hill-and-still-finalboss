# Database hillandstill

Schema dùng cho project Supabase mới, tách khỏi bảng `hs_discover_submissions` của website cũ. Hệ thống giữ một dòng kết quả cho mỗi phiên hoàn tất, dùng mã phiên để chống gửi lặp.

| Bảng | Dữ liệu |
| --- | --- |
| `hs_pilot23_invites` | Mã phiên dạng băm, nhóm, hạn phiên và trạng thái |
| `hs_pilot23_shared_allocations` | Phương thức phân nhóm, vị trí phân và mã lần thực hiện |
| `hs_pilot23_results` | Số thứ tự `submission_no` tự tăng từ 1, nhóm A/B/C/D, điểm căng thẳng và năng lượng trước/sau, điểm phù hợp, hài lòng, thời lượng, gián đoạn và phiên bản nghiên cứu |

Bảng kết quả dùng cột điểm kiểm tra phạm vi. Tên, email, địa chỉ IP và lịch sử nhấp trên web nằm ngoài bộ trường nghiên cứu. Số thứ tự dùng để sắp xếp nội bộ; mã biên nhận của người tham gia giữ nguyên. Số thứ tự không được dùng để tính cỡ mẫu vì dãy có thể có khoảng trống.

Tạo bộ cài cho một project Supabase trống bằng:

```bash
bash scripts/build_hillandstill_schema.sh > hillandstill.sql
```

Bộ cài chạy trong một giao dịch, giữ chính sách giới hạn quyền đọc và ghi của giao thức cũ, và không tạo bản ghi người tham gia. Khóa ghi dữ liệu và cờ mở khảo sát do máy chủ quản lý. Tạo bảng không mở cổng nhận khảo sát. Cần hoàn tất phê duyệt và quy trình đồng thuận trước khi nhận dữ liệu thật.

## Kết nối trang khảo sát

Project `hillandstill` đã được tạo trong cùng tổ chức với project cũ. Khi triển khai, cấu hình `HS_PILOT_SUPABASE_URL` theo URL của project mới và lưu `HS_PILOT_SERVER_KEY` trong kho bí mật phía máy chủ. Trang `research-study.html` và API `/api/research-pilot` cần cùng một origin HTTPS có hỗ trợ chạy API. Website nghe nhạc tĩnh hiện tại không thực thi API này.

Giữ `HS_PILOT23_ENABLED` và `HS_PILOT23_SHARED_ENABLED` ở trạng thái đóng trước khi hồ sơ phê duyệt, nội dung đồng thuận và cấu hình nghiên cứu được xác nhận. Luồng chọn nhóm theo hướng dẫn dùng `HS_PILOT23_SHARED_MODE=guided`. Xem [cấu hình phân nhóm](ABCD_ALLOCATION.md) để đặt origin và cỡ mẫu đã được duyệt.

### Production Vercel

[Bản Vercel riêng](https://hillandstill-one.vercel.app) chạy giao diện hiện tại cùng hai hàm API. `/api/database-health` dùng `HS_PILOT_SUPABASE_URL` và `HS_SUPABASE_PUBLISHABLE_KEY` phía máy chủ để gọi hàm kiểm tra schema. Phép kiểm tra trả về một giá trị boolean và không đọc dữ liệu người tham gia. Hai cờ khảo sát được đặt thành `false`. Không có khóa ghi `HS_PILOT_SERVER_KEY` ở bản này.

## Kiểm tra ngày 24/12/2026

- Trong Supabase mới, thực hiện RPC bằng vai trò máy chủ với bốn phiên giả lập chọn A/B/C/D. Cả bốn từ chối nhóm sai, lưu theo số 1–4, giữ đúng các điểm đã đối chiếu và trả lại cùng mã biên nhận khi gửi lại.
- Hoàn tác toàn bộ giao dịch. Kiểm tra lại cả ba bảng đều có 0 dòng, bộ đếm chưa được gọi và lượt lưu đầu tiên vẫn là 1. Vai trò trình duyệt không có quyền đọc hoặc ghi bảng kết quả và vai trò ẩn danh không có quyền gọi RPC lưu trực tiếp.
- Ba bài kiểm thử Node và 10 kịch bản Chromium đạt. Chromium sử dụng API mô phỏng. Lần kiểm tra này chưa chạy đường gửi HTTPS từ website công khai vào project Supabase mới.

```bash
node --test tests/research-shared-link.test.js tests/research-api-payload.test.js tests/research-pilot.test.js
python3 scripts/smoke_shared_study.py --chromium /usr/bin/chromium
```

Truy vấn đọc bằng tài khoản quản trị để xem dữ liệu theo số thứ tự:

```sql
select r.submission_no, r.arm, a.method,
       r.pre_stress, r.post_stress, r.pre_energy, r.post_energy,
       r.goal_achievement, r.satisfaction,
       r.elapsed_seconds, r.exposure, r.interruptions, r.submitted_at
from public.hs_pilot23_results r
left join public.hs_pilot23_shared_allocations a on a.slot = r.slot
order by r.submission_no;
```
