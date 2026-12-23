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
