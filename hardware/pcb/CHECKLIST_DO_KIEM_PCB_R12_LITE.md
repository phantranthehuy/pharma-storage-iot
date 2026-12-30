# Checklist đo kiểm PCB R12 Lite

Áp dụng cho bộ Gerber ngày 26/11/2026 và [dự án KiCad đi kèm](KiCad/pharma-storage-iot-lite.kicad_pro). Schematic và layout đã đồng bộ cho bản mẫu. ERC và DRC đều 0 lỗi, 0 cảnh báo theo cấu hình dự án. Kết quả vận hành cần xác nhận trên bo thật. Xem [báo cáo xuất xưởng](REVIEW.md).

## 1. Trước khi nhận PCB

- [ ] Mở ZIP Gerber trên trình xem của xưởng. Xác nhận bo 2 lớp, 98 × 98 mm, góc R3. Kiểm lỗ bắt vít, mặt chữ, vị trí USB-C và đúng lớp khoan PTH/NPTH. Yêu cầu xưởng giữ bốn rãnh **mạ rộng 0,60 mm** và hai lỗ định vị **không mạ Ø0,60 mm** của J301.
- [ ] In PCB tỉ lệ 1:1, đo lại cạnh 98 mm bằng thước rồi đặt linh kiện thật lên bản in. Ưu tiên J301 TYPE-C-31-M-12, J101, J501, SW201/SW202, L103, tụ xuyên lỗ và các kẹp F101/F401/F601. Kẹp cầu chì phải khớp footprint **520, 20,50 × 5,80 mm, lỗ Ø1,30 mm**, dùng ống 5 × 20 mm. Thử đưa phích USB, jack DC và dây anten vào vị trí dự kiến trong hộp.
- [ ] Đo adapter khi chưa tải, ghi điện áp và cực tính ở phích. Đầu vào J101 dùng adapter 15 V, tâm dương. Nếu có tải điện tử, đo thêm điện áp tại đầu dây khi tăng tải trong định mức adapter.
- [ ] Đo từng phao và dây bằng thang Ω khi tách khỏi mọi nguồn. Mạch cuối dây 2EOL nhìn từ đầu cắm cho khoảng **2,2 kΩ khi ướt**, **12,2 kΩ khi khô**, **0 Ω khi chập hai dây tại đầu thử**, và **OL khi tháo đầu cắm**. Ghi chiều gá và kiểm lại khi lắc nhẹ dây.
- [ ] Nếu đã có bơm, thử riêng bằng nguồn bàn 4,7–4,8 V có giới hạn dòng, ngâm đúng cách và lắp ống xả dự kiến. Đo dòng chạy, điện áp ngay hai dây, chiều cao xả và thể tích nước trong một khoảng thời gian. Ví dụ đo thể tích trong 30 giây rồi nhân đôi để ra L/phút. Đo dòng đỉnh lúc bật bằng oscilloscope và shunt hoặc đầu dò dòng nếu có. Đồng hồ vạn năng cho số đọc ổn định, còn xung khởi động cần phép đo theo thời gian.
- [ ] Thử riêng carrier LTE đúng phiên bản. Xác nhận VCC, GND, TX, RX và chế độ PEN theo nhãn hoặc tài liệu của carrier trước khi cấp nguồn. Với TDM‑4G‑V2 dự kiến, thử nguồn 6 V theo thông số của bo thực, gắn SIM và anten LTE, thử AT và đăng ký mạng. Ghi điện áp VCC tại đầu carrier và dòng khi đăng ký hoặc truyền nếu đo được.
- [ ] Chuẩn bị đồng hồ vạn năng, nguồn bàn giới hạn dòng, oscilloscope đầu dò ×10 có lò xo mass, tải giả hoặc tải điện tử, điện trở giả lập phao và firmware ESP‑IDF thử I/O. Tải giả bơm khoảng **24 Ω, ≥2 W** cho gần 200 mA ở 4,8 V. Thử nghiệm firmware cần in ADC, điều khiển PWM/còi và tách riêng thao tác bật LTE.

## 2. Khi nhận PCB và trước khi cấp nguồn

- [ ] Soi đường bao, rãnh J301, lỗ định vị, lỗ bắt vít và các mối hàn. Lắp khô cổng USB-C, kẹp cầu chì, đầu JST và linh kiện xuyên lỗ. Kiểm đúng chiều diode, tụ phân cực, MOSFET, jumper và pin 1.
- [ ] Khi đã rút mọi nguồn, đo Ω giữa từng nguồn và GND tại TP101, TP103, TP107, TP105. Điện trở có thể tăng dần khi đồng hồ nạp tụ. Nếu số đo vẫn gần 0 Ω, tìm cầu hàn hoặc lắp sai trước khi cấp điện.
- [ ] Đặt JP101–JP104 ở **1–2** để lấy nguồn từ mạch trên bo. Mở **JP401–JP403, JP601, JP602**. Để rời LTE, bơm, còi và USB. Cấp 15 V bằng nguồn bàn qua J101 với giới hạn dòng thấp cho lượt kiểm đầu. Nếu nguồn kẹt ở giới hạn dòng hoặc linh kiện nóng nhanh, ngắt và tìm lỗi trước khi tăng dòng.

## 3. Bật bo lần đầu và đo nguồn

Dùng TP102 hoặc TP608 làm mốc GND. Khi dùng oscilloscope để đo xung, dùng mass ngắn ở GND gần điểm đo. Kẹp mass của đầu dò vào GND của bo. Với điện áp giữa hai đầu tải đóng cắt thấp, dùng đầu dò vi sai hoặc hai kênh cùng tham chiếu GND rồi lấy CH1−CH2.

| Điểm đo | DMM khi đã ổn định | Oscilloscope cần ghi |
| --- | --- | --- |
| TP101 — VIN_PROT | Gần điện áp adapter trừ sụt trên đường bảo vệ. Ghi cả điện áp ngay J101 để đối chiếu. | Điện áp thấp nhất lúc LTE phát và bơm bật. |
| TP103 — +6V | Danh định 5,978 V, dải DC tính toán 5,724–6,240 V. | Đỉnh khi cấp nguồn, điện áp thấp nhất và ripple lúc LTE phát. |
| TP107 — +4V8 | Danh định 4,764 V, dải DC tính toán 4,563–4,970 V. | Đỉnh lúc mở nguồn, đóng hoặc nhả tải, PWM và LTE phát đồng thời. |
| TP105 — +3V3 | Danh định 3,318 V, dải DC tính toán 3,199–3,440 V. D202 sáng. | Khởi động, ripple và sụt áp khi ESP32 phát Wi‑Fi. Kiểm log reset hoặc brownout. |

- [ ] Ghi Vmin, Vmax, ripple đỉnh‑đỉnh, dòng vào và tình trạng reset, trước ở trạng thái tải rời rồi lặp lại khi thêm từng tải. Dải trong bảng là **dải DC tính toán**, cần kiểm thêm điện áp tức thời theo giới hạn của tải.
- [ ] Nạp chương trình khi hệ thống đã có nguồn ổn định. Thử cáp USB dữ liệu ở cả hai chiều cắm, RESET, BOOT và log khởi động. Nếu thử riêng MCU, rút adapter, giữ jumper tải mở, chuyển JP104 sang 2–3 và cấp 3,30 V vào J113 từ nguồn có giới hạn dòng. Xem [hướng dẫn cấp nguồn](KiCad/README.md).

## 4. Thử từng ngoại vi

### Cảm biến và phao

- [ ] Đo J501 pin 1–2 được khoảng 3,3 V. Kiểm pin 3 SDA, pin 4 SCL và chiều dây trước khi cắm SHT30. Xác nhận đọc nhiệt độ/độ ẩm ổn định, xem lỗi I²C khi LTE hoặc bơm hoạt động.
- [ ] Đo điện áp ADC phao tại nút FLOAT_LOW_SENSE, FLOAT_MID_SENSE và FLOAT_HIGH_SENSE trên schematic hoặc tại GPIO tương ứng **5/6/7**, phía sau mạch bảo vệ. Giữ bơm rời. Thử từng J502/J503/J504 với bốn trạng thái.

| Giả lập ở đầu cắm phao | Điện áp ADC danh định |
| --- | ---: |
| Chập hai chân | Gần 0 V |
| Mắc 2,2 kΩ | Khoảng 0,60 V, tương ứng ướt |
| Mắc 12,2 kΩ | Khoảng 1,81 V, tương ứng khô |
| Để hở | Gần 3,3 V, tương ứng đứt dây |

- [ ] Ghi DMM và ADC min/max ở mỗi trạng thái. Chọn ngưỡng firmware từ các cụm số đo thật. Thử thứ tự bất hợp lý như HIGH ướt nhưng MID khô và xác nhận firmware xử lý lỗi, không bật bơm.

### Bơm và còi

- [ ] Với bơm vẫn rời, gắn tải giả vào **J601 pin 1 (+), pin 2 (âm đóng cắt)** rồi đóng JP601. Đo TP607 so với GND, TP602 để xác nhận PWM và TP601 để quan sát cạnh đóng cắt. Đo thêm điện áp vi sai giữa hai chân J601. Thử bật nguồn, 50%, 100%, dừng đột ngột và đổi tải. **Chỉ gắn bơm khi đỉnh J601 và TP607, cộng sai số đo, nằm trong 5,00 V.** Nếu đỉnh vượt giới hạn hoặc chưa đo được, giữ tải giả ở bước này.
- [ ] Khi đã được phép gắn bơm, ngâm bơm, gắn ống và đo điện áp ngay hai dây bơm cùng dòng khởi động/chạy ở 50% và 100%. Khi đo dòng DC bằng DMM, tháo shunt **JP601** và mắc ampe kế **nối tiếp** qua hai chân jumper khi nguồn đã tắt. Đo xung bằng đầu dò dòng hoặc shunt và oscilloscope. Với PWM, ghi tần số, duty, dòng trung bình và dòng đỉnh. Đo lưu lượng ở chiều cao xả thực và kiểm bơm có khởi động được tại MID 50% qua nhiều lần.
- [ ] Đo **TP603** dòng thô và **TP604** dòng đã lọc. Đo offset khi không tải, rồi thử hai mức dòng đã biết. Với shunt 0,100 Ω và INA180A1, độ dốc danh định là **2 V/A**, tương ứng khoảng **0,20 V tại 100 mA** và **0,40 V tại 200 mA** ở trạng thái DC sau khi trừ offset. Với PWM 50%, TP604 là tín hiệu đã lọc theo thời gian. Đo thời gian lên/xuống sau bước tải để chốt ngưỡng và thời gian xác nhận lỗi. R613 10 kΩ và C610 10 µF cho hằng số thời gian danh định 100 ms.
- [ ] Tạo lỗi đứt tải và giả lập dòng cao bằng tải có kiểm soát. Đo thời gian từ lỗi đến PWM dừng. Dùng dòng khởi động, dòng liên tục, sụt áp qua kẹp/cầu chì và đặc tuyến thời gian–dòng để đánh giá F601 T500 mA. Kiểm theo cách tương tự với F101/F401 T2 A bằng số đo tại đầu adapter và nhánh LTE tương ứng.
- [ ] Đóng JP602 để thử còi active. Kiểm **J602 pin 1 dương, pin 3 âm điều khiển, pin 2 bỏ trống**. Còi tắt khi reset và bật theo GPIO11 khi firmware yêu cầu.

### LTE

- [ ] J401 pin 1 VCC, pin 2 GND, pin 3 TX modem, pin 4 RX modem. Đối chiếu mức logic và chiều dây với carrier thật rồi đóng JP401–JP403. Gắn anten và SIM. Kiểm nguồn ở TP401 và ngay trên carrier, GPIO12 kích nguồn, TP403 quan sát TX từ carrier. Nếu cần kiểm đóng cắt Q401, đo TP404 và source cùng mốc GND rồi lấy hiệu để ra VGS.
- [ ] Xác nhận LTE tắt lúc reset và bật khi GPIO12 lên cao. Ghi thời gian đến khi modem trả AT/OK, đăng ký mạng và gửi được dữ liệu thử nếu đã có firmware. Dùng scope ghi VCC nhỏ nhất và dòng đỉnh lúc đăng ký hoặc phát. So với dải VCC của đúng carrier và kiểm modem có tự khởi động lại. ESP32 dùng TX GPIO17 và RX GPIO18.

## 5. Kiểm thử tích hợp và chốt thông số

- [ ] Thử thực tế từ nước thấp lên MID, lên HIGH, rồi hạ tới LOW khô. Xác nhận MID chạy 50% mặc định, HIGH tăng công suất, LOW khô dừng. Ghi duty, thời gian phản ứng, dòng và lưu lượng. Thử lỗi đứt/chập phao trong khi chạy và mất nguồn rồi cấp lại.
- [ ] Cho LTE truyền lúc bơm bắt đầu chạy và lúc bơm dừng. Theo dõi TP101, TP105, TP107 và điện áp ngay tại carrier. Nếu scope ít kênh, lặp lại cùng điều kiện để bắt từng cặp. Ghi nhiệt U101/U103/U104, cuộn cảm, MOSFET và kẹp cầu chì sau khi nhiệt ổn định. Xác nhận không có reset, sụt áp ngoài giới hạn hoặc mất phản hồi LTE.
- [ ] Chốt ngưỡng dòng, thời gian xác nhận lỗi, PWM MID/HIGH, thời gian chạy tối đa, cầu chì và tổ hợp tụ dựa trên số đo đã ghi. Ghi kết quả theo mã bo và lô linh kiện. Với CCTC tại C117 và các tụ buck, dùng đáp ứng tải đo thực tế cùng dữ liệu Ceff nếu có để quyết định có cần thay tụ.

| Mã bo và điều kiện | Điểm đo | Dụng cụ | Min / max / ripple hoặc dòng | Đạt / chưa đạt | File ảnh hoặc log |
| --- | --- | --- | --- | --- | --- |
| | | | | | |
