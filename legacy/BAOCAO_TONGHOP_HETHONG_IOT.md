# BÁO CÁO ĐỒ ÁN / LUẬN VĂN: HỆ THỐNG GIÁM SÁT KHO DƯỢC PHẨM THÔNG MINH IoT (SMART PHARMACEUTICAL STORAGE MONITORING SYSTEM)

---

## 📌 TÓM TẮT ĐỀ TÀI

Hệ thống cung cấp giải pháp giám sát toàn diện Nhiệt độ, Độ ẩm và Mực nước ngập theo thời gian thực cho kho bảo quản dược phẩm/vắc-xin. Hệ thống kết hợp thiết bị nhúng **ESP32**, cảm biến **SHT300**, module viễn thông **4G SIM A7680C**, hạ tầng máy chủ đám mây **AWS EC2 (Elastic IP)** và giao diện **Web Dashboard Realtime** (Node.js Express + Socket.IO + SQLite).

---

## 📂 CHƯƠNG 1: TỔNG QUAN HỆ THỐNG & NGUYÊN LÝ HOẠT ĐỘNG

### 1.1. Đặt vấn đề
- Kho dược phẩm và vắc-xin đòi hỏi duy trì nhiệt độ (2°C - 8°C hoặc < 25°C) và độ ẩm (< 70%) liên tục.
- Sự cố mất điện, nghẽn mạng Wi-Fi hoặc ngập nước có thể làm hỏng toàn bộ lô thuốc giá trị cao.
- **Giải pháp**: Xây dựng hệ thống IoT với tính năng **dự phòng mạng kép (Wi-Fi + 4G SIM)** và **cảnh báo khẩn cấp đa kênh (SMS + Email SMTP)**.

### 1.2. Kiến trúc Tổng quan 3 Tầng (3-Tier IoT Architecture)
1. **Tầng Thiết bị Nhúng (Edge Layer)**: ESP32 Node + Cảm biến SHT300 + Cảm biến nước + Module 4G SIM A7680C.
2. **Tầng Truyền tải Truyền thông (Network Layer)**:
   - Wi-Fi MQTT TCP (Chính).
   - 4G SIM Cellular LTE/GPRS (Dự phòng khi Wi-Fi bị nghẽn/chặn cổng).
3. **Tầng Máy chủ & Giao diện (Cloud & Application Layer)**:
   - AWS EC2 VPS Elastic IP.
   - Embedded Aedes MQTT Broker (Port 1883).
   - Node.js Express Web Server (Port 3000) + SQLite Database + Realtime Socket.IO.

---

## 📂 CHƯƠNG 2: THIẾT KẾ PHẦN CỨNG THIẾT BỊ NHÚNG (ESP32 NODE)

### 2.1. Danh mục Sơ đồ Phần cứng
| Linh kiện / Module | Chuẩn giao tiếp / Pin IO | Chức năng |
| :--- | :--- | :--- |
| **Vi điều khiển ESP32-WROOM-32** | Trung tâm xử lý | Xử lý đa luồng, Wi-Fi, Bluetooth BLE, UART, I2C |
| **Cảm biến SHT300** | Chuẩn I2C (SDA/SCL) | Đọc Nhiệt độ (°C) và Độ ẩm (%) chính xác cao |
| **Cảm biến Mực nước** | GPIO Digital Input (IO14) | Phát hiện ngập nước trong kho |
| **Module SIM A7680C 4G** | UART1 (TX: IO17, RX: IO16) | Gửi dữ liệu 4G MQTT & Tin nhắn SMS khẩn cấp |
| **Chân kích nguồn PWRKEY SIM** | GPIO Output (IO15 LOW) | Tự động kích nguồn module 4G SIM (Bật nguồn 8s) |
| **Đèn LED Chỉ báo Trạng thái** | GPIO Output (IO2) | Nhấp nháy báo trạng thái kết nối & cảnh báo |

---

## 📂 CHƯƠNG 3: THIẾT KẾ PHẦN MỀM THIẾT BỊ NHÚNG (ESP32 FIRMWARE)

Firmware được lập trình bằng framework chính thức **ESP-IDF 5.x (C Language)**, quản lý đa nhiệm qua FreeRTOS.

### 3.1. Các Tính năng Nổi bật trong Firmware

#### 1. Cửa sổ Bluetooth BLE Provisioning 30s khi Khởi động
- Trong **30 giây đầu tiên** sau khi bật nguồn, ESP32 phát sóng Bluetooth `PROV_PHARMA_ESP32` (PoP: `pharma123`).
- Cho phép người dùng mở ứng dụng *ESP BLE Provisioning* trên Smartphone để đổi SSID/Mật khẩu Wi-Fi.
- **Tự động gia hạn +30s**: Khi phát hiện smartphone chạm kết nối BLE, hệ thống tự động cộng thêm 30 giây để nhập mật khẩu Wi-Fi.

#### 2. Kết nối Wi-Fi 2 Cấp Thông minh (Smart Dual-Slot Wi-Fi)
- Đọc cấu hình mạng từ bộ nhớ NVS Flash.
- Thử kết nối **Private Wi-Fi (Slot 1)** $\rightarrow$ Nếu thất bại tự động chuyển sang **Public Wi-Fi (Slot 2)**.

#### 3. Thuật toán Chuyển mạch Tự động sang 4G SIM (4G Failover Mechanics)
- Theo dõi số lần gửi MQTT Wi-Fi thất bại. Nếu **thất bại 3 lần liên tiếp** (do router chặn cổng 1883 hoặc rớt IP), ESP32 tự động đóng client Wi-Fi MQTT và **kích hoạt mode 4G SIM A7680C**.
- **Tự động kiểm tra thẻ SIM (`AT+CPIN?`)**: Phát hiện khay SIM trống (`SIM not inserted`) để tự động bỏ qua việc chạy thử lệnh SMS/4G vô ích.

#### 4. Cảnh báo Khẩn cấp Đa kênh (Multi-Channel Alert)
- **Cảnh báo SMS**: Gửi tin nhắn SMS khẩn cấp qua lệnh AT `AT+CMGS` khi Nhiệt độ > 30°C hoặc Độ ẩm > 70% (Tự động chống spam 15 phút/lần).
- **Email SMTP SSL/TLS (Chuẩn `AUTH PLAIN`)**: Kết nối mã hóa SSL Port 465 tới `smtp.gmail.com`. Dùng chuẩn mã hóa `AUTH PLAIN` nguyên tử (Single-step Base64) chống trễ mạng và chống nhiễu đa luồng.

#### 5. Chẩn đoán Sức khỏe Hệ thống (System Health Diagnostics)
- Tự động đo và in log cường độ sóng Wi-Fi RSSI (`dBm`) và dung lượng bộ nhớ RAM Heap khả dụng (`Free RAM Heap Bytes`).

---

## 📂 CHƯƠNG 4: THIẾT KẾ MÁY CHỦ CLOUD (AWS EC2 VPS) & MQTT BROKER

### 4.1. Hạ tầng Đám mây AWS EC2 & Elastic IP
- **Hệ điều hành**: Ubuntu Linux Server 22.04 LTS trên đám mây AWS.
- **Elastic IP Cố định (`13.237.117.137`)**: Đảm bảo địa chỉ IP không bị thay đổi khi Restart Server, giúp ESP32 duy trì kết nối bền vững mà không cần re-flash firmware.
- **Security Group Rules**: Mở các cổng `22` (SSH), `3000` (Web HTTP), `1883` (MQTT Broker), `9000` (TCP Server).

### 4.2. Kiến trúc Máy chủ Node.js Fullstack
- **Aedes MQTT Broker Nhúng (Embedded Port 1883)**: Lắng nghe cổng 1883 trên `0.0.0.0`, tự động tiếp nhận dữ liệu từ topic `v1/devices/me/telemetry` và giải mã JSON payload `{"tem": X, "hum": Y, "water": Z}`.
- **Cơ sở Dữ liệu SQLite 3**: Lưu trữ cấu trúc bảng `devices`, `sensors`, và `sensor_data`. Tự động tạo thư mục `data/data.db` an toàn.
- **Cấu hình CORS Middleware**: Cho phép truy cập API an toàn từ mọi nguồn gốc trình duyệt (`origin: '*'`).
- **Quản lý Dịch vụ 24/7 bằng PM2**: Khởi chạy ngầm dịch vụ `pharma-web` tự động bật lại khi server reboot (`pm2 startup`).

---

## 📂 CHƯƠNG 5: GIAO DIỆN WEB DASHBOARD REALTIME & BÁO CÁO

### 5.1. Các Tính năng trên Giao diện Web
1. **Realtime Dashboard**: Truyền phát dữ liệu nhiệt độ, độ ẩm, mực nước lên biểu đồ theo thời gian thực thông qua Socket.IO WebSocket (không cần F5 trang web).
2. **Quản lý Thiết bị & Trạng thái**: Hiển thị trạng thái Online/Offline, địa chỉ IP và thời gian cập nhật cuối của ESP32.
3. **Trung tâm Báo cáo & Xuất Dữ liệu (Reports & Analytics)**:
   - Lọc dữ liệu theo Hôm nay / 7 ngày / 30 ngày / Tùy chọn.
   - Tính toán chỉ số thống kê trung bình Min, Max, Average.
   - Xuất danh sách nhật ký cảnh báo sự cố vượt ngưỡng.

---

## 📂 CHƯƠNG 6: THỬ NGHIỆM, ĐÁNH GIÁ & KẾT LUẬN

### 6.1. Kết quả Thử nghiệm Thực tế
- **Thời gian đáp ứng Wi-Fi MQTT**: < 1.5 giây.
- **Thời gian gửi Email & SMS Cảnh báo khi vượt ngưỡng**: < 3.5 giây.
- **Khả năng dự phòng 4G SIM**: Chuyển mạch mượt mà sang 4G SIM khi mạng Wi-Fi bị ngắt.
- **Độ ổn định máy chủ**: Chạy liên tục 24/7 trên AWS Cloud VPS.

### 6.2. Hướng Phát triển Đề tài
- Tích hợp thêm mã hóa TLS cho luồng MQTT (Port 8883).
- Phát triển thêm App Mobile iOS/Android bản native.
- Mở rộng điều khiển thiết bị ngoại vi (bật quạt, máy phun sương, còi hú) qua Relay.
