# Sàng lọc giấy phép và chồng lặp MERP

Ngày 10/12/2026. Kiểm tra 50 bài ngoài bốn neo DEAM trên bản MERP `04d90b60d92f079f2e25759e48f233094f7af84a`. Các tài liệu Parquet, danh mục WAV và mã chọn bài của tác giả khớp theo ID. Hậu tố WAV ánh xạ tới `Chart_*` trong mã của MERP. Nó không phải ID của Free Music Archive. [MERP](https://huggingface.co/datasets/amaai-lab/MERP/tree/04d90b60d92f079f2e25759e48f233094f7af84a) · [Mã chọn bài](https://github.com/dorienh/MERP/blob/cdbc3d5f9fcf0d5d51896c468528866ed9878241/analysis/codes/song_selection.py)

Đọc tối đa 8.192 byte đầu mỗi WAV bằng HTTP Range. Đối chiếu mã đường dẫn bản thu, tên bài, nghệ sĩ và URL giấy phép trong RIFF INFO với `raw_tracks.csv` từ bản metadata FMA. 28 bài có giấy phép trùng theo các trường này. 7 bài trùng URL và tên/nghệ sĩ, có giấy phép CC trong FMA nhưng thiếu URL giấy phép trong header. 3 bài có URL giấy phép khác nhau. 12 bài còn lại cần đối chiếu thêm do thiếu bằng chứng, giấy phép ngoài bộ CC URL được kiểm hoặc chỉ tìm thấy ứng viên theo tên. Hai bài trong nhóm 28 có giấy phép ghi điều khoản ND. Bản metadata FMA là ảnh chụp lịch sử. [Metadata FMA](https://github.com/mdeff/fma#data) · [Kết quả từng bài](results/merp_fma_rights_2026-12-10.json)

Đối chiếu 1.802 bản ghi DEAM cho thấy 14 bài ngoài nhóm neo có tên bài và nghệ sĩ khớp sau chuẩn hóa. Trong 28 bài có giấy phép khớp, 10 bài khớp cả tên và nghệ sĩ, 18 bài trùng nghệ sĩ. Đây là dấu hiệu chồng lặp trên metadata. Alias và bản thu tương tự vẫn cần kiểm tra bằng dấu vân tay âm thanh hoặc định danh bản thu đã xác minh. [DEAM](https://cvml.unige.ch/databases/DEAM/)

Ba bài ưu tiên có CC BY hoặc BY-SA ghi giống nhau giữa header và FMA, đồng thời không trùng nghệ sĩ theo chuẩn hóa DEAM. Đã tải chúng để kiểm tra cục bộ. Cả ba trùng kích thước và SHA-256 công bố, và FFmpeg giải mã hết tệp.

| MERP | Tên bài | Nghệ sĩ |
| --- | --- | --- |
| 00_883 | Gymnopedie 2 | nisei23 |
| 10_130 | Many Happy Returns | Guillaume Tucker |
| 10_942 | Birthday blues | Backyard Music |

Đã trích `PMEmo/metadata.csv` từ ZIP PMEmo 2018 chính thức bằng byte range và kiểm CRC khi đọc thành phần ZIP. Có 798 mã duy nhất và không thiếu tên hoặc nghệ sĩ. So khớp chính xác sau khi chuẩn hóa tên, nghệ sĩ và một số dấu phân cách cộng tác cho 50 bài MERP cho thấy 0 trùng tên bài kèm nghệ sĩ và 0 trùng nghệ sĩ. Con số 798 là số dòng bảng metadata, không phải số bài có nhãn mà tài liệu PMEmo công bố. Kiểm tra này chưa loại trừ bí danh, khác credit, bản cover hoặc bản thu tương đồng. Ba bài ưu tiên vẫn ở mức ứng viên chạy thử HS-MER V7 và V8.1, cần đối chiếu bản thu và căn chỉnh nhãn trước khi báo cáo kiểm định. [PMEmo](https://github.com/HuiZhangDB/PMEmo) · [ZIP chính thức](https://drive.google.com/file/d/1Q7nusAOdAuWkFiowBa1q5EseAUfOXqeP/view)

Tái hiện bằng Python, DuckDB và FFmpeg. Lấy `raw_tracks.csv` từ `fma_metadata.zip` chính thức, `metadata.zip` từ DEAM và `annotations_filtered.parquet` từ MERP. Bỏ tham số `--audio-dir` để chỉ đối chiếu metadata. Kho GitHub chỉ chứa báo cáo và mã kiểm tra.

```bash
python3 scripts/audit_merp_rights.py annotations_filtered.parquet raw_tracks.csv metadata.zip \
  --audio-dir /path/to/licensed-priority-wavs --pmemo-metadata /path/to/PMEmo/metadata.csv
```
