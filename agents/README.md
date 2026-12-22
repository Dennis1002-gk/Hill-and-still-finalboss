# Vận hành theo nhóm chuyên môn

Master Orchestrator duy trì nhánh tích hợp riêng, chỉ định người thực hiện và người kiểm tra khác nhau, chạy lại kiểm thử và ghi tiến độ. Bảng dưới là các vai trò. Một subagent có thể đảm nhận nhiều vai trò trong phạm vi được giao. Mỗi lượt ghi riêng số subagent thực chạy.

| Vai trò | File phụ trách | Đầu vào → đầu ra và điều kiện hoàn thành | Kiểm tra |
| --- | --- | --- | --- |
| 00 Điều phối | agents/, PROJECT_PROGRESS.md | Đầu nhánh và tiến độ → nhiệm vụ có dependency, bằng chứng và PR | 14 |
| 01 Dữ liệu | data/, scripts/audit_work_catalog.py | Danh mục và nguồn → số lượng, nguồn gốc và hàng chờ đối chiếu có thể chạy lại | 10, 11 |
| 02 Tín hiệu | scripts/*signal*, docs/results/ | Audio đã duyệt → đặc trưng, tham số và kiểm tra tái hiện | 03, 11 |
| 03 Mô hình | scripts/*train*, scripts/*benchmark*, docs/results/ | Audio, nhãn và phân chia → baseline, chỉ số, độ bất định và giới hạn | 11, 12 |
| 04 Gợi ý | ai/discovery-v24.js | Hồ sơ và catalog → thay đổi biệt lập, kiểm tra theo các nhóm tiêu chí | 05, 11, 12 |
| 05 Cá nhân hóa | ai/discovery-ui.js, phần phản hồi và lưu cục bộ trong app.js | Thao tác rõ ràng → xem, xóa và áp dụng phản hồi đã kiểm chứng | 10, 12 |
| 06 Backend | api/, research/*sql | Hợp đồng giao thức → thay đổi có mô phỏng lỗi, chính sách và rollback | 10, 13 |
| 07 Giao diện | index.html, style.css, app.js | Luồng sử dụng → kiểm tra responsive, trạng thái và khả năng truy cập | 09, 12 |
| 08 Trình phát | playback.js, phần mount phát nhạc trong app.js và index.html | Mã nguồn nghe → kiểm tra đúng bài, giữ phiên phát và chuyển nguồn | 12, 13 |
| 09 Hiệu năng | scripts/smoke_work_preview.py, docs/results/ | Điều kiện mô phỏng → số đo có đơn vị và môi trường | 12, 13 |
| 10 Quyền và riêng tư | agents/reviews/ | Thỏa thuận hoặc mã → quyết định theo đúng phạm vi, kiểm tra bảo vệ dữ liệu | 13 |
| 11 Khoa học | agents/reviews/, docs/results/ | Kết quả và sơ đồ phương pháp → kiểm lại dữ liệu, rò rỉ và giới hạn | 00 |
| 12 QA | tests/, scripts/smoke_work_preview.py | Hành vi lỗi → tái hiện, kiểm thử trước/sau và bằng chứng | 13 |
| 13 Tích hợp | agents/reviews/ | Diff và bản dựng → kiểm độc lập logic và hồi quy | 14 |
| 14 Phát hành | agents/reviews/ | Bản đã kiểm → preview và rollback theo commit | 00 chốt theo bằng chứng |

Chỉ giao một nhóm thay đổi trong mỗi file tại một thời điểm. Khi một tác vụ chạm phần được nhiều vai trò phụ trách, điều phối viên chốt người ghi và thông báo trước khi chỉnh. Lịch chạy và bằng chứng nằm trong [bảng nhiệm vụ](tasks/README.md), [hướng dẫn tái hiện](skills/SKILL.md) và [biên bản kiểm tra](reviews/README.md).
