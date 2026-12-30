# Đồ án 2 - Hệ thống Giám sát Môi trường (Website)

Đây là phần mềm máy chủ (Backend & Frontend) cho hệ thống giám sát môi trường (Nhiệt độ, Độ ẩm, Mực nước) sử dụng ESP32. Hệ thống này đóng vai trò là trung tâm điều khiển, thu thập dữ liệu từ các thiết bị IoT, lưu trữ vào cơ sở dữ liệu và hiển thị trực quan cho người dùng.

## 🚀 Tính năng chính

*   **Dashboard trực quan:** Hiển thị dữ liệu thời gian thực (Real-time) dưới dạng biểu đồ và bảng số liệu.
*   **MQTT Broker tích hợp:** Tự động nhận dữ liệu từ ESP32 thông qua giao thức MQTT mà không cần cài đặt phần mềm bên thứ 3 (như Mosquitto hay ThingsBoard).
*   **Quản lý thiết bị:** Tự động phát hiện và thêm thiết bị mới khi chúng kết nối vào hệ thống.
*   **Cảnh báo:** Hiển thị trạng thái kết nối của thiết bị (Online/Offline).
*   **Lưu trữ dữ liệu:** Sử dụng SQLite để lưu trữ lịch sử đo đạc của cảm biến.

## 🛠 Công nghệ sử dụng

### Backend (Server)
*   **Node.js:** Môi trường chạy JavaScript phía server.
*   **Express.js:** Framework web server mạnh mẽ để xử lý API và phục vụ file tĩnh.
*   **Aedes:** Thư viện MQTT Broker hiệu năng cao, được nhúng trực tiếp vào ứng dụng Node.js.
*   **SQLite3:** Cơ sở dữ liệu quan hệ nhẹ, không cần cài đặt server riêng, phù hợp cho các ứng dụng nhúng và IoT vừa và nhỏ.
*   **Socket.IO:** Thư viện giao tiếp thời gian thực (WebSocket) để đẩy dữ liệu từ Server xuống trình duyệt ngay lập tức.

### Frontend (Giao diện)
*   **HTML5 / CSS3:** Xây dựng giao diện người dùng hiện đại, responsive.
*   **JavaScript (Vanilla):** Xử lý logic phía client mà không cần framework nặng nề (như React/Vue), giúp tối ưu tốc độ tải.
*   **Chart.js:** Thư viện vẽ biểu đồ đẹp mắt và linh hoạt.
*   **Socket.IO Client:** Nhận dữ liệu thời gian thực từ server để cập nhật biểu đồ mà không cần tải lại trang.

## 📂 Cấu trúc thư mục

```
Code Website/
├── config/             # Cấu hình hệ thống
│   └── database.js     # Kết nối và khởi tạo bảng SQLite
├── controllers/        # Xử lý logic nghiệp vụ (MVC pattern)
│   ├── deviceController.js
│   ├── readingController.js
│   └── sensorController.js
├── models/             # Tương tác với cơ sở dữ liệu
│   ├── deviceModel.js
│   ├── readingModel.js
│   └── sensorModel.js
├── public/             # File tĩnh (Frontend)
│   ├── css/            # Giao diện (Styles)
│   ├── js/             # Logic Frontend (Dashboard, Charts)
│   ├── icons/          # Icon hệ thống
│   └── *.html          # Các trang giao diện
├── routes/             # Định tuyến API
│   └── api.js
├── services/           # Các dịch vụ nền
│   ├── mqttServer.js   # MQTT Broker (Nhận dữ liệu từ ESP32)
│   ├── socketServer.js # WebSocket Server (Gửi dữ liệu xuống Web)
│   └── tcpServer.js    # TCP Server (Dự phòng/Mô phỏng)
├── server.js           # Điểm khởi chạy ứng dụng (Entry point)
├── package.json        # Khai báo thư viện phụ thuộc
└── data.db             # File cơ sở dữ liệu SQLite (Tự tạo khi chạy)
```

## 🔍 Giải thích mã nguồn chi tiết

### 1. MQTT Broker (`services/mqttServer.js`)
Đây là trái tim của hệ thống giao tiếp IoT. Thay vì dùng một phần mềm Broker rời (như Mosquitto), chúng ta nhúng trực tiếp Broker vào Node.js bằng thư viện `aedes`.

*   **Khởi tạo Server:** Tạo một TCP server lắng nghe ở cổng `1883`.
*   **Xử lý tin nhắn (`aedes.on('publish')`):**
    *   Lắng nghe mọi gói tin được gửi đến.
    *   Kiểm tra Topic: Chỉ xử lý nếu topic là `v1/devices/me/telemetry`.
    *   **Phân tích JSON:** Chuyển đổi chuỗi payload (VD: `{"tem": 30, "hum": 60}`) thành object.
    *   **Lưu DB:** Gọi `ReadingModel` để lưu dữ liệu vào SQLite.
    *   **Real-time:** Gọi `io.emit('dataAdded', ...)` để bắn dữ liệu ngay lập tức xuống trình duyệt mà không cần client phải refresh trang.

### 2. WebSocket Server (`services/socketServer.js`)
Quản lý kết nối thời gian thực giữa Server và Trình duyệt (Browser).
*   Khi có dữ liệu mới từ MQTT, module này sẽ đẩy (push) dữ liệu đó xuống tất cả các trình duyệt đang mở Dashboard.

### 3. Dashboard Frontend (`public/js/dashboard.js`)
File này chịu trách nhiệm hiển thị dữ liệu lên màn hình.
*   **Khởi tạo Chart:** Sử dụng thư viện `Chart.js` để vẽ biểu đồ đường (Line chart).
*   **Lắng nghe Socket:**
    ```javascript
    socket.on('dataAdded', (data) => {
        // Khi nhận được data mới từ server
        updateChart(data); // Vẽ thêm điểm mới vào biểu đồ
        updateTable(data); // Cập nhật bảng số liệu
    });
    ```

## ⚙️ Hướng dẫn cài đặt và chạy

### Yêu cầu
*   Máy tính đã cài đặt **Node.js** (Phiên bản 14 trở lên).

### Các bước thực hiện

1.  **Cài đặt thư viện:**
    Mở Terminal tại thư mục `Code Website` và chạy lệnh:
    ```bash
    npm install
    ```

2.  **Khởi chạy Server:**
    ```bash
    npm start
    ```
    *   Server sẽ chạy tại: `http://localhost:3000`
    *   MQTT Broker sẽ lắng nghe tại cổng: `1883`

3.  **Truy cập Website:**
    Mở trình duyệt và vào địa chỉ `http://localhost:3000`.

## 🔄 Luồng hoạt động dữ liệu

1.  **ESP32** đọc cảm biến -> Gửi gói tin JSON qua MQTT đến Server (Port 1883).
2.  **MQTT Service** (`services/mqttServer.js`) nhận gói tin -> Phân tích dữ liệu -> Lưu vào **SQLite**.
3.  **Socket Service** (`services/socketServer.js`) phát hiện dữ liệu mới -> Bắn sự kiện `dataAdded` xuống trình duyệt.
4.  **Frontend** (`public/js/dashboard.js`) nhận sự kiện -> Cập nhật biểu đồ và bảng số liệu ngay lập tức.

## ⚠️ Lưu ý quan trọng
*   Để ESP32 kết nối được, máy tính chạy Website và ESP32 phải cùng kết nối vào một mạng Wi-Fi.
*   Bạn cần cập nhật IP của máy tính vào code ESP32 (file `i2c_simple_main.c`).
