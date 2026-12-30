# Hệ thống IoT giám sát môi trường và xử lý ngập cho kho dược phẩm

**Đồ án tốt nghiệp · Trường Đại học Bách khoa, ĐHQG TP.HCM**  
Sinh viên Phan Trần Thế Huy · MSSV 2211259  
Giảng viên hướng dẫn ThS. Nguyễn Phan Hải Phú

[Đọc báo cáo](docs/report/main.pdf) · [Xem slide phản biện](docs/slides/main.pdf) · [Xem sơ đồ nguyên lý](hardware/pcb/KiCad/pharma-storage-iot-lite.pdf) · [Mở dự án KiCad](hardware/pcb/KiCad/pharma-storage-iot-lite.kicad_pro)

ESP32-S3 nhận dữ liệu nhiệt độ và độ ẩm từ SHT30, xác định mực nước bằng ba phao và điều khiển bơm bằng PWM. Bo gửi dữ liệu qua Wi-Fi hoặc 4G đến máy chủ trên AWS Lightsail. Người vận hành theo dõi số đo, lịch sử cảnh báo và cấu hình hệ thống trên dashboard.

## Cấu trúc dự án

| Thư mục | Nội dung |
| --- | --- |
| [firmware/main](firmware/main) | Chương trình ESP32-S3, thuật toán điều khiển, xử lý modem và cập nhật OTA |
| [firmware/web](firmware/web) | Giao diện dashboard dùng chung cho bo và máy chủ |
| [firmware/server](firmware/server) | Máy chủ Node.js, SQLite, cảnh báo và dữ liệu thủy văn |
| [firmware/deployment](firmware/deployment) | Triển khai máy chủ, Nginx và dịch vụ systemd |
| [firmware/tests](firmware/tests) và [monitor](firmware/monitor) | Kiểm thử phần mềm và công cụ đo trên bo |
| [hardware/pcb](hardware/pcb) | KiCad, thư viện linh kiện, BOM, Gerber, tệp khoan và biên bản kiểm tra |
| [hardware/enclosure](hardware/enclosure) | Mô hình 3D, thân và nắp hộp định dạng STL |
| [docs/report](docs/report) và [docs/slides](docs/slides) | Mã nguồn LaTeX, hình minh họa và bản PDF |
| [tools/sites](tools/sites) | Bản đồ linh kiện và trang hỗ trợ đo kiểm PCB |
| [legacy](legacy) | Phiên bản trước khi tích hợp R12, lưu để đối chiếu |

## Điều khiển bơm

Cấu hình thử nghiệm của [firmware v10](firmware/VERSION) dùng PWM 50% tại MID và 100% tại HIGH. Khi nước hạ về LOW, bơm đang chạy duy trì PWM 50%. Sau khi phao LOW hạ, AUTO có thể chạy thêm 0–3 giây. Chế độ thủ công dừng ngay khi phao LOW hạ.

| Điều kiện trong cấu hình thử nghiệm | Phản ứng |
| --- | --- |
| Sau 90 giây, phao LOW vẫn nổi | Cảnh báo chạy lâu và tiếp tục bơm nếu điều kiện bảo vệ cho phép |
| Đạt 120 giây chạy liên tục | Dừng và khóa bơm |
| Dòng vượt 325 mA | Dừng và khóa bơm |

Các mốc thời gian mới đã được kiểm tra bằng mô phỏng. Hiệu quả thoát nước sau khi phao LOW hạ cần được đánh giá trên mô hình thực. Các thông số trên phụ thuộc vào bơm và cách lắp đặt.

Để tìm luồng xử lý PWM, xem [giao diện](firmware/web/app.js), [xử lý lệnh trên máy chủ](firmware/server/server.mjs), [thuật toán chọn PWM](firmware/main/core.hpp) và [đầu ra LEDC](firmware/main/main.cpp).

## Chạy thử trên máy tính

Từ thư mục gốc của repo, dùng Python 3 để tạo giao diện và mở tệp HTML bằng trình duyệt ở chế độ mô phỏng.

```sh
cd firmware
python3 web/build.py
```

Mở `firmware/main/index.html` trực tiếp từ ổ đĩa. Để chạy máy chủ cục bộ, dùng Node.js 24 trở lên với hai khóa thử nghiệm riêng biệt. Chạy các lệnh sau trong thư mục `firmware`.

```sh
export ADMIN_KEY="$(openssl rand -hex 32)"
export DEVICE_KEY="$(openssl rand -hex 32)"
node server/server.mjs
```

Máy chủ lắng nghe tại `http://127.0.0.1:8787`. Khóa quản trị dùng để đăng nhập. Khóa thiết bị dùng để gửi dữ liệu. Máy chủ mới chỉ có số đo khi nhận dữ liệu từ thiết bị hoặc chương trình kiểm thử.

## Biên dịch

- **ESP32-S3** dùng ESP-IDF 5.5.2. Đọc [hướng dẫn firmware](firmware/README.md) và [cấu hình OTA](firmware/OTA.md). Chạy `python3 configure.py` từ thư mục `firmware` để tạo cấu hình cục bộ. Bản dựng yêu cầu khóa ký riêng tại `.private/ota.pem`. Sau khi cấu hình, chạy `bash build.sh`.
- **Báo cáo và slide** dùng XeLaTeX. Chạy `latexmk -xelatex -interaction=nonstopmode -halt-on-error main.tex` trong từng thư mục tài liệu. Giữ nguyên thư mục ảnh và các lớp LaTeX đi kèm.
- **KiCad** mở tệp `.kicad_pro` trong [hardware/pcb/KiCad](hardware/pcb/KiCad). Giữ thư mục `libraries` cùng cấp để KiCad tìm được ký hiệu và footprint.

## Cấu hình riêng

Repo không phân phối khóa ký firmware, mật khẩu Wi-Fi, khóa AWS, thông tin đăng nhập Gmail hay cơ sở dữ liệu vận hành. Thay `example.invalid` bằng tên miền của hệ thống riêng trước khi triển khai. Kiểm tra đường dẫn khóa SSH và chứng chỉ TLS trong các tập lệnh triển khai.
