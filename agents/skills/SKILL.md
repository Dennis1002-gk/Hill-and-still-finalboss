---
name: hill-and-still-verification
description: Synchronize research and website changes and reproduce checks with authorized inputs.
---

# Kiểm tra HILL AND STILL

1. Đọc PROJECT_PROGRESS trên codex/feature-completion-v3. Kiểm tra ancestry của PR #19 và #16 trước khi hợp nhất. Với dữ liệu nghiên cứu, kiểm nguồn, giấy phép, phiên bản và mã băm trước khi chạy.
2. Chạy Node và Python trên nhánh Work. Chạy Playwright trỏ vào preview riêng. Giữ thông số mô phỏng giống nhau giữa hai lượt. Ghi rõ trình phát giả lập và phát âm thanh thật trong báo cáo.
3. Kiểm tra các số lượng runtime và trạng thái Valence trong báo cáo catalog. Có thể dùng script audit cũ với năm snapshot nguồn được phép. Mục có mâu thuẫn cần bằng chứng trước khi thay đổi.
4. Dùng script Chromaprint để sàng lọc trùng bản thu và dùng preflight MERP để kiểm tra lưới nhãn. Lưu checksum, cấu hình, nguồn và đơn vị. Tách đầu ra kiểm định mô hình khỏi các phép kiểm phần mềm.
5. Reviewer tái hiện từ commit xác định. Ghi dữ liệu vào và kết quả ở docs/results. Dữ liệu thô, mẫu đã ký và bí mật lưu ở nơi đã cấp quyền. Preview chỉ phục vụ tệp web tĩnh. Kiểm tra rollout và xác định commit rollback trước khi mở review.

```bash
node --test tests/*.test.js
PYTHONDONTWRITEBYTECODE=1 python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/smoke_work_preview.py http://127.0.0.1:3000/ --chromium /usr/bin/chromium
node scripts/audit-discovery-strict.cjs
```
