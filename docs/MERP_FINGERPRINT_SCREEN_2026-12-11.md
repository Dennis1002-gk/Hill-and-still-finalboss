# Đối chiếu dấu vân tay âm thanh MERP

Kiểm tra ba bản thu MERP có bằng chứng giấy phép CC BY hoặc BY-SA phù hợp, gồm `00_883`, `10_130` và `10_942`. Dùng bản WAV đầy đủ từ MERP và các đoạn trích phát hành chính thức của DEAM và PMEmo 2018. Tệp âm thanh được dùng cục bộ cho nghiên cứu, không nằm trong kho mã. [MERP](https://huggingface.co/datasets/amaai-lab/MERP) · [DEAM](https://cvml.unige.ch/databases/DEAM/) · [PMEmo](https://github.com/HuiZhangDB/PMEmo)

## Phương pháp

Dùng Chromaprint thuật toán 1 trong FFmpeg. Dịch tương đối hai chuỗi, yêu cầu ít nhất 120 khung chồng lấp, rồi lấy tỷ lệ bit trùng lớn nhất. Mốc 0,78 dùng để đánh dấu cặp cần nghe và xác minh thủ công. Mốc này chưa được hiệu chỉnh bằng tập lớn các cặp bản thu đã gán nhãn. Kiểm tra toán học đối chiếu điểm FFT với phép đếm bit trực tiếp.

Nguồn tham chiếu đã kiểm SHA-256: DEAM `e2814325f573ade8caebc697f0efcfdf7207142b737d72558a416117ca591353` và PMEmo `ee3e9958b4cbbff84083f181710300dcf901b0d6a6a9bf3bec4b8fbea657c14d`. Ba WAV trùng SHA-256 của tệp đã duyệt trước đó trong báo cáo giấy phép.

```bash
python3 scripts/screen_merp_fingerprints.py 00_883.wav 10_130.wav 10_942.wav \
  --archive deam.zip --deam-control 0505_58.wav
python3 scripts/screen_merp_fingerprints.py 00_883.wav 10_130.wav 10_942.wav \
  --archive pmemo.zip
```

Đây là phép sàng lọc đoạn audio có trong hai bản phát hành. Các bản phối lại, cover, thay đổi tốc độ, đoạn rất ngắn hoặc đoạn ngoài phần trích có thể thoát phép so khớp. Kết quả này không đo độ chính xác của HS-MER và không đủ để xác lập một tập kiểm định độc lập quy mô lớn.

## Kết quả ngày 11/12/2026

| Kho tham chiếu | Đoạn đã so | Đoạn dưới 120 khung | Điểm cao nhất | Cặp vượt mốc 0,78 |
| --- | ---: | ---: | ---: | ---: |
| DEAM | 1.802 | 0 | 0,6424 | 0 |
| PMEmo | 751 | 43 | 0,6119 | 0 |

Cả hai lượt không ghi nhận lỗi đọc hoặc giải mã. Ba đoạn đối chứng cắt và mã hóa lại có điểm từ 0,9664 đến 0,9725. Cặp đối chứng thật MERP `0505_58` và DEAM `266` đạt 0,9828. Ba bài ưu tiên có thể dùng để chạy thử quy trình dự đoán và căn chỉnh nhãn với các giới hạn trên. [Điểm chi tiết](results/merp_fingerprints_2026-12-11.json)
