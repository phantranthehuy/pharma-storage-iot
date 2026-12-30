# Trình tự hàn và đo R12 Lite
Bắt đầu từ PCB trần. Mỗi chặng cho biết linh kiện cần hàn, vị trí trên sơ đồ KiCad, điểm đo và điều kiện để chuyển bước. Bấm mã linh kiện để xem vị trí và tên mạng của từng chân. Bấm In / lưu PDF để mang quy trình đang mở đến phòng đo.
**Quy tắc cấp nguồn:** Tắt nguồn, rút USB và kiểm điện áp đã về gần 0 V trước khi hàn, đổi jumper hoặc đo Ω. Lắp đủ linh kiện phụ của từng cụm nguồn trước khi bật cụm đó. Dùng nguồn bàn 15 V có giới hạn dòng. Nếu nguồn kẹt ở CC, linh kiện nóng nhanh hoặc rail bất thường, ngắt nguồn và xử lý trước khi tiếp tục. TP102 là GND chung, TP608 là GND gần bơm.

### Điện trở để ở đâu khi đo
| Dùng cho | Vị trí nối | Điều kiện |
| --- | --- | --- |
| Bơm rời, đo xung dòng | Shunt rời 0,100 Ω nối tiếp giữa dây âm bơm và GND nguồn. CH1 đo đầu phía bơm của shunt, mass CH1 về GND nguồn. | Nguồn bàn 4,7–4,8 V phù hợp bơm. Xem hình trong phần đo bơm rời ở chặng PCB trần. |
| LTE rời, đo xung dòng | Shunt rời 0,02–0,05 Ω đủ công suất nối tiếp đường âm duy nhất, giữa GND carrier và GND nguồn. | Khi UART/USB đã tạo thêm đường hồi, dùng đầu dò dòng hoặc đồ gá vi sai phù hợp. |
| Đo tụ rời bằng RC | Ngõ ra máy phát → Rtest 1 kΩ → nút đo → tụ → GND. | Chỉ cần Rtest khi dùng cách RC. Máy LCR đo trực tiếp hai chân tụ đã xả. |
| Đo cuộn cảm rời bằng máy phát | Ngõ ra máy phát → cuộn cảm → trở 4,7 Ω không cảm → GND. | Máy LCR đo trực tiếp hai đầu cuộn. Thông số tín hiệu và cách tính ở quy trình đo chi tiết. |
| Đo adapter có tải | Điện trở công suất mắc qua tâm dương và vỏ âm ở đầu ra DC. | Thử 100 Ω ≥5 W hoặc 30 Ω ≥15 W khi adapter và đồ gá cho phép. Tải nóng khi đo. |
| Phao 2EOL | R509 2,2 kΩ nối tiếp, R510 10 kΩ song song tiếp điểm, ở đầu phao ngoài PCB. | Chọn R509/R510 ở chặng cảm biến để mở hình nối dây. |
| Giả lập phao trên bo | Nối 2,2 kΩ hoặc 12,2 kΩ trực tiếp qua chân 1–2 của từng J502/J503/J504. | Thử từng giá trị, rồi thử chập và hở. Bơm để rời. |
| Giả tải bơm trên bo | Trở 24 Ω ≥2 W cắm vào J601 pin 1–2. | R610 là shunt hàn trên bo. Trở 24 Ω là tải giả, tháo trước khi gắn bơm. |

## 0. PCB trần và phép đo ưu tiên tại phòng
- [ ] Soi cả hai mặt. Đặt thử J101, J301, J401, J501–J504, J601/J602, nút nhấn và kẹp ống 5 × 20 mm. Kiểm lỗ vít, rãnh và chốt USB-C. Chụp lại các vị trí không khớp.
- [ ] Dùng Ω kiểm một số cặp pad cùng net và tìm chập giữa VIN_PROT, +6V, +4V8, +3V3 với GND. Trước khi đọc đồng hồ kim, chập que và chỉnh Ω ADJ về 0 Ω. Ghi cặp điểm và giá trị thực.
- [ ] Nếu phòng đo sắp hết giờ, lấy số liệu **bơm rời và LTE rời trước** theo quy trình chi tiết ở chặng PCB trần. Ưu tiên dùng scope cho xung khởi động/burst, LCR cho tụ/cuộn cảm và đo bốn dây cho shunt R610. Các phép này làm được khi PCB chưa hàn.
- [ ] Phân loại điện trở trước khi hàn, nhất là R103 49,9 Ω, R105 11,3 kΩ, R106 45,3 kΩ, R109 14,3 kΩ và R610 0,100 Ω. Dùng nhíp đo SMD nếu có. Đánh dấu túi theo mã vị trí.
- [ ] Chừa trống R204, C603 và các đầu nguồn ngoài J110–J113 theo BOM mặc định. Chỉ lắp J110–J113 nếu cần cấp nguồn ngoài; mỗi cổng chân 1 dương, chân 2 GND. Lỗ H101–H104 và các pad TP không cần linh kiện.

## 1. Đầu vào 15 V và bảo vệ
- [ ] Hàn D101 SMBJ15CA (TVS hai chiều), D102 SS54 đúng chiều, C101 100 µF / 35 V đúng cực, rồi J101, kẹp F101 và header JP101. Lắp cầu chì F101 theo BOM và để JP101 ở 1–2 khi dùng J101.
- [ ] Đo adapter ở đầu DC: tâm dương, khoảng 15 V theo thông số adapter. Đo Ω TP101–TP102 khi chưa cấp nguồn để loại trừ chập.
- [ ] Giữ các cụm buck chưa lắp IC hoặc đã lắp hoàn chỉnh. Thử riêng đầu vào bằng nguồn bàn qua J101. Que đen TP102, que đỏ lần lượt tại J101 chân 1 và TP101. TP101 là VIN_PROT, gần điện áp J101 trừ sụt qua đường bảo vệ. Ghi dòng vào và điện áp; ngắt nguồn trước chặng tiếp theo.

## 2. Hàn và đo nguồn 4,8 V
- [ ] Hàn **R110 511 kΩ và R111 105 kΩ** cho EN, **R108 100 kΩ và R109 14,3 kΩ** cho hồi tiếp, C102, C119, C120, C121, C122, C123, L104, U104 và JP103. Đối chiếu chân 1 U104 và đủ tụ bootstrap/hồi tiếp trước cấp điện.
- [ ] Đóng JP103 ở 1–2. Giữ JP601/JP602 mở và tải rời. Đo Ω TP107–TP102 khi tắt nguồn. Sau đó cấp 15 V qua J101 và đo **TP107 so với TP102**. Danh định 4,764 V, dải DC tính toán 4,563–4,970 V. Dùng VOM số ở phòng nếu đồng hồ kim không đủ độ chia.
- [ ] Nếu có scope, đo Vmin/Vmax và ripple tại TP107 khi bật nguồn. Ghi kết quả và ngắt nguồn. Mức DC đạt chưa xác nhận đỉnh xung an toàn cho bơm.

## 3. Hàn và đo nguồn 3,3 V
- [ ] Sau khi 4,8 V ổn định, hàn **R106 45,3 kΩ, R107 10 kΩ**, C115, C117, C118, L103, U103 và JP104. Giữ JP103/JP104 ở 1–2, MCU và SHT30 rời.
- [ ] Đo Ω TP105–TP102 khi tắt nguồn. Cấp lại và đo **TP105 so với TP102**: danh định 3,318 V, dải DC tính toán 3,199–3,440 V. Đo lại TP107 để xác nhận đầu vào 4,8 V duy trì. Lưu ảnh scope nếu có.

## 4. Hàn và đo nguồn 6 V cho LTE
- [ ] Hàn **R101 511 kΩ, R102 105 kΩ** cho EN, **R103 49,9 Ω, R104 102 kΩ và R105 11,3 kΩ** cho hồi tiếp, C103–C108, L101, U101 và JP102. Kiểm đủ linh kiện phụ, đúng chân 1 và không cầu hàn.
- [ ] Đặt JP102 ở 1–2 và giữ JP401–JP403 mở. Đo Ω TP103–TP102 trước khi cấp nguồn. Đo **TP103 so với TP102**: danh định 5,978 V, dải DC tính toán 5,724–6,240 V. Đo lại TP101/TP107/TP105. Dùng scope ghi đỉnh khởi động và ripple; xác nhận lại khi carrier có tải.
- [ ] Tắt nguồn rồi rà lại cấu hình mặc định JP101–JP104 đều ở 1–2. JP102/JP103/JP104 chỉ cô lập đường đi tới tải ở phía selector; buck đã hàn vẫn có thể hoạt động khi được cấp đầu vào.

## 5. Hàn ESP32 và USB-C
- [ ] Hàn cụm MCU gồm R201–R203, R205, R211/R212, C201–C203, D201/D202 và U201. Hàn mạng USB gồm R301–R307, C301/C302, U301, Q301/Q302. Sau đó lắp SW201/SW202, J301, J801 và J802. Kiểm pin 1, chiều LED, chân module và cầu hàn ở hàng USB-C.
- [ ] Trước khi cắm USB, xác nhận TP105 khoảng 3,3 V, D202 sáng và MCU khởi động bằng nguồn bo. Cắm anten ESP32 phù hợp trước khi thử Wi‑Fi. Thử cáp USB dữ liệu ở hai chiều, RESET, BOOT, nạp firmware thử và đọc log.
- [ ] Nếu chỉ thử MCU bằng nguồn ngoài, rút adapter, mở tất cả jumper tải, lắp J113 hoặc dây vào pad, đặt JP104 2–3 và cấp **3,30 V giới hạn dòng** vào J113 chân 1 (+) và 2 (GND). Tắt nguồn trước khi đưa JP104 về 1–2.

## 6. Hàn ngõ cảm biến, làm dây phao 2EOL
- [ ] Hàn R501/R502 4,7 kΩ kéo lên I²C. Với LOW hàn R503 10 kΩ và R504 1 kΩ; MID dùng R505/R506; HIGH dùng R507/R508 cùng trị số tương ứng. Hàn C501–C505, D501–D503 và J501–J504.
- [ ] Làm mạng cuối dây cho **mỗi phao** theo sơ đồ dưới. R509 2,2 kΩ nối tiếp, R510 10 kΩ song song tiếp điểm phao. Đặt hai trở ở đầu phao và cách điện mối nối. Đo tại đầu cắm khi đã tách khỏi bo: ướt ≈2,2 kΩ, khô ≈12,2 kΩ.
- [ ] Khi thử đầu vào PCB, tháo phao, đặt tải giả **qua chân 1 và 2 của từng J502/J503/J504**, mỗi lần một trạng thái: chập, 2,2 kΩ, 12,2 kΩ, để hở. Giữ bơm rời. Đo ADC qua J801 chân 3/4/5 (GPIO5/6/7) so với TP102 và đọc log. Mức danh định theo thứ tự ≈0 V / 0,60 V / 1,81 V / gần 3,3 V. Ghi min/max để chọn ngưỡng.
- [ ] Xác nhận thứ tự dây J501: 1 = 3,3 V, 2 = GND, 3 = SDA, 4 = SCL. Gắn SHT30 khi nguồn đã tắt. Đọc nhiệt độ/độ ẩm và thử thứ tự mức phao bất hợp lý, yêu cầu firmware không bật bơm.

## 7. Hàn bơm, đo tải giả và còi
- [ ] Hàn **R601/R605 100 Ω** nối tiếp gate, **R602/R606 100 kΩ** kéo gate về GND, **R610 0,100 Ω / 1% / 2 W** vào hai pad shunt và **R613 10 kΩ** vào mạch lọc. Hàn U603, C601/C602/C604/C605/C608/C610, D601/D602, Q601/Q604, kẹp F601, J601/J602 và JP601/JP602. Kiểm chiều diode, tụ hóa và MOSFET.
- [ ] Để bơm rời. Khi nguồn tắt, kẹp **24 Ω ≥2 W qua J601 chân 1 (+) và chân 2 (âm đóng cắt)**, lắp F601 và đóng JP601. Giữ JP602 mở. Chạy thử bật/tắt, 50%, 100%, nhả tải; ở DC 100% kỳ vọng gần 200 mA với tải 24 Ω và 4,8 V.
- [ ] Đo TP602 để xem PWM, TP601 để xem cạnh đóng cắt, TP607 so với TP608 và điện áp vi sai trực tiếp J601 pin 1–2. Hai kẹp mass cùng về TP608 nếu dùng hai kênh; lấy CH1−CH2. Dùng scope kiểm đỉnh trong các tình trạng chuyển mạch. **Chỉ gắn bơm khi đỉnh ở J601 và TP607, cộng sai số đo, ≤5,00 V.**
- [ ] Đo TP603 và TP604 so với TP608. Ghi offset lúc không tải; thử hai mức dòng DC đã biết. Sau trừ offset, danh định gần 0,20 V tại 100 mA và 0,40 V tại 200 mA. R613/C610 cho hằng số thời gian khoảng 100 ms. Thử lỗi đứt tải và tải dòng cao có kiểm soát, đo thời gian ngừng PWM.
- [ ] Khi đã đạt kiểm đỉnh, gắn bơm, ngâm đúng cách, đo điện áp hai dây, dòng, lưu lượng ở 50% và 100%. Nếu cần đo dòng DC bằng ampe kế, tắt nguồn, bỏ shunt JP601 và mắc ampe kế **nối tiếp** qua hai chân jumper. Dùng scope/đầu dò dòng để ghi xung.
- [ ] Thử còi riêng qua JP602 sau khi xác nhận đúng điện áp loại còi. J602 pin 1 dương, pin 3 âm đóng cắt, pin 2 bỏ trống. GPIO11 bật theo firmware và còi tắt khi reset.

## 8. Hàn nhánh LTE và thử carrier
- [ ] Hàn R401, R404–R409, C401–C409, Q401/Q402, U401/U403/U404, kẹp F401, J401 và JP401–JP403. R405 4,7 kΩ nối giữa nút LTE_GATE và nhánh kéo gate; R406 100 kΩ kéo gate Q401 về source. Kiểm chiều C401, pin 1 IC và vị trí F401 theo BOM.
- [ ] Ban đầu để carrier rời và JP401–JP403 mở. Kiểm TP103, trạng thái GPIO12 khi reset và điều khiển Q401 qua TP404. Đo gate và source cùng mốc GND để tính VGS. Thử nguồn ra khi chưa cắm carrier, xác nhận cực tại J401 và ghim shunt khi nguồn đã tắt.
- [ ] J401 chân 1 VCC, 2 GND, 3 TX carrier, 4 RX carrier. Xác nhận carrier thật chấp nhận điện áp và mức UART, gắn SIM/anten rồi đóng JP401–JP403. Đo TP401 và ngay tại carrier lúc bật, đăng ký và truyền; đo TP403 để xem TX carrier. Ghi AT/OK, VCC min, dòng đỉnh và reset.
- [ ] Ưu tiên đầu dò dòng hoặc shunt đo phù hợp. Nếu thử carrier rời và dùng shunt phía âm, shunt nằm nối tiếp dây hồi duy nhất. Khi USB/UART tạo thêm đường mass, dùng đầu dò dòng hoặc đồ gá vi sai phù hợp.

## 9. Rà soát bo hoàn chỉnh và bàn giao số đo
- [ ] So hàng lắp theo BOM và sơ đồ. Kiểm cả bo: đầu nối, tụ phân cực, diode, mối hàn, chiều module, jumper và những vị trí DNP. Dọn dây thử và tải giả trước khi chuyển cấu hình dùng thực.
- [ ] Thử mực nước LOW/MID/HIGH, bơm 50% ở MID, tăng công suất ở HIGH, dừng khi LOW khô. Kiểm đứt/chập phao, mất nguồn và cấp lại; ghi thời gian đáp ứng, duty, dòng và lưu lượng.
- [ ] Cho LTE truyền khi bơm khởi động/dừng. Theo dõi TP101, TP105, TP107 và VCC carrier; ghi ripple, đỉnh, nhiệt các linh kiện nguồn, sự kiện reset và mất kết nối. Kiểm lại cầu chì, lọc dòng và ngưỡng firmware dựa trên số đo.
- [ ] Xuất CSV hoặc in bản checklist. Ghi mã bo, dụng cụ, dữ liệu và ảnh/log. Với phần còn thiếu scope, ghi **chưa đo** và để trống dấu tích tương ứng.
