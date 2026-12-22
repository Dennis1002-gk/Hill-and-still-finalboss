# Kiểm tra tín hiệu và trục thời gian MERP

Đã kiểm SHA-256 của ba WAV có giấy phép CC BY hoặc BY-SA và bảng `annotations_filtered.parquet` từ bản MERP đã ghim. Tín hiệu được lấy trung bình hai kênh ở tần số gốc. RMS toàn tín hiệu và RMS từng khung được tính trước khi áp cửa sổ. Trọng tâm phổ dùng cửa sổ Hann 25 ms và bước 10 ms. Đây là đặc trưng kỹ thuật của bản thu. [Bản dữ liệu MERP](https://huggingface.co/datasets/amaai-lab/MERP/tree/04d90b60d92f079f2e25759e48f233094f7af84a)

| MERP | WAV, giây | Tần số, Hz | RMS, dBFS | Trọng tâm phổ, Hz | Rater | Bước nhãn | Độ phủ nếu 2 Hz, giây |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 00_883 | 204,696 | 44.100 | −18,726 | 1.364,87 | 51 | 378 | 189,0 |
| 10_130 | 102,170 | 48.000 | −17,128 | 1.064,79 | 52 | 173 | 86,5 |
| 10_942 | 32,784 | 44.100 | −16,571 | 2.282,15 | 42 | 34 | 17,0 |

145 dòng nhãn đều có hai chuỗi Valence/Arousal hữu hạn, đồng độ dài và trong thang [−1, 1]. Tài liệu dữ liệu ghi 10 Hz. Mã xử lý của tác giả lấy trung bình từng năm quan sát thành bước 0,5 giây, cắt 30 bước từ đầu chuỗi đặc trưng và lấy đoạn cuối của nhãn tương ứng với độ dài còn lại. Độ dài thực tế của ba bài khớp hơn với nhịp 0,5 giây. Nếu giả định chuỗi bắt đầu ở giây 15 và mỗi bước đại diện cho một khoảng 0,5 giây, phần chênh ở cuối WAV lần lượt là 0,696, 0,670 và 0,784 giây. Kiểm định trước đây dùng giả định cộng 16 giây. Phần chênh quan sát được chưa đủ để xác nhận một trong hai gốc thời gian. Tệp Parquet thiếu thời điểm tuyệt đối theo mẫu nên vẫn cần xác minh gốc thời gian trước khi tính sai số dự đoán từng mốc. [Lấy trung bình và cắt nhãn](https://github.com/dorienh/MERP/blob/58bd553938f76a1e9e94a1514152eebc6f26892c/processing/pruning_deam3.py#L67-L151) · [Cắt đặc trưng](https://github.com/dorienh/MERP/blob/58bd553938f76a1e9e94a1514152eebc6f26892c/processing/feat_prune.py#L17-L39)

Bước kiểm bằng sóng sin 440 Hz biên độ 0,5 cho trọng tâm 440,04 Hz, RMS −9,0309 dBFS và dải P90−P10 dưới 0,015 dB. Mẫu im lặng cho RMS −120 dBFS và trọng tâm phổ rỗng. Ba WAV gốc đều giải mã đủ khung PCM. Chưa có trọng số HS-MER V7/V8.1 trong các tệp làm việc đã rà để chạy mô hình.

Tái hiện với Python, NumPy, SciPy và DuckDB.

```bash
OPENBLAS_NUM_THREADS=1 python3 scripts/merp_signal_preflight.py /path/to/wavs /path/to/annotations_filtered.parquet
```
