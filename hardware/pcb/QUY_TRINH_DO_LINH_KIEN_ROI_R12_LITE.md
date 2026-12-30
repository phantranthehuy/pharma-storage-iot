# Quy trình kiểm định linh kiện rời R12 Lite

Dùng trước khi có PCB. Đối chiếu [BOM](KiCad/BOM_R12_LITE.csv) và đánh dấu từng túi theo reference. Lưu ảnh nhãn, mã hãng, lô và ảnh màn hình scope. Số đo trên bàn cho biết linh kiện có phù hợp để lắp thử và cung cấp mốc so sánh khi cấp nguồn bo.

| Ưu tiên | Hạng mục | Kết quả cần có |
| --- | --- | --- |
| 1 | Adapter 15 V, jack J101, bơm, carrier LTE | Cực tính, điện áp ngay tải, dòng chạy/đỉnh, thời gian xung, lưu lượng và thử chức năng |
| 2 | Tụ nguồn, tụ C610, cuộn cảm, shunt R610, cầu chì và kẹp | C ở điện áp làm việc, L và DCR, R shunt, sụt áp, đối chiếu thông số hãng |
| 3 | Phao, nút 21 mm, USB-C, đầu JST, diode, MOSFET, còi, SHT30 | Kích thước, sơ đồ chân, trạng thái điện và chức năng có thể kiểm rời |

## 1. Chuẩn bị dụng cụ và nối mass

- Phụ kiện nên có: trở shunt 0,1 Ω 1% công suất 2 W cho tải nhỏ, shunt 0,02–0,05 Ω đủ công suất cho LTE nếu có, R 1 kΩ và 10 kΩ 1%, trở không cảm 4,7 Ω, tải 24 Ω ≥2 W, tải 100 Ω ≥5 W và 30 Ω ≥15 W, dây ngắn đủ tiết diện, đầu cắm đúng loại, cặp kẹp Kelvin hoặc bốn dây, thước cặp và ca đong. Trở công suất phải thoáng và chỉ dùng trong giới hạn nhiệt của nó.
- Các phép dưới đây dùng DC điện áp thấp. Kiểm đầu BNC và kẹp mass của scope/máy phát có chung đất theo tài liệu máy. Chọn **một điểm GND chung tại cực âm nguồn DC**. Mọi kẹp mass scope và vỏ BNC nối điểm này. Đo chênh áp giữa hai nút khác GND bằng hai đầu dò có cùng mass và phép MATH CH1−CH2, hoặc dùng đầu dò vi sai phù hợp. Kiểm offset và bù đầu dò trước. Không tháo tiếp địa máy. Không đo trực tiếp điện lưới hay mạch sơ cấp adapter. [Hướng dẫn đầu dò của Tektronix](https://www.tek.com/en/documents/application-note/probing-techniques-accurate-voltage-measurements-power-converters-oscillos)
- Scope dùng DC coupling để đo min/max, đặt hệ số ×10 đúng trên đầu dò và menu. Đặt đầu vào 1 MΩ. Với máy phát, chọn hiển thị tải High‑Z nếu có và đo mức thực bằng scope trước khi cắm mạch. Nhiều máy hiển thị biên độ theo tải 50 Ω và điện áp thực vào tải trở kháng cao có thể gấp đôi. Rút thiết bị rồi mới đổi dây hoặc đổi thang VOM. Đo dòng VOM bằng cách mắc **nối tiếp**, bắt đầu ở cổng/thang A có cầu chì rồi mới giảm thang. Trả que về ổ V/Ω sau phép đo dòng.
- Đo điện trở hoặc điện dung bằng VOM khi linh kiện đã tách nguồn. Xả tụ qua điện trở và kiểm còn gần 0 V trước khi đo. Dùng nguồn giới hạn dòng và bật/tắt output lúc đã đấu xong. Trên bơm và LTE, ghi cờ **CV/CC** của nguồn, vì số đo khi nguồn vào CC phản ánh giới hạn của bộ thử.

## 2. Adapter 15 V và jack J101

1. Xác nhận nhãn adapter, điện áp, dòng danh định và phích 5,5 × 2,5 mm. Dùng VOM DC, que đỏ ở tâm, đen ở vỏ ngoài. Đọc dấu dương và ghi điện áp không tải. Đối chiếu sai số công bố trên nhãn/tài liệu adapter.
2. Khi tắt adapter, dùng thông mạch xác định chân tâm, chân vỏ và chân công tắc của jack J101. Đo khi cắm và khi rút phích để phân biệt chân chuyển mạch. Lắc nhẹ phích và dây, xem tiếp xúc có chập chờn. Đo bằng thước cặp chân dẹt và so với file PCB vì chân dẹt phải lọt lỗ tròn Ø1,60 mm theo hồ sơ bo.
3. Dùng tải điện tử nếu có. Nếu dùng trở, 100 Ω lấy khoảng 150 mA và tỏa 2,25 W tại 15 V. 30 Ω lấy khoảng 500 mA và tỏa 7,5 W. Chỉ tăng lên gần tải mục tiêu khi có tải đủ công suất và adapter cho phép. Đo điện áp **ngay trên tải**, dòng ổn định và điện áp rơi qua phích/jack. Scope DC chạy single, trigger theo cạnh sụt áp khi đóng tải hoặc cạnh lên khi cấp nguồn. Thử 10–100 ms/div rồi phóng to cạnh. Ghi Vmin, Vmax, ripple và adapter có ngắt/quay vòng hay không.

## 3. Bơm 3–5 V và tải xả

### Mạch đo và cài đặt

```text
Nguồn +4,7 đến 4,8 V ── công tắc DC ── bơm (+)
bơm (−) ── nút S ── Rshunt 0,100 Ω ── GND nguồn
CH1 tip → S                   CH2 tip → bơm (+)
GND CH1 và CH2 → GND nguồn    I(t) = CH1 / 0,100 Ω
MATH CH2 − CH1 = điện áp ngay hai dây bơm
```

- Đặt bơm ngập, đầu hút sạch, ống đã xả khí, đầu xả nằm ở độ cao thực tế. Dùng dây và chiều dài ống dự kiến. Với động cơ DC chổi than hai dây thông thường, nếu đóng cắt bằng transistor hoặc công tắc, có thể dùng diode flyback đúng cực theo mạch bo, cathode về bơm (+). Với bơm hai dây có bộ điều khiển bên trong, xác nhận hãng cho PWM trước khi thử PWM.
- Bắt đầu giới hạn dòng thấp, chẳng hạn khoảng 0,3 A cho lần dò có giám sát nếu phù hợp với bơm ghi 100–200 mA. Nếu nguồn vào CC và bơm chưa quay, ngắt sớm. Tăng giới hạn từng bước chỉ trong khả năng bơm, dây và bộ thử. Ghi các lần bị giới hạn riêng để tránh lấy nhầm làm dòng khởi động thật.
- Scope CH1 bắt đầu 20–50 mV/div, có thể đổi thang theo tín hiệu. 10–100 ms/div, single, trigger cạnh lên ở mức cao hơn nhiễu nền. Sau khi bắt được, giảm timebase để xem phần đỉnh. 10 mV trên shunt 0,1 Ω là 100 mA, 20 mV là 200 mA. Lấy offset CH1 khi chưa chạy rồi trừ trong số đo. CH2 hoặc MATH ghi điện áp thấp nhất tại hai dây.
- Lặp ít nhất 5 lần khởi động ở độ cao xả cần dùng. Ghi dòng đỉnh, thời gian xung, dòng ổn định, Vmin, áp khi chạy, lần nào tự khởi động thất bại và lưu lượng. Đong nước trong 30 giây rồi nhân đôi số lít để ra L/phút. Đo thêm ở điều kiện đầu xả thấp để hiểu tải thực. Giữ dây và thiết bị đo ngoài vùng có thể bị nước bắn.
- Muốn thử mức MID 50%, dùng **MOSFET và mạch đóng cắt riêng**. Máy tạo sóng chỉ điều khiển gate hoặc đầu vào driver, không cấp dòng cho bơm. Dùng điện trở gate khoảng 100 Ω và kéo gate xuống 100 kΩ, diode flyback nếu loại tải phù hợp, nguồn DC riêng. Xác nhận mức 0–3,3 V hoặc mức driver yêu cầu bằng scope. Đặt PWM theo cấu hình firmware khi đã có và so với chạy DC 100%. Nếu dùng shunt ở source MOSFET để bắt dòng bật, kết quả mô tả dòng qua khóa. Dòng tuần hoàn qua diode lúc PWM tắt có thể đi ngoài shunt. Ghi rõ cách mắc và tần số.
- Để có mẫu lỗi thử firmware, rút tải để tạo đứt dây và dùng tải giả có kiểm soát để mô phỏng dòng lớn. Tránh suy ra dòng kẹt cơ khí từ việc bóp ống. Dữ liệu bình thường giúp chốt thời gian bỏ qua xung khởi động và tiêu chí giám sát. Đối chiếu thêm mức điện áp đỉnh 5 V tại J601 khi đã có bo.

## 4. Carrier LTE và anten

1. Chụp mã carrier, nhãn chân và thông số VCC/UART/PEN. Với TDM‑4G‑V2 đã dự kiến, thử nguồn 6 V **sau khi đúng phiên bản xác nhận chấp nhận 6 V**. Dùng nguồn bàn và dây ngắn, gắn anten LTE/SIM theo tài liệu carrier. Kiểm polarity VCC/GND ngay đầu cắm. Giữ ngoại vi UART tách khi thử nguồn lần đầu.
2. Scope đầu dò ở chân VCC của carrier để ghi bật nguồn, lúc đăng ký và lúc truyền. Với shunt thấp 0,02–0,05 Ω đặt trên nhánh âm, thử bản đo dòng khi **chỉ có một đường hồi** và UART chưa nối. Mass scope ở cực âm nguồn. Tip CH1 ở GND carrier, CH2 ở VCC carrier. CH1/R là dòng, CH2−CH1 là VCC thực. Ghi biên độ và thời lượng burst. Nếu gắn UART hoặc USB tạo đường hồi song song, chuyển sang đầu dò dòng hoặc shunt phía dương với đầu dò vi sai. Khi dùng hai kênh MATH để trừ một sụt áp mV trên nền 6 V, kiểm nhiễu và sai số trước khi tin kết quả.
3. Để thử AT cần máy tính kèm USB–UART đúng mức logic, hoặc bộ điều khiển tương thích. Nối TX/RX chéo và GND theo phiên bản thực. Cho modem khởi động theo tài liệu, thử AT, SIM, đăng ký rồi truyền. Lặp khi tín hiệu mạng thay đổi nếu có điều kiện. Ghi VCC min, dòng đỉnh, thời gian bật, phản hồi và số lần reset. Khi so ngưỡng sụt áp, dùng **giới hạn VCC của carrier thực**.
4. Anten và dây coax chỉ kiểm mã, băng tần, loại đầu nối, cong gãy hoặc lắp lỏng bằng mắt. Đặc tính RF cần dụng cụ RF hoặc thử kết nối thật. Trở DC của anten tùy kết cấu, nên ghi theo thông số hãng nếu có.

## 5. Tụ điện

### Danh sách và điểm kiểm

| Vị trí | Linh kiện theo BOM | Điện áp DC để đối chiếu C hiệu dụng |
| --- | --- | --- |
| C115, C604 | 10 µF / 25 V X5R 0805 | Khoảng 4,76 V |
| C202 | 10 µF / 25 V X5R 0805 | Khoảng 3,3 V |
| C402 | 10 µF / 25 V X5R 0805 | Khoảng 6 V |
| C610 | 10 µF / 25 V X5R 0805 | Theo tín hiệu dòng. Thử 0,2–0,4 V tương ứng 100–200 mA danh định |
| C107/C108, C121/C122 | 22 µF / 25 V X5R CCTC 1206 do BOM chỉ định | 5,98 V cho C107/C108 và 4,76 V cho C121/C122 |
| C117 | 22 µF / 25 V X5R CCTC 1206 | Khoảng 3,32 V |
| C103/C119 | Murata 22 µF / 50 V xuyên lỗ, bước 5 mm | Gần 15 V. Đối chiếu dữ liệu hãng nếu máy phát thiếu offset |
| C407 | 2,2 µF / 50 V X7R 0805 | Khoảng 3,3 V ở đầu ra LDO LTE |
| C101/C401/C601 | 100 µF/35 V, 470 µF/16 V, 100 µF/25 V, phân cực | Kiểm nhãn, cực tính, kích thước và điện dung rời trước |

Giữ ảnh nhãn lô. Với tụ IC Đây Rồi 10 µF/50 V 0805, đo ít nhất 3 mẫu và tốt nhất đo từng con sẽ dùng. Điện áp định mức ghi trên bao bì và loại điện môi lấy theo mã hãng. Đo rời giúp sàng lọc trị số và suy giảm theo bias. Ví dụ một mã TDK 10 µF/50 V cụ thể còn khoảng 7 µF điển hình ở 6 V. [Đường cong TDK](https://product.tdk.com/system/files/dam/doc/product/capacitor/ceramic/mlcc/charasheet/c2012x5r1h106k125ac_211020.pdf)

Với C407, TI công bố mức ổn định từ 0,47 µF ở đầu ra TLV704. Đối chiếu C hiệu dụng tại 3,3 V và giữ biên cho dung sai, nhiệt độ và sai số đo. [Thông số TI TLV704](https://www.ti.com/product/TLV704)

### Cách A — VOM có thang điện dung

Xả tụ và đo rời. Kiểm số đọc của đồ gá để hở, dùng REL nếu có. Chờ ổn định và ghi số đọc cùng độ phân giải. Điện dung thấp rõ rệt hoặc sai khác lớn trong cùng túi cần đo lại bằng đồ gá chắc chắn. So dung sai khi điều kiện đo phù hợp với tài liệu linh kiện. Số đọc này làm mốc ở mức kích thích của VOM.

### Cách B — Máy tạo sóng + scope đo theo hằng số RC

```text
Máy phát OUT ── Rtest ── nút C ── tụ ── GND
CH1 tip → trước Rtest    CH2 tip → nút C
Hai kẹp mass và vỏ BNC → GND
```

1. Đo Rtest bằng VOM. Dùng Rtest **1 kΩ** cho MLCC 10/22 µF. Giữ dây ngắn, scope ×10/1 MΩ. Với tụ hóa đấu đúng cực, dùng 1 kΩ và bước dương thấp để tránh điện áp âm.
2. Với MLCC, thử bước thấp, chẳng hạn 0,0→0,2 V để lấy mốc gần zero. Với đo bias dùng bước nhỏ quanh mức cần đo, chẳng hạn **5,9→6,1 V** cho C402, hoặc **4,66→4,86 V** cho C115. Xác nhận mức thật ở CH1 bằng scope. Chỉ dùng offset máy phát nếu thiết bị hỗ trợ. Với tụ hóa, ví dụ bước 0→1 V và giữ đủ thời gian cho tụ ổn định. CH2 cần thấy cả hai mức ổn định.
3. Đặt độ dài mỗi nửa chu kỳ ≥5τ, ưu tiên ≥8τ để lấy hai mức ổn định. Với 1 kΩ, thử **2 Hz cho 10/22 µF**, khoảng **0,5 Hz cho 100 µF** và khoảng **0,1 Hz cho 470 µF**. Sau đó chỉnh theo đường đo thực. Trigger cạnh lên CH1. Chọn timebase để thấy cả cạnh lên và phần ổn định. Đo CH2 từ lúc bước đến ngưỡng Vthấp + 0,632 × (Vcao − Vthấp).
4. C gần bằng τ/Rtổng. Nếu máy phát có trở ra 50 Ω, dùng gần đúng **Rtổng = 1.050 Ω** với trở 1 kΩ khi tính từ thời điểm cạnh lệnh phát. Kiểm hướng dẫn máy phát và mức sóng thực. So kết quả bằng vài lần lặp, thử cạnh xuống đến 36,8% biên độ còn lại. Nếu tín hiệu biên độ nhỏ, dùng average hoặc high-resolution và tránh clipping DC offset. Số đo RC là xấp xỉ tại mức bias, biên độ và nhiệt độ đã ghi.
5. Nếu thiếu offset 6 V hoặc 15 V, ghi chính xác điểm đã đo. Tra đồ thị theo mã hãng hoặc dùng LCR có bias để xác nhận mức còn thiếu. Không đấu thêm nguồn DC trực tiếp vào BNC OUT máy phát.
6. Với C610, lắp rời **R613 10 kΩ + C610**, dùng bước 0,2→0,4 V, khoảng **0,5 Hz**. Ghi thời gian tới **0,326 V** và thời gian gần ổn định. Danh định τ khoảng **100 ms**, tương ứng t10–90% khoảng **220 ms**. Kết quả dùng để so với TP604 khi đã có PCB.
7. Với tụ hóa, kiểm rò sơ bộ bằng nguồn giới hạn dòng qua 1 kΩ tại điện áp làm việc của vị trí. Giữ đúng cực, đọc sụt trên điện trở sau khi ổn định, tính I = V/R và đối chiếu thông số của hãng nếu có. Đo RC chưa xác nhận ESR, khả năng chịu dòng ripple hoặc tuổi thọ. Muốn đo ESR chính xác dùng LCR/ESR meter và tần số do datasheet chỉ định.

## 6. Cuộn cảm L101/L104 10 µH và L103 2,2 µH

1. Đo thân, chiều cao, vị trí chân và thử lên bản in footprint tỉ lệ 1:1. Đối chiếu **L, dung sai, DCR, Isat theo mức suy giảm L và Irms theo giới hạn tăng nhiệt** của đúng mã. Với L101/L104, hồ sơ dùng 8D43-100. L103 cần xác nhận mã cụ thể của cuộn 2,2 µH.
2. Đo DCR kiểu bốn dây. Hai dây cấp dòng và hai que VOM mV riêng chạm trực tiếp vào hai đầu cuộn. Với nguồn ở CC ổn định và đúng phạm vi compliance, thử **0,10 A và 0,30 A** nếu nguồn chỉnh tốt. Ghi điện áp mV tại mỗi dòng thật rồi tính ΔV/ΔI để giảm sai lệch offset. Ví dụ cuộn 36 mΩ cho chênh khoảng 7,2 mV khi tăng từ 0,10 lên 0,30 A. Dùng thời gian đủ đọc và giữ mẫu gần nhiệt độ phòng. So DCR với giới hạn đúng mã.
3. Đo L gần đúng bằng tín hiệu nhỏ. Mắc OUT máy phát → **cuộn L** → **trở 4,7 Ω không cảm** → GND. Tip CH1 ở OUT, tip CH2 ở đầu trên của 4,7 Ω. Cả hai mass về GND. MATH CH1−CH2 là áp trên cuộn. Chạy sin, chỉnh để dòng đỉnh qua trở chỉ vài mA đến vài chục mA và tín hiệu đủ rõ. Bắt đầu khoảng **100 kHz với 10 µH** và **300–500 kHz với 2,2 µH**. Ghi cùng một loại biên độ, chẳng hạn Vpp, trên CH2 và MATH.
4. Tính `|ZL| = 4,7 × Vpp(MATH)/Vpp(CH2)`, rồi `L ≈ sqrt(|ZL|² − DCR²)/(2πf)` trong vùng cuộn còn gần lý tưởng. Kiểm MATH dẫn pha so với dòng và lặp quanh vài tần số lân cận. Giữ dây ngắn, dùng hai đầu dò đồng bộ. Nếu kết quả thay đổi mạnh theo tần số hoặc bị nhiễu trừ kênh, dùng LCR hoặc fixture chuyên dụng trước khi chốt dung sai.
5. Đo DCR và L tín hiệu nhỏ để sàng lọc nhầm trị số. Xác nhận **Isat** cần phép đo L có dòng phân cực hoặc đồ gá xung dòng được thiết kế cho việc đó. Xác nhận **Irms** cần phép đo tăng nhiệt trong điều kiện lắp. Mức dòng in trên gian hàng cần đi kèm cách định nghĩa của hãng.

## 7. Shunt, cầu chì, linh kiện bán dẫn

- **R610 0,100 Ω 1% 2 W.** Dùng cách 4 dây như mục cuộn cảm. Thử 0,10 A và 0,20 A, kỳ vọng khoảng 10 và 20 mV. So chuẩn 99–101 mΩ chỉ khi độ chính xác của nguồn và VOM đủ để phân biệt 1 mΩ. Ghi dòng thực và lấy ΔV/ΔI.
- **F101/F401 T2 A, F601 T500 mA và kẹp 520.** Đối chiếu đúng ống 5×20 mm, định mức cắt DC và đường cong thời gian–dòng của nhà sản xuất. Gắn ống vào kẹp rời chắc chắn, kiểm thông mạch và độ giữ. Nối nguồn giới hạn dòng qua tải, đo mV trên cả cụm hai kẹp + ống khi có dòng làm việc. Bắt đầu với 100–200 mA cho F601. Với F101/F401 tăng theo dòng tải đã đo và khả năng đồ gá. Tính R cụm = ΔV/I và P mất = I × ΔV. Dùng số đo xung khởi động LTE/bơm để đối chiếu đường cong cầu chì, xét nhiệt độ và xung lặp. Kiểm thông mạch hoặc cho chạy ở dòng danh định chỉ xác nhận tình trạng mẫu và tiếp xúc. Khả năng cắt lỗi DC xác nhận theo tài liệu hãng. [Đặc tuyến Eaton S505H tham chiếu](https://www.eaton.com/content/dam/eaton/products/electronic-components/resources/data-sheet/eaton-s505h-vac-time-delay-fuses-data-sheet.pdf)
- **D102 SS54 và diode tải D601/D602.** Dùng chế độ diode, xác nhận chiều theo datasheet và đánh dấu cathode. Đọc một chiều có Vf và chiều ngược OL ở điện áp thử của VOM. Với **D101 SMBJ15CA hai chiều**, ghi kiểm chập cơ bản ở hai chiều và xác minh đúng mã. Điện áp kẹp xung không suy ra được từ VOM. Dùng đúng mã khi lắp.
- **Q601/Q604 AO3400A, Q402 2N7002 và Q401 AO4407A.** So marking/pinout theo datasheet hãng. Tạm nối G–S khi kiểm body diode để gate hết tích điện. Kiểm G–S/G–D không chập. Với N‑MOS, dùng 5 V → tải giả 1 kΩ → drain, source về GND, gate qua 100 Ω với kéo xuống 100 kΩ. Thử gate 0 rồi 3,3 V, đo VDS và dòng. Với P‑MOS dùng source +6 V, drain qua tải 1 kΩ về GND, kéo gate về source để tắt và kéo gate xuống thông qua điện trở để bật sau khi kiểm giới hạn VGS. Giữ mọi kẹp mass ở GND chung. Thử dòng nhỏ để kiểm logic đóng cắt, còn tổn hao và nhiệt ở dòng tải cần xác nhận riêng.
- **U603 INA180A1, nếu có adapter SOT‑23.** Cấp VS 3,3 V giới hạn dòng, đặt 100 nF sát VS–GND. Lấy IN+ phía nguồn và IN− phía tải của shunt 0,1 Ω. Nối chung GND. Ghi OUT ở 0 A, 100 mA và 200 mA. Độ dốc theo thiết kế gần **2 V/A**, tương ứng chênh khoảng 0,20 V và 0,40 V sau trừ offset. Giữ OUT trong dải làm việc và đối chiếu pinout **INA180** trước khi cấp nguồn. [Datasheet TI INA180](https://www.ti.com/lit/ds/symlink/ina180.pdf)
- **IC buck/LDO SMD, USBLC6 và ESP32‑S3 module rời.** Kiểm đúng mã, hình dạng, pin 1 và tình trạng chân. Nếu đã có board breakout/eval đúng sơ đồ thì thử riêng theo tài liệu. Các phép startup, ripple, nhiễu và nhiệt của bo chính cần mạch lắp hoàn chỉnh. [TI TPS54302](https://www.ti.com/lit/ds/symlink/tps54302.pdf) · [TI TLV62569](https://www.ti.com/lit/ds/symlink/tlv62569.pdf)

## 8. Phao, nút, đầu nối và cảm biến

- **Ba phao.** Đo tiếp điểm trần ở trạng thái khô/ướt đúng chiều gá và kiểm lặp. Sau khi lắp mạng cuối dây, nhìn từ đầu dây phải khoảng 2,2 kΩ khi ướt và 12,2 kΩ khi khô. Chập dây ở đầu thử gần controller cho gần 0 Ω, tháo đầu dây cho OL. Lắc dây và lặp ít nhất 10 lần. Có thể mô phỏng ngõ bo bằng **nguồn 3,3 V → trở kéo 10 kΩ → nút đo → phao 2EOL → GND**. Lần lượt ghi khoảng 0 / 0,60 / 1,81 / 3,3 V cho chập / ướt / khô / hở. Dùng scope trigger để quan sát rung tiếp điểm.
- **Nút SW201/SW202 6×6×21 mm.** Đo bằng thước cặp khoảng cách các hàng chân. Footprint dùng hình chữ nhật **6,50 × 4,50 mm**, lỗ Ø1,10 mm. Dùng VOM xác định hai cặp chân nối sẵn và xác nhận hai cặp chỉ nối nhau khi nhấn. Đo từ mặt tựa thân lên đỉnh nút khi thả và khi nhấn. Hộp 3D giả định **21 mm từ mặt PCB đến đỉnh nút sau lắp**. Đo cả phần chân nhô dưới bo. Nếu muốn đo rung, dùng 3,3 V qua 10 kΩ kéo lên và nút kéo xuống. Scope trigger cạnh xuống và bắt single.
- **USB‑C J301.** Chụp mã đầy đủ của đúng lô. So hàng pad, khoảng chốt, chân vỏ với footprint và, nếu có thước cặp/kính, đo kích thước thực tế. Với GCT USB4105 thay thế, chú ý cặp rãnh dài **1,70 mm trên PCB** so với **1,80 mm theo bản vẽ GCT**. Dùng bản in 1:1 để kiểm vị trí tổng thể và dùng bo thật để thử cả bốn chân vỏ lọt trước khi hàn. Nếu có đầu breakout USB‑C cho phép tiếp cận từng chân, dùng VOM truy chân và kiểm chập lân cận với cáp rời. Sau khi lắp cần thử cả hai chiều cắm. [Bản vẽ GCT USB4105](https://gct.co/files/drawings/usb4105.pdf)
- **JST, đầu dây, jumper.** Xác nhận pitch và lẫy giữa cặp đầu đực/cái. J501 XH 2,50 mm, J502–J504 PH 2,00 mm và J401 VH 3,96 mm. Kiểm pin 1, chiều dây và thông mạch từng dây từ đầu này đến đầu kia bằng VOM. Thử kéo nhẹ từng dây sau bấm cos. Kiểm shunt có tiếp xúc và chọn định mức phù hợp cho các jumper nguồn.
- **SHT30.** Module có thể kiểm rời qua MCU/adapter I²C đúng mức 3,3 V. Đo nguồn, quan sát SDA/SCL khi đọc, xác nhận dữ liệu nhiệt độ và độ ẩm hợp lý. Với cảm biến rời cần mạch nối theo hãng. VOM và scope kiểm được nguồn và hoạt động đường bus, còn xác nhận độ chính xác cần tham chiếu nhiệt/ẩm.
- **Còi TMB12A05 nếu mua loại active.** Xem nhãn cực và điện áp. Cấp DC theo định mức của mẫu rồi thử ở khoảng 4,76 V trong phạm vi cho phép. Đo dòng và nghe tín hiệu lúc bật. Nếu mẫu là còi passive, kiểm lại mã vì cách kích khác.

## 9. Mẫu ghi số đo và việc để lại đến lúc có PCB

| Mã linh kiện/lô | Đồ gá và điều kiện thử | Giá trị dự kiến | Số đo và ảnh | Kết luận |
| --- | --- | --- | --- | --- |
| | | | | Đạt để thử / cần đo thêm / sai mã |
| | | | | |

- Với bơm và LTE, ghi riêng điện áp ngay tải, dòng đỉnh, thời lượng xung, dòng ổn định, tình trạng CC và số lần chạy thành công. Với tụ ghi phương pháp, mức DC bias, Rtest, τ, C hiệu dụng và nhiệt độ nếu có. Với cuộn cảm ghi tần số đo tín hiệu nhỏ, hai dòng đo DCR và nguồn thông số Isat/Irms. Gắn ảnh màn hình theo tên reference và số mẫu.
- Khi có bo, kiểm chập và mở jumper tải trước. Đo TP101, TP103, TP107, TP105 lúc bật nguồn, lúc đổi tải và khi LTE hoạt động đồng thời với bơm. Dùng tải giả để xác nhận **đỉnh áp tại J601 cộng sai số đo ≤5,00 V** trước khi gắn bơm. Đo đáp ứng TP603/TP604, mức ADC phao, chức năng USB hai chiều, sụt áp qua cầu chì và nhiệt trên bo. [Checklist đo kiểm PCB](CHECKLIST_DO_KIEM_PCB_R12_LITE.md)
