# KỊCH BẢN THUYẾT TRÌNH BÁO CÁO ĐỒ ÁN MÔN HỌC (EE4011)

**Đề tài:** HỆ THỐNG IOT GIÁM SÁT NHIỆT ĐỘ, ĐỘ ẨM VÀ CẢNH BÁO, CHỐNG NGẬP LỤT TẠM THỜI THỜI GIAN THỰC CHO KHO DƯỢC PHẨM QUY MÔ NHỎ  
**GVHD:** ThS. Nguyễn Xuân Xinh  
**SVTH:** Phan Trần Thế Huy — MSSV: 2211259  
**Bộ môn:** Điện tử - Viễn thông, Khoa Điện - Điện tử, Trường ĐH Bách Khoa - ĐHQG TP.HCM  

---

## PHẦN 1: GIỚI THIỆU
*   **Slide 1: Tổng quan & Tính cấp thiết**
    *   Tiêu chuẩn GSP trong ngành Dược (Thông tư 36/2018/TT-BYT & WHO TRS 908): Yêu cầu bắt buộc kiểm soát nhiệt độ ($15^\circ\text{C} - 25^\circ\text{C}$), độ ẩm ($\le 70\%$) và tài liệu hóa chuỗi thời gian liên tục (Audit Trail).
    *   Thực trạng ngập lụt tại TP.HCM: $41.8\%$ diện tích có cao độ $\le 1\text{m}$, sụt lún $2 - 8\text{ cm/năm}$, dự báo $70\%$ diện tích ngập năm 2050. Kho dược phẩm tầng trệt đối mặt nguy cơ ngập nước, chập cháy điện, mất trắng hàng hóa.
*   **Slide 2: Mục tiêu & Phạm vi nghiên cứu**
    *   Mục tiêu tổng quát: Thiết kế, chế tạo hệ thống nhúng IoT tự động giám sát 24/7 nhiệt độ, độ ẩm và chủ động bơm chống ngập nước tạm thời thời gian thực cho kho dược phẩm quy mô nhỏ.
    *   3 trụ cột kỹ thuật: Phần cứng nhúng (ESP32 lõi kép, SHT30, Phao từ, Mạch PWM MOSFET 2N7000 máy bơm 5V) — Firmware FreeRTOS đa nhiệm \& Mạng IoT (MQTT QoS 1, Auto-failover 4G LTE A7680C) — Đám mây AWS EC2 \& Cảnh báo đa kênh (Web, Email SSL, SMS, Cuộc gọi thoại).
*   **Slide 3: Quy trình thiết lập kho thuốc chuẩn GSP**
    *   Minh họa quy trình lập sơ đồ kho thuốc, khảo sát nhiệt ẩm (Temperature Mapping) theo tiêu chuẩn GSP (Hình GSP).

---

## PHẦN 2: CƠ SỞ LÝ THUYẾT
*   **Slide 4: Tiêu chuẩn GSP & Quản lý rủi ro kho dược phẩm**
    *   Vị trí của GSP trong hệ thống chất lượng GxP (GMP $\rightarrow$ GDP $\rightarrow$ GSP).
    *   3 yêu cầu kỹ thuật: Kiểm soát vi khí hậu, Đánh giá đồng đều không gian, Tài liệu hóa chuỗi thời gian không thể sửa xóa.
    *   Phân loại rủi ro: Rủi ro diễn biến chậm (trôi nhiệt ẩm $\rightarrow$ SHT30) và Rủi ro cấp tính (ngập nước $\rightarrow$ Phao từ).
*   **Slide 5: Kiến trúc hệ thống phân tầng (3-Tier Architecture)**
    *   Lớp 1: Thiết bị (Perception \& Control) — ESP32, SHT30, Phao từ, Mạch công suất bơm, SIM A7680C.
    *   Lớp 2: Mạng (Network \& Transport) — MQTT QoS 1, WebSocket, SMTP SSL, 4G LTE dự phòng.
    *   Lớp 3: Ứng dụng (Application \& Data) — AWS EC2, Backend Node.js/Express, SQLite3 DB, Web Dashboard.
    *   Sơ đồ khối hệ thống (Hình so_do_khoi).
*   **Slide 6: Hệ điều hành FreeRTOS & Các giao thức truyền thông**
    *   FreeRTOS: Lập lịch chiếm quyền ưu tiên, phân chia tác vụ trên ESP32 Dual-Core (Core 0: Mạng, Core 1: Cảm biến & PWM).
    *   Giao thức phần cứng: I2C Fast-mode $400\text{kHz}$ (SHT30), UART $115200\text{bps}$ (SIM A7680C), LEDC PWM $5\text{kHz}$.
    *   Giao thức mạng: MQTT Broker Aedes (QoS 1, LWT) \& SMTP bảo mật TLS/SSL.

---

## PHẦN 3: THIẾT KẾ VÀ THI CÔNG PHẦN CỨNG
*   **Slide 7: Đặc tả yêu cầu & Sơ đồ chức năng tổng thể**
    *   Phân tích luồng đầu vào (SHT30, Phao từ, Lệnh MQTT/SMS) và đầu ra (Bơm PWM, Còi LED, Gói tin JSON AWS, Email, SMS, Call).
    *   Sơ đồ khối chức năng tổng quan hệ thống (Hình Chuc_nang).
*   **Slide 8: Khối xử lý trung tâm và Cảm biến đo lường**
    *   Vi điều khiển ESP32-WROOM-32E: Dual-Core 240MHz, 520KB SRAM, FreeRTOS.
    *   Cảm biến SHT30 Sensirion: Sai số $\pm 0.3^\circ\text{C}, \pm 2\%\text{ RH}$, I2C bus.
    *   Cảm biến phao điện từ mini: Ngắt ngoài GPIO14 phát hiện ngập tức thời $\ge 5\text{mm}$.
*   **Slide 9: Mạch công suất máy bơm PWM & Module SIM 4G**
    *   Mạch động lực máy bơm 5V DC: N-MOSFET 2N7000 kích trực tiếp từ GPIO 3.3V với xung PWM $5\text{kHz}$ + Diode Schottky 1N5822 dập xung ngược cảm ứng.
    *   Module SIM A7680C 4G LTE: Giao tiếp UART AT Command gửi SMS, gọi thoại khẩn cấp và truyền dữ liệu 4G LTE dự phòng.
    *   Sơ đồ nguyên lý mạch công suất (Hình Schematic_pwm).
*   **Slide 10: Sơ đồ kết nối linh kiện**
    *   Sơ đồ ánh xạ chân nối (Pin-out) chi tiết giữa ESP32 với cảm biến SHT30, cảm biến phao từ, module SIM A7680C và mạch điều khiển bơm PWM (Hình pin_out).

---

## PHẦN 4: THIẾT KẾ VÀ THI CÔNG PHẦN MỀM
*   **Slide 10: Kiến trúc phần mềm nhúng FreeRTOS đa nhiệm**
    *   Phân chia 4 tác vụ: `sensor` (Priority 2, quét 1s), `send_mqtt` (Priority 1, gửi 10s), `email_task` (Priority 1, gửi SMTP SSL nền qua `emailQueue`), `rx_task` (Priority 1, nhận SMS `"check"`).
    *   Khóa `i2c_mutex` bảo vệ an toàn luồng tránh xung đột bus I2C giữa các task.
*   **Slide 11: Thuật toán điều khiển chống ngập & Cooldown 5 phút**
    *   Kích hoạt tức thời ($< 0.5\text{s}$): Bật $100\%$ PWM (`duty = 255`), phát MQTT `WATER_BREACH`, gửi SMS + gọi điện $15\text{s}$ + Email.
    *   Duy trì xả cạn Cooldown 5 phút ($300\text{s}$): Khi nước rút về 0, không tắt bơm ngay mà chạy tiếp 5 phút hút cạn đáy sàn và chống chattering.
    *   Tự động ngắt an toàn \& gửi thông báo `WATER_RESTORED` lên Web Dashboard (Hình chong_ngap).
*   **Slide 12: Truyền thông MQTT & Tự động chuyển mạng 4G (Failover)**
    *   Gói tin JSON Telemetry tối ưu gửi qua MQTT QoS 1.
    *   Cơ chế Auto-Failover: Wi-Fi lỗi 3 lần $\rightarrow$ tự chuyển sang `4G-SIM Fallback Mode`, thử kết nối lại Wi-Fi nền mỗi $30\text{s}$.
    *   Tra cứu ngoại tuyến: Nhắn tin SMS cú pháp `"check"` nhận thông số kho thuốc ngay cả khi mất Internet.

---

## PHẦN 5: KẾT QUẢ THỰC HIỆN
*   **Slide 13: Mô hình phần cứng thực tế & Web Dashboard**
    *   Mô hình thực nghiệm hoàn chỉnh: Kit ESP32 4G LTE SIM A7680C, cảm biến SHT30 trong buồng thử nghiệm, phao từ trong bình chứa, mạch MOSFET máy bơm 5V DC (Hình mo_hinh).
    *   Giao diện Web Dashboard trên AWS EC2: Biểu đồ động Chart.js cập nhật qua WebSocket $< 50\text{ms}$ (Hình Giam_sat_truyen_10s).
*   **Slide 14: Kết quả thử nghiệm Cảnh báo đa kênh & Điều khiển từ xa**
    *   Cảnh báo phân cấp màu sắc GSP: Đỏ (Ngập nước), Vàng (Quá nhiệt/ẩm), Xanh (An toàn) kèm chuông Web Audio (Hình Canh_bao_t_do_am).
    *   Điều khiển máy bơm từ xa qua Web: Thanh trượt PWM $0-100\%$, xác nhận lệnh và xuất file CSV/Excel thẩm định GSP (Hình Dieu_chinh_bom).
*   **Slide 15: Đánh giá định lượng hiệu năng hệ thống**
    *   Bảng số liệu thực nghiệm: Phản hồi phao $< 0.5\text{s}$, Email SSL $2.8\text{s}$, SMS $3.5\text{s}$, Cuộc gọi thoại $4.2\text{s}$, Auto-failover $5.2\text{s}$, Web trễ $< 50\text{ms}$, Tỷ lệ truyền thành công $100\%$ QoS 1.
    *   Ưu thế của điều khiển PWM: Triệt tiêu dòng xung kích khởi động, bảo vệ nguồn MCU và tăng độ bền động cơ máy bơm.

---

## PHẦN 6: KẾT LUẬN VÀ HƯỚNG PHÁT TRIỂN
*   **Slide 16: Kết luận và Các kết quả đạt được**
    *   Hoàn thành trọn vẹn hệ thống nhúng IoT 3 lớp đáp ứng tiêu chuẩn GSP (Thông tư 36/2018/TT-BYT).
    *   Tự động hóa xử lý chống ngập thời gian thực và vận hành hệ thống cảnh báo đa kênh 24/7.
*   **Slide 17: Hạn chế và Hướng phát triển lên Đồ án tốt nghiệp**
    *   Hạn chế: Bo mạch prototype rời rạc, chưa tích hợp ngắt nguồn điện lưới tự động.
    *   4 hướng phát triển Đồ án tốt nghiệp:
        1. Bo mạch PCB All-in-one công nghiệp + Nguồn AC-DC hạ áp cách ly + Vỏ chuẩn IP65.
        2. Rơ-le ATS tự động ngắt điện lưới $220\text{V}$ khi ngập nước để loại trừ nguy cơ giật điện, chập cháy.
        3. Cấu hình động ngưỡng GSP qua Web và cập nhật phần mềm từ xa (FOTA).
        4. Ứng dụng AI/Machine Learning (LSTM, Random Forest) dự báo nhiệt ẩm và cảnh báo sớm sự cố điều hòa.
