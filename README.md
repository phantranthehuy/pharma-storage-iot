# Hệ Thống IoT Giám Sát Vi Khí Hậu & Chống Ngập Kho Dược Phẩm Thông Minh
### Smart Pharmaceutical Storage IoT Monitoring & Automated Flood Protection System

[![Course](https://img.shields.io/badge/Course-EE4011%20Project-0066CC.svg)](https://hcmut.edu.vn/)
[![Institution](https://img.shields.io/badge/Institution-HCMUT%20(B%C3%A1ch%20Khoa%20TP.HCM)-003366.svg)](https://dee.hcmut.edu.vn/)
[![ESP-IDF](https://img.shields.io/badge/ESP--IDF-v5.x-E7352C.svg?logo=espressif)](https://docs.espressif.com/projects/esp-idf/en/latest/esp32/)
[![FreeRTOS](https://img.shields.io/badge/RTOS-FreeRTOS-3C873A.svg)](https://www.freertos.org/)
[![Node.js](https://img.shields.io/badge/Backend-Node.js%20%7C%20Express-339933.svg?logo=node.js)](https://nodejs.org/)
[![MQTT](https://img.shields.io/badge/Protocol-MQTT%20(Aedes)-660066.svg?logo=mqtt)](https://mqtt.org/)
[![Socket.IO](https://img.shields.io/badge/Realtime-Socket.IO-010101.svg?logo=socket.io)](https://socket.io/)
[![Database](https://img.shields.io/badge/Database-SQLite3-003B57.svg?logo=sqlite)](https://www.sqlite.org/)
[![Cloud](https://img.shields.io/badge/Cloud-AWS%20EC2%20Ubuntu-FF9900.svg?logo=amazon-aws)](https://aws.amazon.com/ec2/)
[![License](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

---

## 📌 Giới Thiệu Tổng Quan (Project Overview)

Trong bảo quản dược phẩm và vắc-xin tại các kho thuốc bệnh viện, cơ sở y tế và kho phân phối, việc tuân thủ nghiêm ngặt tiêu chuẩn **GSP (Good Storage Practices — Thực hành tốt bảo quản thuốc của Bộ Y tế)** là điều kiện tiên quyết:
- **Nhiệt độ phòng tiêu chuẩn:** $15^\circ\text{C} - 30^\circ\text{C}$ (hoặc $2^\circ\text{C} - 8^\circ\text{C}$ đối với kho lạnh/vắc-xin).
- **Độ ẩm tương đối ($RH$):** Không vượt quá $70\%$.

Tuy nhiên, trước hiện tượng biến đổi khí hậu, mưa lớn và triều cường dâng cao gây ngập úng đô thị cục bộ, rủi ro ngập lụt kho dược không chỉ phá hủy hoàn toàn các lô thuốc giá trị cao mà còn tiềm ẩn nguy cơ chập cháy điện lưới và hỏng hóc thiết bị lưu trữ.

**Dự án này mang đến một giải pháp IoT toàn diện 3 tầng (3-Tier IoT Architecture):**
1. **Giám sát vi khí hậu & phát hiện ngập nước theo thời gian thực:** Thu thập Nhiệt độ, Độ ẩm chính xác cao bằng cảm biến công nghiệp **SHT30** (I2C) và phát hiện mực nước ngập tức thời bằng cảm biến phao từ (GPIO Digital).
2. **Cơ chế chống ngập & điều khiển máy bơm thông minh (LEDC PWM):**
   - **Tự động xả nước khẩn cấp (Auto-Drain):** Tự động kích hoạt máy bơm công suất $100\%$ PWM ngay khi phát hiện ngập nước (Mức 1).
   - **Cơ chế đếm lùi làm mát & chống chập cháy (5-minute Cooldown Delay):** Khi mực nước rút về $0$, máy bơm tiếp tục duy trì hoạt động trong $300\text{ giây}$ (5 phút) để hút kiệt nước đọng trước khi tự động ngắt.
   - **Điều khiển từ xa linh hoạt:** Người vận hành có thể chủ động điều chỉnh công suất máy bơm từ xa ($0\% - 100\%$ hoặc $0 - 255\text{ duty}$) qua thanh trượt Realtime trên Web Dashboard.
3. **Hệ thống cảnh báo đa kênh phân cấp:**
   - **Email SMTP SSL/TLS (Cổng 465):** Gửi email khẩn cấp tới quản trị viên kèm bộ đếm chống spam ($15\text{ phút/lần}$).
   - **Cảnh báo trực quan & âm thanh (Web Audio API):** Banners trạng thái theo mã màu GSP kèm chuông bíp cảnh báo tức thời trên Web Dashboard.
   - **Module SIM 4G A7680C:** Hỗ trợ gửi tin nhắn SMS, quay số gọi điện khẩn cấp và cơ chế dự phòng truyền số liệu 4G MQTT khi mất kết nối Wi-Fi.
4. **Trung tâm Báo cáo & Truy vết dữ liệu (Audit Trail):** Lưu trữ chuỗi thời gian vào **SQLite3**, hỗ trợ bộ lọc dữ liệu đa dạng và trích xuất báo cáo đo lường chuyên nghiệp dưới định dạng **CSV, Excel và PDF**.

---

## 🏗️ Kiến Trúc Tổng Quan Hệ Thống (System Architecture)

```
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                               TẦNG THIẾT BỊ NHÚNG (EDGE LAYER)                           │
│                                                                                         │
│  ┌─────────────────────────┐  I2C (SDA:IO21, SCL:IO22)  ┌────────────────────────────┐  │
│  │   Cảm biến SHT30        │ ─────────────────────────> │                            │  │
│  │   (Nhiệt độ & Độ ẩm)    │                            │                            │  │
│  └─────────────────────────┘                            │                            │  │
│  ┌─────────────────────────┐   GPIO 14 (Digital In)     │     ESP32-WROOM-32         │  │
│  │   Cảm biến Phao Nước    │ ─────────────────────────> │     (ESP-IDF 5.x /         │  │
│  │   (Mực nước ngập 0/1)   │                            │      FreeRTOS Multitask)   │  │
│  └─────────────────────────┘                            │                            │  │
│  ┌─────────────────────────┐   LEDC PWM (GPIO 26)       │                            │  │
│  │   Máy Bơm Xả Nước 12V   │ <───────────────────────── │                            │  │
│  │   (Duty: 0 - 255)       │                            │                            │  │
│  └─────────────────────────┘                            └─────────────┬──────────────┘  │
│  ┌─────────────────────────┐   UART1 (TX:IO17, RX:IO16)               │                 │
│  │   Module SIM A7680C 4G  │ <────────────────────────────────────────┘                 │
│  │   (SMS / Call / 4G MQTT)│                                                            │
│  └─────────────────────────┘                                                            │
└───────────────────────────────────────────────┬─────────────────────────────────────────┘
                                                │
                 Wi-Fi MQTT (TCP Port 1883)     │      4G Cellular Fallback /
                 & HTTP POST (Port 3000)        │      SMTP SSL (Gmail Port 465)
                                                ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                         TẦNG MÁY CHỦ CLOUD (AWS EC2 & BROKER LAYER)                     │
│                                                                                         │
│  ┌───────────────────────────────────────────────────────────────────────────────────┐  │
│  │ AWS EC2 Ubuntu 22.04 LTS VPS (Elastic IP: 13.237.117.137)                         │  │
│  │                                                                                   │  │
│  │  ┌────────────────────────┐    Internal Event Bus    ┌─────────────────────────┐  │  │
│  │  │  Aedes MQTT Broker     │ <──────────────────────> │  Node.js Express Server │  │  │
│  │  │  (Port 1883 / QoS 1)   │                          │  (REST API / Port 3000) │  │  │
│  │  └────────────────────────┘                          └───────────┬─────────────┘  │  │
│  │                                                                  │                │  │
│  │  ┌────────────────────────┐    Query & Aggregation               │                │  │
│  │  │  SQLite3 Database      │ <────────────────────────────────────┘                │  │
│  │  │  (data/data.db)        │                                                       │  │
│  │  └────────────────────────┘                                                       │  │
│  └──────────────────────────────────────────────────────────────────┬────────────────┘  │
└─────────────────────────────────────────────────────────────────────┼───────────────────┘
                                                                      │
                                          WebSocket / Socket.IO       │  RESTful API
                                          (< 50ms Realtime Stream)    │  (HTTP / Port 3000)
                                                                      ▼
┌─────────────────────────────────────────────────────────────────────────────────────────┐
│                     TẦNG ỨNG DỤNG & GIAO DIỆN NGƯỜI DÙNG (APPLICATION LAYER)             │
│                                                                                         │
│  ┌───────────────────────────────────────────────────────────────────────────────────┐  │
│  │ Web Dashboard (HTML5, CSS3, Vanilla JavaScript, Chart.js, Web Audio API)          │  │
│  │                                                                                   │  │
│  │  • Real-time Telemetry Dashboard (Live Charts & GSP Status Indicators)            │  │
│  │  • Remote Pump PWM Slider Control (Duty 0-255 / Percent 0-100%)                   │  │
│  │  • Multi-Level Acoustic Alarm (Web Audio API Chimes & Banners)                    │  │
│  │  • Device Activity & Heartbeat Tracking (Auto-Offline Detection > 60s)            │  │
│  │  • Historical Telemetry & Analytics Center (CSV / Excel / PDF Export)             │  │
│  └───────────────────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────────────────┘
```

---

## 📁 Cấu Trúc Thư Mục Toàn Dự Án (Repository Structure)

```text
pharma-storage-iot/
├── Code_ESP32/                           # MÃ NGUỒN FIRMWARE ESP32 (ESP-IDF 5.x C)
│   ├── CMakeLists.txt                    # Cấu hình build chính cho dự án ESP-IDF
│   ├── sdkconfig                         # File cấu hình phân vùng, xung nhịp & RTOS
│   ├── components/                       # Các khối driver phần cứng & giao thức
│   │   ├── i2c/                          # Driver giao tiếp I2C đọc cảm biến SHT30
│   │   │   ├── CMakeLists.txt
│   │   │   ├── i2c.c
│   │   │   └── i2c.h
│   │   ├── input/                        # Driver GPIO Input đọc phao cảm biến nước
│   │   │   ├── CMakeLists.txt
│   │   │   ├── input.c
│   │   │   └── input.h
│   │   ├── output/                       # Driver LEDC PWM điều khiển máy bơm & LED
│   │   │   ├── CMakeLists.txt
│   │   │   ├── output.c                  # Cấu hình Timer 0, Kênh 0, 5kHz, 8-bit duty
│   │   │   └── output.h
│   │   ├── wificon/                      # Quản lý kết nối Wi-Fi thông minh & tự phục hồi
│   │   │   ├── CMakeLists.txt
│   │   │   ├── wificon.c
│   │   │   └── wificon.h
│   │   ├── mqtttcp/                      # Client MQTT (Publish Telemetry, Sub RPC PWM)
│   │   │   ├── CMakeLists.txt
│   │   │   ├── mqtttcp.c
│   │   │   └── mqtttcp.h
│   │   ├── smtp_client/                  # Client SMTP SSL/TLS gửi Email qua Gmail 465
│   │   │   ├── CMakeLists.txt
│   │   │   ├── smtp_client.c
│   │   │   └── smtp_client.h
│   │   └── uart/                         # Driver UART1 điều khiển Module SIM A7680C 4G
│   │       ├── CMakeLists.txt
│   │       ├── uart.c                    # Gửi SMS, quay số gọi thoại, 4G MQTT
│   │       └── uart.h
│   └── main/                             # Điểm khởi chạy chương trình chính
│       ├── CMakeLists.txt
│       ├── Kconfig.projbuild
│       ├── certs/
│       │   └── cacert.pem                # Chứng chỉ gốc Root CA cho mã hóa SSL/TLS
│       └── i2c_simple_main.c             # FreeRTOS tasks: email_task, send_mqtt, sensor
│
├── Code_Website/                         # MÃ NGUỒN BACKEND SERVER & GIAO DIỆN WEB
│   ├── config/
│   │   └── database.js                   # Kết nối & tự động khởi tạo bảng SQLite3
│   ├── controllers/
│   │   ├── deviceController.js           # CRUD và quản trị vòng đời thiết bị IoT
│   │   ├── sensorController.js           # Quản lý metadata cảm biến
│   │   └── readingController.js          # Truy vấn dữ liệu lịch sử & thống kê Min/Max/Avg
│   ├── models/
│   │   ├── deviceModel.js                # Quản lý thiết bị & giám sát Inactivity (60s)
│   │   ├── sensorModel.js                # Schema cảm biến
│   │   └── readingModel.js               # Lưu trữ dữ liệu chuỗi thời gian & cảnh báo
│   ├── routes/
│   │   └── api.js                        # REST API (/api/devices, /api/pump/control, ...)
│   ├── services/
│   │   ├── mqttServer.js                 # Embedded Aedes MQTT Broker (Port 1883)
│   │   ├── socketServer.js               # Socket.IO WebSocket Server (Port 3000)
│   │   └── tcpServer.js                  # TCP Server dự phòng (Port 9000)
│   ├── public/                           # Frontend tĩnh (HTML5, CSS3, JavaScript)
│   │   ├── css/
│   │   │   └── styleindex.css            # Stylesheet responsive, Dark/Light card UI
│   │   ├── js/
│   │   │   ├── dashboard.js              # Xử lý đồ thị Live Chart.js, Slider PWM, Audio
│   │   │   ├── data.js                   # Bảng hiển thị dữ liệu đo đạc trực quan
│   │   │   ├── reports.js                # Trung tâm báo cáo, lọc ngày & xuất CSV/Excel/PDF
│   │   │   ├── devices.js                # Quản lý danh sách & trạng thái Online/Offline
│   │   │   ├── sensors.js                # Cấu hình cảm biến
│   │   │   ├── settings.js               # Cấu hình ngưỡng cảnh báo hệ thống
│   │   │   ├── auth-check.js             # Kiểm tra phiên đăng nhập
│   │   │   ├── login.js & register.js    # Xác thực người dùng
│   │   │   └── profile.js                # Thông tin tài khoản
│   │   ├── icons/                        # Hệ thống biểu tượng giao diện (SVG)
│   │   ├── image/                        # Hình ảnh, banner & logo BKU
│   │   ├── dashboard.html                # Màn hình giám sát trung tâm
│   │   ├── data.html                     # Màn hình dữ liệu chi tiết
│   │   ├── reports.html                  # Màn hình báo cáo & phân tích
│   │   ├── devices.html                  # Màn hình thiết bị
│   │   ├── sensors.html                  # Màn hình cảm biến
│   │   ├── settings.html                 # Màn hình cài đặt ngưỡng
│   │   ├── login.html & register.html    # Trang đăng nhập / đăng ký
│   │   └── profile.html                  # Trang cá nhân
│   ├── scripts/
│   │   ├── reset-db.js                   # Script dọn dẹp & reset database
│   │   ├── server-model.js               # Script giả lập máy chủ
│   │   └── tcp-model.js                  # Script giả lập thiết bị gửi gói tin TCP
│   ├── package.json                      # Danh mục thư viện phụ thuộc Node.js
│   └── server.js                         # Entry Point khởi chạy toàn bộ dịch vụ Web
│
├── Code_Latex/                           # BÁO CÁO HỌC THUẬT & BÀI THUYẾT TRÌNH (LATEX)
│   ├── bkureport.cls                     # Class LaTeX chuẩn mẫu luận văn ĐH Bách Khoa
│   ├── main.tex                          # File biên dịch báo cáo chính
│   ├── main.pdf                          # File PDF báo cáo hoàn chỉnh
│   ├── frontmatter/                      # Trang bìa, nhiệm vụ đề tài, nhận xét, tóm tắt
│   ├── chapters/                         # Nội dung chi tiết 5 chương báo cáo
│   │   ├── chap1.tex                     # Tổng quan đề tài & đặt vấn đề GSP
│   │   ├── chap2.tex                     # Thiết kế kiến trúc phần cứng & sơ đồ nguyên lý
│   │   ├── chap3.tex                     # Thiết kế phần mềm nhúng ESP32 & FreeRTOS
│   │   ├── chap4.tex                     # Thiết kế Cloud Server, MQTT & Web Dashboard
│   │   └── chap5.tex                     # Kết quả thực nghiệm, đánh giá & hướng phát triển
│   ├── backmatter/                       # Kết luận, tài liệu tham khảo & phụ lục
│   ├── images/                           # Sơ đồ khối, lưu đồ thuật toán & ảnh chụp thực tế
│   └── Project_presentation/             # Slide thuyết trình Beamer chuẩn BKU
│       ├── bkpresentation.cls
│       ├── main.tex
│       └── images/
│
├── BAOCAO_TONGHOP_HETHONG_IOT.md         # Báo cáo tổng kết kỹ thuật tiếng Việt chi tiết
├── LICENSE                               # Giấy phép mã nguồn mở MIT License
└── README.md                             # Tài liệu hướng dẫn sử dụng dự án
```

---

## ⚡ Sơ Đồ Đấu Nối Phần Cứng (Hardware Pinout & Wiring)

| Thiết Bị / Module | Chân Linh Kiện | Chân ESP32-WROOM-32 | Chức Năng Hoạt Động |
| :--- | :--- | :--- | :--- |
| **Cảm biến SHT30** | `VCC` / `GND` | `3.3V` / `GND` | Nguồn cấp hoạt động cảm biến vi khí hậu |
| | `SDA` | `GPIO 21` | Đường dữ liệu I2C (Bus I2C Master) |
| | `SCL` | `GPIO 22` | Đường xung clock I2C ($100\text{ kHz}$) |
| **Cảm biến Phao Nước** | `Signal` | `GPIO 14` | Đầu vào Digital Input phát hiện ngập nước ($0$: Cạn, $1$: Ngập) |
| **Máy Bơm Xả Nước (DC)** | `PWM Gate (MOSFET)` | `GPIO 26` | Đầu ra điều xung LEDC PWM ($5\text{ kHz}$, 8-bit resolution: $0-255$) |
| **Đèn LED Trạng Thái** | `Anode (+)` | `GPIO 2` | LED chỉ báo kết nối mạng & chu kỳ hoạt động |
| **Module SIM A7680C 4G** | `TXD` | `GPIO 16 (RX1)` | ESP32 nhận dữ liệu UART từ Module SIM ($115200\text{ bps}$) |
| | `RXD` | `GPIO 17 (TX1)` | ESP32 truyền lệnh AT đến Module SIM ($115200\text{ bps}$) |
| | `PWRKEY` | `GPIO 15` | Kích nguồn Module SIM (Kéo LOW trong $8\text{ giây}$) |

---

## ⚙️ Hướng Dẫn Cài Đặt & Vận Hành (Quick Start Guide)

### 1. Khởi Chạy Máy Chủ Web & MQTT Broker (`Code_Website`)

#### Yêu cầu môi trường:
- **Node.js:** Phiên bản `>= 16.x`
- **npm:** Phiên bản `>= 8.x`

#### Các bước thực hiện:
```bash
# 1. Di chuyển vào thư mục máy chủ
cd Code_Website

# 2. Cài đặt các gói phụ thuộc
npm install

# 3. Khởi chạy máy chủ (Tự động bật Web HTTP Port 3000, MQTT Broker Port 1883, TCP Port 9000)
npm start

# Hoặc khởi chạy thông qua PM2 trên Cloud VPS để duy trì dịch vụ 24/7:
pm2 start server.js --name "pharma-storage-web"
pm2 save
```

#### Truy cập hệ thống:
- **Web Dashboard:** [http://localhost:3000](http://localhost:3000) *(Hoặc IP Public của Cloud VPS, ví dụ: `http://13.237.117.137:3000`)*
- **API Health Check:** `http://localhost:3000/api/system/info`

---

### 2. Biên Dịch & Nạp Firmware ESP32 (`Code_ESP32`)

#### Yêu cầu môi trường:
- **ESP-IDF:** Phiên bản `v5.0` trở lên hoặc tiện ích mở rộng **Espressif IDF** trên VS Code.
- Cáp nạp Micro-USB / Type-C kết nối ESP32 vào máy tính.

#### Cấu hình thông số mạng trong `Code_ESP32/main/i2c_simple_main.c`:
```c
#define WIFI_SSID_1        "Ten_Wifi_Chinh"
#define WIFI_PASS_1        "Mat_Khau_Wifi"
#define WIFI_SSID_2        "Ten_Wifi_Phu"
#define WIFI_PASS_2        ""

#define SERVER_IP          "13.237.117.137"              // Địa chỉ IP của Web Server / VPS
#define URI                "mqtt://13.237.117.137:1883"  // URI kết nối MQTT Broker
#define SENDER_EMAIL       "your-email@gmail.com"        // Gmail gửi cảnh báo
#define SENDER_PASSWORD    "your-app-password"           // App Password 16 ký tự Gmail
#define RECIPIENT_EMAIL    "recipient@gmail.com"         // Email nhận cảnh báo
#define NUM_PHONE          "+84xxxxxxxxx"                // Số điện thoại nhận SMS / Cuộc gọi
```

#### Biên dịch và nạp code:
```bash
# 1. Di chuyển vào thư mục firmware
cd Code_ESP32

# 2. Kích hoạt môi trường ESP-IDF (Linux/macOS)
. $HOME/esp/esp-idf/export.sh

# 3. Chọn target ESP32
idf.py set-target esp32

# 4. Biên dịch, nạp và mở Serial Monitor
idf.py build
idf.py -p /dev/ttyUSB0 flash monitor
# (Trên macOS thường là /dev/tty.usbserial-XXXX, trên Windows là COMx)
```

---

### 3. Biên Dịch Báo Cáo & Slide Thuyết Trình (`Code_Latex`)

#### Yêu cầu:
- Bản phân phối TeX: **TeX Live** (Linux/macOS) hoặc **MiKTeX** (Windows).
- Trình biên dịch: `xelatex` hoặc `pdflatex`.

```bash
# Biên dịch báo cáo chính
cd Code_Latex
xelatex main.tex
xelatex main.tex

# Biên dịch slide thuyết trình
cd Project_presentation
xelatex main.tex
```

---

## 📡 Định Dạng Giao Thức Truyền Dữ Liệu (Payload Formats)

### 1. ESP32 Gửi Dữ Liệu Đo Đạc (MQTT Publish Telemetry)
- **Topic:** `v1/devices/me/telemetry`
- **JSON Payload mẫu:**
```json
{
  "tem": 26.45,
  "hum": 58.30,
  "water": 0,
  "pump_pwm": 0,
  "cmd_ack": "OK",
  "cmd_status": "Hoat dong binh thuong",
  "pump_status": "May bom dang tat"
}
```

### 2. Gói Tin Cảnh Báo Khẩn Cấp Khi Ngập Nước (Water Breach Alert)
```json
{
  "tem": 26.45,
  "hum": 58.30,
  "water": 1,
  "pump_pwm": 255,
  "cmd_ack": "OK",
  "cmd_status": "Tu dong BAT may bom (Muc nuoc = 1)",
  "pump_status": "CANH BAO NGUY HIEM: Muc nuoc = 1! May bom da tu dong BAT 100% cong suat!",
  "alert_type": "WATER_BREACH",
  "alert_title": "🚨 CẢNH BÁO MỰC NƯỚC (MỨC 1)",
  "alert_msg": "Phat hien ngap nuoc! May bom da tu dong BAT 100% cong suat de xa nuoc.",
  "alert_level": "danger"
}
```

### 3. Điều Khiển Công Suất Máy Bơm Từ Web (RPC PWM Command)
- **Topic:** `v1/devices/me/rpc/request/1` hoặc `v1/devices/me/pump`
- **JSON Payload mẫu:**
```json
{
  "method": "setPumpPwm",
  "params": 180,
  "pump_pwm": 180,
  "timestamp": "2026-08-19T10:30:00.000Z"
}
```

---

## 🔌 Danh Mục API Phía Máy Chủ (RESTful API Reference)

| Phương Thức | Endpoint | Mô Tả Chức Năng |
| :--- | :--- | :--- |
| `GET` | `/api/devices` | Lấy danh sách tất cả thiết bị IoT cùng trạng thái Online/Offline |
| `GET` | `/api/sensors` | Lấy danh sách thông tin cấu hình tất cả cảm biến |
| `GET` | `/api/data` | Truy vấn dữ liệu đo đạc gần nhất hoặc theo khoảng thời gian |
| `POST` | `/api/sensor-data` | API tiếp nhận dữ liệu telemetry từ ESP32 qua giao thức HTTP POST |
| `POST` | `/api/pump/control` | Gửi lệnh điều khiển công suất PWM máy bơm ($0 - 255$) qua MQTT |
| `GET` | `/api/system/info` | Lấy thông tin tài nguyên máy chủ (Uptime, Memory, Node Version) |
| `POST` | `/api/reset-data` | Reset cơ sở dữ liệu và tái tạo schema bảng SQLite3 |

---

## 👥 Đội Ngũ Thực Hiện & Đơn Vị (Credits & Acknowledgments)

- **Sinh viên thực hiện:** Phan Trần Thế Huy — MSSV: `2211259`
- **Giảng viên hướng dẫn:** ThS. Nguyễn Xuân Xinh
- **Bộ môn:** Kỹ thuật Điện tử — Khoa Điện - Điện tử
- **Trường:** Đại học Bách Khoa — ĐHQG-HCM (HCMUT)
- **Học phần:** EE4011 — Đồ án Chuyên ngành Điện tử

---

## 📜 Giấy Phép Bản Quyền (License)

Dự án được phân phối dưới giấy phép mã nguồn mở **MIT License**. Chi tiết xem tại file [LICENSE](LICENSE).

