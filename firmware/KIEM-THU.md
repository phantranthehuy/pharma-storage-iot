# Kiểm tra R12 Lite ngày 17 và 18/12/2026

## Phiên đo qua đêm

- Chạy `python3 tests/summarize.py` từ thư mục gốc. Đầu vào là `evidence/serial.log` và `evidence/minutes.jsonl`. Bảng kết quả là `scorecard.csv`. Bảng từng dự báo đã đến hạn là `validation.csv`.
- Cột `scored` chỉ tính các dự báo sau khi học được 30 cặp cho chân trời tương ứng. Chênh lệch giữa kết quả tính lại và MAE của bo do số in ra USB được làm tròn.
- Các tệp `mqtt.log`, `replay.log` và `keepalive.log` ghi thử nghiệm giao thức trong mạng cục bộ. `uplink_sim.log` và `sms_mock.log` ghi thử nghiệm giả lập. Modem chưa trả lời AT. Gửi thư Gmail thủ công và thử máy nhận SNS giả lập là hai phép thử riêng.

## Phiên đo phao và các đầu ra

- `monitor/build.sh --bench` tạo bản thử. Giao diện web chỉ đọc. Sau khi ngắt và cấp nguồn lại, còi và PWM khởi động ở trạng thái tắt. Phiên này không tự điều khiển bơm. Thêm tùy chọn `--locked` để loại hẳn lệnh thử xung ra khỏi mã biên dịch. Cấu hình mạng riêng không nằm trong gói. Khi tạo lần đầu, đặt R12_SSID, R12_PASS và R12_PHONE trong môi trường, để R12_PHONE trống cho bản thử. Bản giám sát qua đêm không dùng tùy chọn --bench.
- `evidence/bench.log` ghi thời gian máy tính, loại dòng và dữ liệu. Dòng IO gồm mili giây từ lúc khởi động, mV của GPIO 5, 6, 7, 1, 4, mức đã giải mã, lệnh còi, duty mô phỏng, mã khóa mô phỏng và duty của bộ điều khiển chính. Dòng PIN ghi riêng xung thử rời tải. Dòng BEEP ghi trạng thái đọc lại tại chân logic. Không dùng dữ liệu này để suy điện áp tại động cơ hoặc âm lượng.
- Hai phiên CONNECT đầu dùng quy ước cũ. Khi cả ba phao hạ, mã cũ trả 3. Bản sửa dùng LOW ở GPIO7, MID ở GPIO6 và HIGH ở GPIO5. Giữ thứ tự số liệu thô. Chỉ thay cách ánh xạ sang vị trí và chiều nổi. Không dùng bản cũ với bơm thật.
- `python3 tests/bench_trace.py` tách từng đoạn ADC theo tiếp điểm. C biểu thị đóng, O biểu thị mở theo thứ tự GPIO5, GPIO6, GPIO7. Dấu ! chỉ vùng ngoài hai cửa sổ. Các giá trị phân loại không thay thế phép đo điện trở bằng đồng hồ.
- `c++ -std=c++17 tests/core.cpp -o /tmp/r12core && /tmp/r12core` kiểm tra tổ hợp mức, vùng lỗi và điều kiện dừng.
- `c++ -std=c++17 tests/float_replay.cpp -o /tmp/r12replay && /tmp/r12replay < evidence/bench.log` phát lại lần nước dâng đầu tiên với dòng giả lập. Không kết nối bo trong phép phát lại.
- Bản firmware tích hợp biên dịch bằng `bash build.sh`. Cần ESP-IDF 5.5.2. Mọi cấu hình truy cập cá nhân và tệp nhị phân đã cấu hình được loại khỏi gói chia sẻ.

## Bản thử bơm từng lần

Tùy chọn `--bench --shot` tách phần điều khiển GPIO10 khỏi các lệnh thử không tải. Bo khởi động ở mức thấp. Chương trình yêu cầu LOW nổi, ngõ đo dòng ban đầu hợp lệ, SHT30 hợp lệ và nút BOOT không được giữ. Bản này dành cho thử có giám sát sau khi đối chiếu giắc, nguồn và điều kiện ngâm. Thời gian đặt là 500 ms. Chương trình chỉ chấp nhận một lần thử mỗi lần khởi động và không chạy tự động. Tùy chọn `--bench --locked` loại bỏ cả lệnh này.

`tests/shot.cpp` mô phỏng bộ định thời và các đầu vào để kiểm tra các nhánh dừng. Biên dịch C++17 rồi chạy từng trường hợp với đối số từ 0 đến 8. Kết quả ghi ở `evidence/shot_mock.log`. Các giá trị ở đó chỉ dành cho kiểm tra phần mềm. Nhật ký dòng điện thật nếu có nằm ở dòng LOAD của `evidence/bench.log` theo thứ tự ms từ khi bật, mV sau lọc, mức nước và trạng thái đọc lại GPIO10. Không lấy giá trị lớn nhất sau lọc làm dòng khởi động.

## Kết quả khi nối J601

Lệnh lúc 07:06:30 ngày 18/12 dừng sau 201 663 µs với mã low_current. Cả 21 mẫu đều cho mức LOW, GPIO10 = 1 và kênh đo dòng GPIO1 = 0 mV. GPIO10 trở về 0 khi ngắt. Sau đó người lắp xác nhận JP601 còn hở ở lần này. Dù đã gắn J601, nhánh bơm chưa được cấp điện. Dòng đọc trên nguồn 5 V thuộc phép thử riêng. Chưa đo đỉnh TP607 và J601 với tải giả.

Chạy lại `python3 tests/bench_trace.py` để tách `evidence/load.csv`. Thời gian ở cột ms do bo đo, các dòng LOAD được gửi sau khi ngắt. Cột duty trong IO thuộc bộ điều khiển chính, không thể hiện xung riêng. Bản giám sát nạp sau cùng dùng `--bench --locked` và đã kiểm tra lại trên web.

Đường cấp dương đi từ TP107 qua JP601, F601 và R610 tới TP607. Đường hồi từ chân 2 J601 qua Q601. Trước khi thử tải tiếp, đối chiếu đường cấp, điều khiển tại TP602 và mạch đo TP603, TP604. Thực hiện bước kiểm tra đỉnh với tải giả trước khi nối lại bơm.

## Thử lại đường truyền sau khi đóng JP402 và JP403

Nhật ký `evidence/lte-retest.log` gồm các phiên phân cách bằng CONNECT và DISCONNECT. Dòng SAMPLE lần lượt ghi ms, số thứ tự, cờ SHT30 hợp lệ, địa chỉ, nhiệt độ, độ ẩm, số lỗi, Wi-Fi, PPP, trạng thái modem, CSQ, trạng thái gửi và số cặp huấn luyện 5 phút. Trạng thái modem −1 biểu thị chưa nhận được OK cho lệnh AT.

- Phiên 07:21 lặp phép thử ban đầu. Độ dài chuỗi trả về dùng strlen. Wi-Fi truy cập HTTPS thành công, mã 204.
- Phiên 07:23 bổ sung vòng lặp nội bộ trước khi ánh xạ chân UART, kiểm tra mức logic và đếm byte theo giá trị trả về của uart_read_bytes. Lệnh AT kết thúc bằng CR. Không dùng strlen để suy số byte ở phiên này. Vòng lặp nhận đúng 16 byte. Sau khi ánh xạ chân, 100 lần đọc RX đều thấp và 14 lần dò AT đều nhận 0 byte. Tại thời điểm dò lúc 07:23 chưa xác nhận hoạt động bên ngoài ESP32-S3.
- Khi tạo lại mã giám sát bằng monitor/generate.py, bản hiện hành có bước kiểm tra UART này. Bản --bench --locked giữ modem tắt và không có lệnh chạy bơm.


- Đến 07:27:54, trạng thái đăng ký LTE (3) xuất hiện, sau đó bị mất. Lần khởi động 07:30 xác nhận AT tại 115200 bit/s, SIM READY, CEREG=1, CSQ 26–30 trong các lượt ổn định. Trạng thái gửi SMS là −1 sau một lần lệnh S. Không có xác nhận thành công từ modem.
- Khi ngắt Wi-Fi lúc 07:31:28.784, modem chuyển trạng thái 4 (đã nhận CONNECT và bắt đầu PPP), nhưng PPP không có IP. 25 mẫu SHT30 trong thời gian gián đoạn hợp lệ. Phục hồi Wi-Fi theo W lúc 07:32:18.468, nhận IP lúc 07:32:19.580 và HTTPS 204 lúc 07:32:24.052.

## Thử lại bơm sau khi đóng JP601

Lần thứ hai lúc 07:33:03, người thử xác nhận nhìn thấy nước ra đầu ống rồi dừng. 51 mẫu LOAD từ 1 tới 501 ms, GPIO10 = 1 ở 491 ms và 0 ở 501 ms. Hàm trả reason=time, elapsed_us=509917. GPIO1 đạt trung bình 445,3 mV trong 10 mẫu từ 401 tới 491 ms, tức khoảng 223 mA theo độ dốc danh định 2 V/A. Chưa xác định dòng khởi động, đỉnh áp, lưu lượng hoặc độ tin cậy của chế độ tự động. Bản giám sát khóa bơm đã nạp lại, web đọc đúng LOW và duty=0.

### AUTO ngày 18/12
Bản giám sát `--bench --auto` dùng Pump::tick, khóa sau mỗi lượt. Bản đầu bị abort lúc dừng LOW do thao tác LEDC, đã sửa và thử lại từ 07:40. Chạy `python3 tests/auto_trace.py` để trích evidence/auto.csv. LOW đứng yên. MID khởi động 50%, tiếp tục khi MID hạ. HIGH khởi động 100%, giảm 50% sau khi HIGH hạ 500 ms. Giới hạn 12 s và lần lặp MID 30 s đều ngắt đúng thời gian. Có nước ra ở 50%. Chưa thấy LOW hạ trong lúc chạy nên chưa xác nhận tự dừng theo LOW. Chưa đo đỉnh áp J601.

### iTel ngày 18/12
Bản monitor --itel dùng APN m9-itelecom (https://itel.vn/huong-dan-nguoi-dung/huong-dan-cai-dat-apn-iPhone). Ngắt Wi-Fi 07:45:52.370, mẫu PPP có IP 07:45:54.478. HTTPS 204 lúc 07:46:02.431 chỉ qua PPP. Wi-Fi có IP lại 07:46:09.627, HTTPS 204 lúc 07:46:18.550 chỉ qua Wi-Fi. SMS thử một lần dạng +84, bỏ khoảng trắng cuối lệnh CMGS, modem trả +CMGS và OK lúc 07:46:23, người dùng xác nhận nhận tin. Các thay đổi được thử cùng nhau nên chưa tách được nguyên nhân lỗi cũ. Chưa thử truyền bản ghi tới máy chủ ứng dụng qua PPP.

### Xác nhận ngắt theo LOW
Lượt bổ sung 07:47:25.783 giới hạn 60 s. Bơm chạy từ +0,50 s, MID hạ +10,82 s, LOW hạ +40,30 s, duty=0 và lock=0 ngay khi LOW hạ. Bơm chạy 39,8 s, người thử xác nhận nước ngừng. LOW nổi lại sau 4,36 s khi bản thử đã tự tắt AUTO.

### Ngắt điểm phát ngày 18/12
Bản monitor --itel --handover khóa tải và tự kiểm tra HTTPS khi đường mạng thay đổi. Dùng python3 tests/handover.py để trích evidence/handover.log từ phiên gần nhất. Lượt 1 từ WIFI_LOST đến PPP_IP mất 493 ms, đến HTTPS 204 qua PPP mất 2345 ms. Khi Wi-Fi có IP trở lại, HTTPS 204 sau 3218 ms. Ghi 135/135 mẫu hợp lệ trong 269,523 giây Wi-Fi gián đoạn. Không có mốc bấm tắt/bật.

### Kiểm thử cảnh báo và ma trận ngày 18/12
Phân biệt ca trên bo với mô phỏng. Lệnh python3 tests/alerts.py chạy trên máy tính, không liên lạc với modem. Kiểm tra thêm bằng python3 tests/uplink.py, node tests/server.mjs và node tests/duplicates.mjs. Với tests/sms.cpp cần tạo nvs.h rỗng trong thư mục include tạm của máy tính. tests/shot.cpp nhận một số từ 0 đến 8 mỗi lần chạy.
Hai bản monitor --flood và --flood --voice-info dùng phao thực, khóa bơm, tắt SMS và còi. Mỗi lượt chỉ có một lệnh gọi sau khi cho phép. Nhật ký evidence/flood.log xác nhận cờ ngập sau 5000 và 5001 ms. Đầu nhận xác nhận không có cuộc gọi ở cả hai lượt. Cả hai ATD báo lỗi sau 50 ms, lượt +84 trả ERROR không có mã cụ thể. Không quy lỗi cho SIM hoặc phần cứng khi chưa xác nhận biến thể modem. Bản thử có khóa một lần và dò CLCC, không đồng nhất với bản tích hợp. Đã khôi phục bản giám sát khóa bơm.

### Đứt cáp và truyền lên VPS
Chạy c++ -std=c++17 tests/cable.cpp -o /tmp/r12-cable && /tmp/r12-cable. So với evidence/cable.csv. Sáu trường hợp hở dây, ba trường hợp đúng biên, ba chập dây và ba lỗi ADC đều khóa bơm. Đây là mô phỏng. Xem deployment/README.md để thử truyền dữ liệu.

### Bổ sung buổi chiều
Xem deployment/README.md và chạy python3 tests/pcb_audit.py. Bản cuối trên bo là R12_NET_CHECK, ngăn bật cả hai tải, gọi và SMS. Nhật ký net-usb.log có các phiên khác nhau. Nhánh thử SMS khi gọi lỗi chỉ có ở phiên 2762320641. Chưa kết luận về khả năng thoại của tất cả modem cùng họ.
