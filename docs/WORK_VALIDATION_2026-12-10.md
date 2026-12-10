# HILL AND STILL — Tích hợp và kiểm chứng Work ngày 10/12/2026

## Đồng bộ và kiểm thử website

Nhánh Work xuất phát từ `e127df0e0df5b4a06259d7b05bb2a4918d764e01` và tích hợp bộ máy Khám phá, báo cáo và kiểm thử từ PR #19 tại `ed558f9078247fee2b24ae19b048ab3f445c7b0f`. PR #16 tại `4881e89f0f7115cfa8d508e8dac17060ac59e07a` được chạy thử riêng và dùng để đối chiếu phương pháp nghiên cứu. Các kiểm tra hiện tại bảo toàn trọng số 21,11% – 43,50% – 35,39%, quy tắc A/B/C/D, thay đổi giao diện đã duyệt và đường chuyển nguồn. [PR #19](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/19) · [PR #16](https://github.com/Dennis1002-gk/Hill-and-still-finalboss/pull/16)

- Node đạt 15/15 tệp. Kiểm tra chấm điểm một lượt đi từ 576 xuống 288 lần gọi trên 288 tổ hợp điều kiện. Kiểm tra ưu tiên thể loại đạt 720/720 trên 144 hồ sơ giả lập. 20 hồ sơ từng rỗng trả về 5 bài sau khi người dùng chủ động mở rộng trong ma trận 360 hồ sơ. Các kết quả này đo hành vi của mã gợi ý.
- Python đạt 9/9 ở Work và 5/5 kiểm tra huấn luyện tổng hợp ở PR #16. Bộ thử chọn bài theo sở thích của PR #16 cũng qua trên dữ liệu tổng hợp.
- Chromium đạt ở 320, 390 và 1440 px. Đã kiểm tra đồng ý xem bài tham khảo, nhãn thể loại, cột thao tác, yêu thích, hoàn tác, đánh giá, tìm và phân trang thư viện, chuyển nguồn giả lập và thiết lập. Trước khi mở trình phát, các lượt chạy không gửi yêu cầu tới YouTube, Spotify hay Supabase. Kiểm tra quyền riêng tư chỉ bao phủ luồng này.
- Với CPU giả lập chậm 4 lần, tốc độ tải 200 kB/s và độ trễ 100 ms, ba lượt chạy cho nội dung đầu tiên sau 2,324 / 2,288 / 1,096 giây. DOM sẵn sàng sau 5,736 / 5,679 / 5,816 giây. Đây là số đo đơn lẻ trong môi trường mô phỏng, không phải số đo trước và sau tối ưu.
- Thử khung nhúng thật với In the End, Creep và Would That I. API YouTube vẫn lỗi tunnel, cả ba video dừng ở thời điểm 0. Spotify hiện đúng bản thu, hai bản trong số đó hiện chữ Preview, nhưng không có phần tử âm thanh hoặc video hoạt động trong phiên kiểm tra. Đường chuyển sang đúng mã bài và nút mở nhà cung cấp đã được kiểm thử. Phát âm thanh thực tế cần được xác nhận riêng.

```bash
node --test tests/*.test.js
python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/smoke_work_preview.py http://127.0.0.1:3000/ --chromium /usr/bin/chromium
```

## Dữ liệu và quyền sử dụng

Đối chiếu 1.040 bài gợi ý, 1.524 bản ghi nghe nhạc và bảng 1.516 bản thu × 40 trường. Bảng nghe có 40 ID chưa có dòng bằng chứng ở bảng đặc trưng. Ngược lại, 32 ID trong bảng bằng chứng không có trong thư viện nghe hiện tại. Có 1.008 bài gợi ý và 1.524 bản ghi nghe nhạc có mã nhà cung cấp hợp cú pháp. Các mã này chỉ cho biết có địa chỉ mở nguồn phát.

Bộ gợi ý có 300 bài thiếu Valence, 147 bài bị giữ do mâu thuẫn và 13 bài có Valence nằm ngoài nhóm 580 ứng viên tham khảo hoặc 147 bài giữ. Đã kiểm SHA-256 của năm tệp nguồn lịch sử, đọc lại 161 vị trí của 62 bài thiếu Valence và đối chiếu mã Spotify. Có 5 bài lệch Valence hơn 0,0005 giữa các dòng cùng mã: S045, S196, S271, S297 và S300. Mỗi bài có ít nhất một dòng trùng tên và nghệ sĩ sau chuẩn hóa. Cả 62 vẫn chờ xác minh phiên bản và quyền tái sử dụng. Các con số gốc chỉ được đối chiếu trong bộ nhớ và không nằm trong báo cáo. Spotify Developer Terms cấm dùng Spotify Content để huấn luyện hoặc đưa vào mô hình AI theo các điều khoản hiện hành. [Spotify Developer Terms](https://developer.spotify.com/terms)

Bảng kết quả giữ riêng dữ liệu kỹ thuật công khai, chỉ số lịch sử đang giữ để duyệt, nhãn suy luận và trường chưa xác lập. Có sáu ô kỹ thuật có bằng chứng công khai trong bản xuất này. Chưa có các vector âm học mới cho Dynamic Range, Spectral Features, Rhythm, Timbre và Vocal Presence trên toàn thư viện. [Kết quả kiểm tra thư viện](results/work_catalog_readiness_2026-12-10.json)

Đối chiếu tệp MERP cục bộ (SHA-256 `0469927620c4d9fb8a20cdcef7badd1eff15860f5af563d5c2101d654f73a13f`) với danh sách audio chính thức. Có 3.482 dòng, 54 song ID khớp hai bên, không có dãy Valence/Arousal rỗng hoặc lệch chiều dài. Bốn neo DEAM là 115, 1334, 343 và 745. 50 bài còn lại là ứng viên, chưa được chứng minh độc lập với PMEmo/DEAM hoặc đối chiếu giấy phép từng bản thu. Một URL WAV chính thức trả HTTP 200 cho HEAD. Bước này chỉ xác nhận địa chỉ và thực hiện đối chiếu nhãn, chưa tải hay chạy suy luận WAV. Nhãn MERP dùng CC BY 4.0, giấy phép audio thay đổi theo từng bài. [MERP](https://huggingface.co/datasets/amaai-lab/MERP) · [Bài báo MERP](https://doi.org/10.3390/s23010382)

```bash
python3 scripts/audit_work_catalog.py /path/to/pinned-legacy-snapshots
```

## Kiểm chứng mô hình ngoài website

Thực nghiệm phi thương mại dùng bản phát hành DEAM gồm 1.802 bài, 520 đặc trưng openSMILE đã tổng hợp và metadata DEAM. SHA-256 bảng đặc trưng trùng bản phát hành. Nhóm là thành phần liên thông của tên nghệ sĩ chuẩn hóa, một số chỉ dấu cộng tác và vector đặc trưng trùng tuyệt đối. Chia 939 bài huấn luyện, 268 xác thực, 220 hiệu chỉnh và 375 kiểm tra, với 0 nhóm giao nhau theo tiêu chí đã áp dụng. Alias, phối hợp nghệ sĩ và bản thu gần trùng chưa được kiểm bằng fingerprint. [DEAM](https://cvml.unige.ch/databases/DEAM/) · [Bản phát hành đặc trưng](https://github.com/asher0913/deam-song-level-features/releases/tag/1) · [Bài báo DEAM](https://doi.org/10.1371/journal.pone.0173392) · [openSMILE](https://doi.org/10.1145/2502081.2502224)

MAE trung bình ở tập xác thực là 1,0911 với dự đoán trung bình, 0,7376 với Ridge và 0,7362 với Extra Trees. Chọn Extra Trees ở lần chạy này. Khoảng cách rất nhỏ với Ridge chưa đủ để kết luận Extra Trees tốt hơn Ridge. So sánh với mốc trung bình trên tập kiểm tra giữ lại:

| Đích | MAE mốc | MAE Extra Trees | RMSE Extra Trees | R² | CCC | Khoảng 95% của chênh lệch MAE |
| --- | ---: | ---: | ---: | ---: | ---: | --- |
| Valence | 1,0191 | 0,6998 | 0,8881 | 0,4694 | 0,5961 | -0,392 đến -0,239 |
| Arousal | 1,1020 | 0,6836 | 0,8478 | 0,5766 | 0,7013 | -0,499 đến -0,341 |

Khoảng sai số dùng điểm dư lớn nhất trong từng nhóm hiệu chỉnh, độ phủ danh nghĩa 90%. Độ phủ quan sát là 91,0% theo nhóm và 94,9% theo bài, với bán kính 1,973 trên thang 1–9. Ngưỡng khoảng cách đặc trưng gắn cờ 24 bài kiểm tra. MAE trên các bài còn lại nhích lên ở cả hai trục, nên chưa có bằng chứng ngưỡng này giúp chọn dự đoán chính xác hơn. Sau khi tính bất định và khoảng cách, mô hình từ chối kết luận chiều Valence cho 375/375 bài và chiều Arousal cho 366/375 bài.

Kết quả là đánh giá nội bộ trên DEAM đã dùng trước đây. Chưa có kiểm chứng độc lập trên bản thu mới hoặc tác động sau nghe. Mô hình không được đưa vào gợi ý hay nghiên cứu A/B/C/D. Cần nguồn audio có quyền, phiên bản khớp, bộ trích xuất tương thích và một tập độc lập có nhãn trước khi đánh giá khả năng áp dụng ngoài DEAM. [Kết quả mô hình](results/deam_grouped_calibration_work.json)

```bash
python3 scripts/benchmark_deam_grouped.py /path/to/deam_song_level_features.csv /path/to/metadata.zip --noncommercial-research
```
