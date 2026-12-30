# Kế hoạch khi PCB chưa hàn
Khi PCB còn trần, có thể lấy số liệu linh kiện rời ngay tại phòng đo. Ưu tiên phép đo cần nguồn bàn, máy hiện sóng và LCR. Chỉ đánh dấu khi đã thực hiện; lưu số đo, điều kiện và tên ảnh trong ô ghi chú. Các giới hạn trong tài liệu là giá trị tham chiếu, không tự động xác nhận thiết bị đạt.

## 1. Chuẩn bị trước khi vào phòng đo
- [ ] Mang PCB trần, BOM, schematic KiCad, adapter 15 V, jack, bơm, ống, bình nước, phao và dây, carrier LTE, SIM, anten, cầu chì, đầu nối và linh kiện cần thử.
- [ ] Chuẩn bị nguồn bàn giới hạn dòng, máy hiện sóng và đầu dò ×10, VOM số nếu phòng có, thước cặp, ca đong, đồng hồ kim và dây nối. Ưu tiên mượn đầu dò dòng hoặc shunt, LCR/ESR nếu có.
- [ ] Đặt mã mẫu, chụp nhãn, ghi mã hãng, lô, người đo, thời gian, điều kiện thử và tên ảnh. Phân biệt số liệu đo thực với trị số tính toán.
- [ ] Kiểm tra scope và thiết bị theo hướng dẫn. Không tháo tiếp địa; các kẹp mass scope cùng về GND nguồn DC. Đo hiệu điện thế giữa hai điểm không phải GND bằng đầu dò vi sai hoặc hai kênh cùng GND và CH1−CH2.

## 2. Bơm rời: dòng khởi động và lưu lượng · ưu tiên cao
- [ ] Xác nhận đúng bơm, điện áp và chiều cực. Ngâm bơm đúng cách, làm sạch đầu hút, gắn ống, xả khí, đặt đầu xả ở chiều cao sử dụng. Giữ điện và thiết bị đo tránh nước.
- [ ] Dùng nguồn bàn 4,7–4,8 V có giới hạn dòng phù hợp thông số bơm; nối xong mới bật. Nếu nguồn vào CC và bơm không quay, ngắt sớm và ghi điều kiện; không coi số đó là dòng khởi động thật.
- [ ] Đo điện áp ngay tại hai dây bơm và dòng ổn định khi chạy. Ghi nguồn đang CV hay CC, điện áp, dòng, chiều cao xả, chiều dài ống.
- [ ] Dùng đầu dò dòng hoặc shunt và scope để ghi dòng đỉnh, thời gian xung và điện áp thấp nhất ở hai dây bơm. Với shunt 0,100 Ω đặt trên đường hồi duy nhất, I(t) = điện áp trên shunt / 0,100 Ω; trừ offset và dùng hai kênh cùng mass để đo điện áp vi sai của bơm. Xem sơ đồ chi tiết trong quy trình đo chi tiết.
- [ ] Khởi động ít nhất 5 lần cùng điều kiện; ghi từng dòng đỉnh, thời gian, điện áp thấp nhất và số lần không tự khởi động. Lưu ảnh scope.
- [ ] Đong lượng nước trong 30 giây: lưu lượng L/phút = số lít thu được × 2. Ghi chiều cao xả và điều kiện thử; đo thêm đầu xả thấp nếu còn thời gian.
- [ ] Nếu bơm cho phép PWM và có đồ gá phù hợp, nhờ kỹ thuật viên thử 50% bằng MOSFET/driver riêng. Máy phát chỉ điều khiển mạch đóng cắt, không cấp trực tiếp cho bơm. Ghi tần số, duty, lưu lượng và số lần khởi động thành công.

## 3. Carrier LTE rời: sụt áp và xung dòng · ưu tiên cao
- [ ] Chụp mã carrier, xác minh chân VCC/GND/TX/RX/PEN, mức UART và nguồn theo đúng phiên bản. Chỉ dùng 6 V nếu tài liệu carrier thực xác nhận cho phép.
- [ ] Lắp SIM và anten theo hướng dẫn; dùng nguồn bàn giới hạn dòng, dây ngắn và đo VCC ngay tại carrier. Thử nguồn trước khi nối UART.
- [ ] Ghi VCC thấp nhất khi bật, đăng ký mạng và truyền; dùng scope và đầu dò dòng hoặc đồ gá phù hợp để ghi dòng đỉnh, thời lượng burst và trạng thái CV/CC. So với giới hạn của đúng carrier.
- [ ] Nếu có USB–UART đúng mức logic, nối TX/RX chéo và GND theo tài liệu, thử AT/OK, đăng ký mạng và gửi dữ liệu nếu có thể. Ghi thời gian khởi động, kết quả và số lần reset.
- [ ] Khi dùng shunt phía âm, chỉ áp dụng cách đo trong tài liệu khi có một đường hồi duy nhất và UART chưa nối. Nếu USB/UART tạo đường hồi khác, dùng đầu dò dòng hoặc shunt phía dương với đầu dò vi sai phù hợp.

## 4. PCB trần và lắp thử · chưa cấp nguồn
- [ ] Đối chiếu bo 2 lớp 98 × 98 mm, đường bao, bốn lỗ vít, lớp chữ, lỗ khoan và rãnh USB-C J301. Soi vết xước, cầu đồng hoặc dấu hiệu đứt đường mạch.
- [ ] Đặt thử J301 lên PCB thật, kiểm tra cả bốn chân vỏ, lỗ định vị và hàng pad. Đặt thử J101, J501, đầu JST, SW201/SW202, L103, tụ xuyên lỗ và kẹp cầu chì; không dùng lực ép chân khi không khớp.
- [ ] Kiểm tra kẹp cầu chì khớp ống 5 × 20 mm và footprint trong hồ sơ. Ghi lại linh kiện không lọt hoặc vướng; chụp ảnh và đối chiếu trước khi hàn.
- [ ] Khi PCB không gắn nguồn, dùng Ω đo thông mạch một số cặp pad cùng net theo schematic/netlist. Kiểm tra các cặp nguồn–GND và pad lân cận không cùng net để tìm chập; không suy luận hai pad phải thông khi thiếu sơ đồ.
- [ ] Ghi tên hai điểm, kết quả đo và ảnh. PCB trần chưa kiểm được chức năng mạch hay xác nhận chất lượng toàn bộ đường mạch chỉ từ vài phép đo.

## 5. Phao, adapter, cầu chì và dây
- [ ] Đo riêng từng tiếp điểm phao ở hai trạng thái và đúng chiều gá. Lặp ít nhất 10 lần, lắc nhẹ dây; ghi trạng thái đóng/mở và tiếp xúc chập chờn.
- [ ] Nếu đã lắp 2EOL, đo từ đầu cắm: ướt khoảng 2,2 kΩ; khô khoảng 12,2 kΩ; chập hai dây tại đầu thử gần 0 Ω; tháo đầu dây là hở/OL. Nếu chưa lắp 2EOL, ghi chỉ mới kiểm tiếp điểm trần.
- [ ] Đo adapter 15 V tại đầu ra DC: que đỏ ở tâm, que đen ở vỏ, kiểm tâm dương và ghi điện áp không tải. Nếu có tải phù hợp, đo điện áp ngay trên tải và ghi dòng. Không đo phía điện lưới hoặc mạch sơ cấp.
- [ ] Kiểm thông mạch cầu chì F101/F401 T2 A và F601 T500 mA; so đúng loại và kích thước 5 × 20 mm, kiểm độ giữ của kẹp. Thông mạch không chứng minh khả năng cắt lỗi hay đặc tuyến bảo vệ.
- [ ] Kiểm từng dây và đầu nối: pitch, lẫy, số chân, pin 1 và thông mạch đầu–cuối. Xác nhận J501 XH 2,50 mm, J502–J504 PH 2,00 mm và J401 VH 3,96 mm theo hồ sơ.

## 6. Đo tụ, cuộn cảm và linh kiện rời nếu còn thời gian
- [ ] Đo rời các tụ nguồn và C610 bằng LCR/VOM có thang điện dung; xả tụ qua điện trở và xác nhận gần 0 V trước khi đo. Ghi mã, phương pháp và kết quả. Đối chiếu danh sách và mức bias trong quy trình đo chi tiết.
- [ ] Nếu có dụng cụ phù hợp, đo điện dung hiệu dụng dưới DC bias đúng điều kiện. Giá trị ở thang C thông thường không tự xác nhận điện dung ở điện áp làm việc, ESR hoặc tuổi thọ.
- [ ] Đo L101/L104 danh định 10 µH và L103 danh định 2,2 µH bằng LCR; ghi mã thực, tần số và kết quả. Đo DCR cần phương pháp bốn dây đủ độ phân giải; L tín hiệu nhỏ không xác nhận Isat.
- [ ] Với R610 0,100 Ω, không dùng đồng hồ kim để kết luận sai số 1%; cần đo bốn dây với thiết bị đủ phân giải. Đối chiếu diode, MOSFET, IC và module đúng mã, chân và chiều trước khi lắp.

## 7. Hàn xong: đo bằng đồng hồ kim
- [ ] Khi tắt nguồn, chỉnh kim cơ về vạch nghỉ theo hướng dẫn máy. Chọn thang Ω, chập hai que và chỉnh Ω ADJ về 0 Ω; chỉnh lại sau mỗi lần đổi thang. Thang Ω không tuyến tính, đọc đúng hệ số ×1/×10/×1k trên mặt máy.
- [ ] Chỉ đo Ω khi đã tháo mọi nguồn, tụ đã xả và kiểm tra gần 0 V; kiểm cầu hàn, chiều linh kiện và đo từng đường nguồn so với GND. Tụ có thể làm kim dịch chuyển; số đo gần 0 Ω duy trì cần kiểm tra trước cấp nguồn.
- [ ] Khi đo điện áp DC, dùng đúng ổ que và thang DCV; bắt đầu thang cao, giảm dần đến thang phù hợp. Que đen về GND, que đỏ tới điểm đo; không để que chập hai pad. Quan sát kim và đọc theo đúng thang.
- [ ] Trước cấp nguồn: JP101–JP104 ở 1–2; mở JP401–JP403, JP601, JP602; rời LTE, bơm, còi, USB. Cấp 15 V qua J101 bằng nguồn giới hạn dòng thấp. Nếu nguồn vào giới hạn dòng hoặc linh kiện nóng nhanh, ngắt và tìm lỗi.
- [ ] Đo TP101 so với GND: gần điện áp tại J101 trừ sụt bảo vệ. Đo TP103: 5,724–6,240 V; TP107: 4,563–4,970 V; TP105: 3,199–3,440 V. Đây là dải DC tính toán; ghi số đo và độ chia đồng hồ, không khẳng định đạt nếu sai số dụng cụ lớn.
- [ ] Đồng hồ kim có thể làm ảnh hưởng nút trở kháng cao và không bắt được xung nhanh; không dùng để kết luận ripple, đỉnh khởi động, dòng đỉnh hay điện áp cực đại tức thời. Cần mượn scope cho các phép đo còn thiếu.

## 8. Phép đo còn lại sau khi hàn · cần thiết bị phù hợp
- [ ] Gắn tải giả J601 pin 1 (+), pin 2 âm đóng cắt; đóng JP601 và quan sát TP607, TP602, TP601, điện áp vi sai J601. Kiểm tra bật/tắt, PWM và thay đổi tải.
- [ ] Chỉ gắn bơm khi đỉnh điện áp tại J601 và TP607, cộng sai số đo, nằm trong 5,00 V như quy trình. Nếu chưa có scope để xác nhận, giữ tải giả và ghi chưa kiểm.
- [ ] Đo TP603/TP604 và offset với các dòng đã biết. Độ dốc thiết kế danh định 2 V/A sau trừ offset; đo thời gian đáp ứng và đặt ngưỡng lỗi theo số liệu thực.
- [ ] Kiểm J501 pin 1–2 khoảng 3,3 V và SDA/SCL trước khi cắm SHT30; thử ADC từng phao với 0 Ω, 2,2 kΩ, 12,2 kΩ và hở; ghi dữ liệu thật để chọn ngưỡng firmware.
- [ ] Kiểm USB cả hai chiều, RESET/BOOT, còi, LTE và thử tích hợp. Quan sát nguồn, reset, nhiệt và điện áp carrier khi LTE truyền đồng thời bơm khởi động/dừng; ghi mã bo và ảnh/log.
