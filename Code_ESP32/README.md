# Đồ án 2 - Firmware ESP32 (Hệ thống Giám sát Môi trường)

Đây là mã nguồn Firmware dành cho vi điều khiển ESP32, được phát triển trên nền tảng **ESP-IDF (Espressif IoT Development Framework)**. Firmware này chịu trách nhiệm đọc dữ liệu từ các cảm biến vật lý và gửi về máy chủ trung tâm để giám sát.

## 🚀 Tính năng chính

*   **Đọc cảm biến:**
    *   Nhiệt độ & Độ ẩm (Sử dụng giao tiếp I2C).
    *   Mực nước (Sử dụng GPIO/ADC).
*   **Kết nối mạng:**
    *   Kết nối Wi-Fi (Station Mode).
    *   Giao thức MQTT: Gửi dữ liệu telemetry (JSON) về máy chủ.
*   **Cảnh báo thông minh:**
    *   Gửi Email cảnh báo khi nhiệt độ/độ ẩm vượt ngưỡng.
    *   Gửi SMS/Gọi điện (thông qua module SIM) khi có sự cố khẩn cấp.
*   **Đa nhiệm (Multitasking):** Sử dụng FreeRTOS để quản lý các tác vụ (Đọc sensor, Gửi mạng, Xử lý cảnh báo) chạy song song.

## 🛠 Công nghệ & Thư viện

*   **ESP-IDF v5.x:** Framework phát triển chính hãng của Espressif.
*   **FreeRTOS:** Hệ điều hành thời gian thực giúp quản lý đa luồng.
*   **MQTT Client:** Thư viện chuẩn của ESP-IDF để giao tiếp IoT.
*   **I2C Driver:** Giao tiếp với cảm biến nhiệt độ/độ ẩm.
*   **SMTP Client:** Thư viện gửi Email cảnh báo.

## 📂 Cấu trúc thư mục

```
Draft_Project2/
├── main/
│   ├── i2c_simple_main.c  # Chương trình chính (Main Application)
│   └── CMakeLists.txt     # Cấu hình build cho thư mục main
├── common/                # Các thư viện tự viết (Components)
│   ├── i2c/               # Thư viện giao tiếp I2C
│   ├── wificon/           # Thư viện kết nối Wi-Fi
│   ├── mqtttcp/           # Thư viện xử lý MQTT
│   ├── output/            # Điều khiển GPIO đầu ra
│   ├── input/             # Đọc GPIO đầu vào
│   ├── uart/              # Giao tiếp UART (Module SIM)
│   └── smtp_client/       # Gửi Email
├── CMakeLists.txt         # Cấu hình build toàn dự án
└── sdkconfig              # Cấu hình chi tiết của ESP-IDF (được tạo tự động)
```

## 🔍 Giải thích mã nguồn chi tiết (`main/i2c_simple_main.c`)

File `i2c_simple_main.c` là nơi chứa logic chính của chương trình. Dưới đây là các khối chức năng quan trọng:

### 1. Cấu hình kết nối (Define)
Phần đầu file chứa các định nghĩa quan trọng mà bạn cần thay đổi tùy theo môi trường mạng:
```c
#define WIFI_SSID "HCMUT"          // Tên Wifi
#define WIFI_PASS "11111111?"      // Mật khẩu Wifi
#define URI "mqtt://172.19.202.228" // Địa chỉ IP của máy tính chạy Website (QUAN TRỌNG)
```

### 2. Task gửi Email (`email_task`)
Sử dụng FreeRTOS Queue để xử lý việc gửi email bất đồng bộ. Khi cảm biến phát hiện giá trị vượt ngưỡng, chương trình không gửi email ngay (vì sẽ làm treo hệ thống) mà đẩy yêu cầu vào hàng đợi (`emailQueue`). Task này sẽ lấy yêu cầu ra và gửi đi khi rảnh.

### 3. Kết nối Wi-Fi (`connect_wifi`)
Sử dụng thư viện `wificon` (trong thư mục `common`) để kết nối vào mạng. Nếu mất kết nối, hệ thống sẽ tự động thử lại.

### 4. Vòng lặp chính (Main Loop)
Trong hàm `app_main` hoặc task chính, hệ thống thực hiện chu trình:
1.  **Đọc cảm biến:** Gọi hàm đọc I2C để lấy nhiệt độ, độ ẩm.
2.  **Kiểm tra ngưỡng:** So sánh giá trị đọc được với `TEMP_THRESHOLD`. Nếu vượt quá -> Đẩy vào `emailQueue`.
3.  **Đóng gói JSON:** Tạo chuỗi JSON theo định dạng:
    ```json
    {"tem": 30.5, "hum": 65.2, "water": 1}
    ```
4.  **Gửi MQTT:** Publish chuỗi JSON lên topic `v1/devices/me/telemetry`.

## ⚙️ Hướng dẫn cấu hình và nạp code

### Yêu cầu phần cứng
*   Kit phát triển ESP32 (ESP32-WROOM-32 hoặc tương đương).
*   Cảm biến Nhiệt độ/Độ ẩm (VD: DHT11, DHT22, SHT30...).
*   Cảm biến mực nước.
*   Cáp Micro-USB để nạp code.

### Các bước thực hiện

1.  **Cài đặt môi trường:**
    *   Cài đặt Visual Studio Code.
    *   Cài đặt Extension **Espressif IDF**.

2.  **Cấu hình Wi-Fi & MQTT:**
    *   Mở file `main/i2c_simple_main.c`.
    *   Tìm và sửa các dòng sau:
        ```c
        #define WIFI_SSID "Tên_Wifi_Của_Bạn"
        #define WIFI_PASS "Mật_Khẩu_Wifi"
        
        // Thay đổi IP thành địa chỉ IP máy tính chạy Website
        #define URI "mqtt://192.168.1.X" 
        ```

3.  **Biên dịch và Nạp code:**
    *   Kết nối ESP32 vào máy tính.
    *   Chọn cổng COM: Nhấn `F1` -> `ESP-IDF: Select Port to Use`.
    *   Chọn Target: Nhấn `F1` -> `ESP-IDF: Set Espressif Device Target` -> `esp32`.
    *   Nạp code: Nhấn nút **Build, Flash and Monitor** (biểu tượng ngọn lửa) trên thanh trạng thái.

## 📊 Định dạng dữ liệu gửi đi

ESP32 sẽ gửi dữ liệu lên topic `v1/devices/me/telemetry` dưới dạng JSON:

```json
{
  "tem": 30.5,    // Nhiệt độ
  "hum": 65.2,    // Độ ẩm
  "water": 1      // Mực nước (0 hoặc 1)
}
```

## ⚠️ Khắc phục lỗi thường gặp

*   **Lỗi `sdkconfig file doesn't exists`:**
    *   Do thay đổi phiên bản ESP-IDF.
    *   Cách sửa: Xóa thư mục `build` và file `sdkconfig`, sau đó chạy lệnh `Set Espressif Device Target` lại.
*   **Lỗi không kết nối được MQTT:**
    *   Kiểm tra xem máy tính và ESP32 có chung mạng Wi-Fi không.
    *   Kiểm tra Firewall trên máy tính có chặn cổng 1883 không.
