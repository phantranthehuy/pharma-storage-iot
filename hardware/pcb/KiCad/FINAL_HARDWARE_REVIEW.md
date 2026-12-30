# Kiểm tra trước gia công ngày 26/11/2026

**FAB_READY_WITH_CONDITIONS** cho PCB thử nghiệm 2 lớp, 98 × 98 mm, góc R3.

Bản nguồn là Pharma_Storage_IoT_R12_LITE_J301_C117_1206, PCB lưu lúc 23:39 ngày 26/11/2026. Đã đổ lại vùng đồng và kiểm tra trên bản sao xuất xưởng.

ERC 0 lỗi, 0 cảnh báo. DRC 0 lỗi, 0 cảnh báo, 0 kết nối hở, 0 sai khác schematic–PCB. Giữ 7 nhóm kiểm tra Ignore đã có trong cấu hình, danh sách nằm trong DRC.json. Không có DRC exclusion. Kết nối ref–pad–net của 163 footprint giống bản đã rà soát trước đó. R109 14k3 1% 0402, C117 22 µF/25 V X5R 1206, USB-C Hroparts và rail +4V8 đúng cấu hình đã chốt.

Người dùng đổi kẹp F101/F401/F601 trên PCB sang footprint Littelfuse 520 với pitch 20,50 × 5,80 mm, lỗ Ø1,30 mm. Đã đồng bộ ba schematic và hai BOM theo PCB trong bản KiCad kèm theo. Phải mua kẹp khớp footprint 520 này, xác nhận kích thước lô mua trước lắp ráp. Thông tin kẹp 111 trong hồ sơ cũ đã được thay thế bởi bản rà soát này.

ZIP Gerber chứa 2 lớp đồng, 2 lớp mask, 2 lớp silk, đường bao, job file, khoan PTH và NPTH. Gerber và drill dùng chung gốc tọa độ tuyệt đối, đơn vị mm. File PTH có 327 lỗ gồm 4 rãnh vỏ USB rộng 0,60 mm. File NPTH có 6 lỗ gồm 2 lỗ định vị 0,60 mm và 4 lỗ bắt vít 3,20 mm. Xưởng phải hỗ trợ rãnh mạ 0,60 mm.

Trạng thái này cho phép đặt PCB prototype. Chưa có phép đo thực tế xác nhận nguồn và vận hành toàn hệ thống. Trước kết nối bơm, đo đỉnh +4V8 ở J601 khi khởi động và đổi tải để bảo đảm trong giới hạn 5 V. Đo startup, ripple và bước tải các nguồn +3V3/+6V/+4V8, kiểm điện dung hiệu dụng CCTC, nhiệt và LTE phát đồng thời. Cầu chì vẫn cần xác nhận đặc tuyến, định mức cắt DC và dòng khởi động. Xác nhận đúng carrier LTE, chân nguồn/UART và nguồn anten. Các điều kiện thử nghiệm chi tiết nằm trong hồ sơ phần cứng kèm theo.

Bản kiểm tra dữ liệu CAD và dữ liệu xuất không thay thế thử nghiệm trên bo thật.


# Hồ sơ tham chiếu trước lần sửa PCB cuối

Các số đếm và cấu hình kẹp cầu chì của hồ sơ dưới đây được thay thế bởi kết quả ở trên.

# Rà soát phần cứng cuối R12 Lite

**FAB_READY_WITH_CONDITIONS.** PCB đã gỡ điểm chặn J301 bằng bản vẽ Hroparts TYPE-C-31-M-12 ngày 08/12/2020. Điều kiện gia công prototype là dùng đúng biến thể Hroparts này và quy trình hỗ trợ rãnh mạ rộng 0,60 mm. Xác nhận khoảng hở đầu cáp với hộp và khả năng hàn theo lô trước khi lắp ráp.

## 1. Kết quả kiểm tra trên hồ sơ

| Kiểm tra với KiCad 10.0.5 | Kết quả |
| --- | --- |
| ERC | 0 lỗi, 0 cảnh báo, 0 exclusion. Quy tắc SPICE model issue đã tắt trong dự án trước vòng kiểm tra. |
| DRC | 0 lỗi, 32 cảnh báo, 0 kết nối hở, 0 sai khác với schematic, 0 exclusion. |
| BOM và pinout | 162 reference duy nhất. 147 FIT, 6 DNP, 5 OPEN, 4 MECH. So khớp 444 cặp ref–pad trên PCB và đọc 451 nút schematic gồm cả mạch ngoài bo. Các pin NC giữ pad cách ly. |
| Hình học PCB | Hai lớp, 98 × 98 mm, góc R3, 4 lỗ cơ khí Ø3,20 mm. Hai mặt có vùng GND đã đổ. Đường đồng, vị trí linh kiện và quy tắc DRC được đối chiếu với bản vào đợt kiểm tra. |

32 cảnh báo DRC giữ đúng các mục của bản trước. **27 mục ảnh hưởng đọc nhãn** gồm 24 cảnh báo kích thước/nét chữ của mã linh kiện hoặc điểm đo, cùng 3 vị trí chồng silk C119/C120, R306/R307 và TP604/C610. Dùng sơ đồ lắp và vị trí KiCad để định danh khi hàn và đo. **5 mục chấp nhận cho mẫu** gồm 4 dòng chữ nhận diện có nét mảnh và 1 cảnh báo khác biệt đồ họa của logo tùy chỉnh. [Phân loại từng cảnh báo](verification/DRC_WARNINGS_REVIEW.csv) DRC có 7 hạng mục đã đặt Ignore trong cấu hình cũ, gồm courtyard bị thiếu, tâm track–via, tuning profile, bộ lọc footprint, PTH trong courtyard, NPTH trong courtyard và loại pad so với loại footprint. Báo cáo JSON lưu từng mục. [ERC](verification/ERC_FINAL_HARDWARE.txt) · [DRC](verification/DRC_FINAL_HARDWARE.json) · [Netlist](verification/NETLIST.xml)

## 2. J301 USB-C và điều kiện gia công

J301 tiếp tục dùng Hroparts TYPE-C-31-M-12. Symbol, reference, pad numbering, các chân NC và toàn bộ netlist được đối chiếu. 16 chân logic quy về 12 vị trí vật lý. Bốn cặp trùng tọa độ là A1/B12, A12/B1, A4/B9 và A9/B4. Bốn chân vỏ là S1/GND. CC1/CC2 có điện trở Rd riêng. A6/B6 là D+, A7/B7 là D−, A8/B8 để hở. [Bản vẽ Hroparts 08/12/2020](https://datasheet.lcsc.com/datasheet/pdf/9e56b777c022540fcce7c7f67825f55e.pdf?productCode=C165948)

| Hình học J301 | Trước | Sau |
| --- | --- | --- |
| Tâm footprint theo tọa độ PCB | (4,32, 23,00) mm | (3,19, 23,00) mm. Giữ góc −90°. |
| Mép PCB tính từ đường hai lỗ định vị | 6,92 mm | **5,79 mm** |
| Lỗ định vị | Ø0,65 mm | **Hai lỗ NPTH Ø0,60 mm**, bước 5,78 mm |
| Lỗ giữ vỏ gần miệng cổng | 0,60 × 1,20 mm | **Hai rãnh mạ 0,60 × 1,40 mm**, đồng 0,90 × 1,70 mm |
| Lỗ giữ vỏ gần hàng tín hiệu | 0,60 × 1,70 mm | **Hai rãnh mạ 0,60 × 1,70 mm**, đồng 0,90 × 2,00 mm. Hai hàng rãnh cách 4,18 mm, cách ngang 8,65 mm. |
| Tâm các pad rộng 0,60 mm | ±3,25 và ±2,45 mm | **±3,20 và ±2,40 mm** |
| Hàng pad tín hiệu tính từ đường định vị | Từ 0,720 đến 2,170 mm | Pad hẹp từ **0,50–1,64 mm**. Bốn vị trí pad rộng từ **0,55–1,64 mm**. |

Cạnh gần lỗ định vị của bốn pad rộng dùng 0,55 mm, biên dung sai ±0,05 mm quanh kích thước 0,50 mm trong bản vẽ. Pad rộng dài 1,09 mm và vẫn giữ chiều rộng 0,60 mm. Cách này đạt quy tắc 0,25 mm từ lỗ định vị đến đồng mà không sửa quy tắc DRC. Tám pad còn lại giữ kích thước 0,30 × 1,14 mm. Phần miệng cổng nhô ra khỏi mép bo khoảng **0,49 mm danh định** theo bản vẽ thân và mốc đặt bo. Kiểm vỏ hộp và phích có đầu đúc lớn trên mẫu trước lắp cố định.

Đã thay 13 đoạn cũ bằng các đoạn nối cục bộ trong vùng J301 và bổ sung các đoạn nối vào pad mới, tổng 46 đoạn mới. Via chuyển lớp CC1 dời tại chỗ. Đoạn PUMP_PWM sát rãnh vỏ chạy vòng qua rãnh trên mặt sau với cùng net và bề rộng. Không dời các linh kiện khác hoặc sửa schematic. Đã kiểm lại plated slot, NPTH, solder mask và nối mass shield bằng DRC.

## 3. Nguồn và linh kiện phân cực

Dải DC dưới đây dùng VFB min/max và các điện trở ở hai biên dung sai ngược chiều. Chưa tính ripple, overshoot, ESR/ESL, sai số đường cấp điện và đáp ứng động.

| Rail | IC và hồi tiếp | Danh định | Dải DC tính toán |
| --- | --- | ---: | ---: |
| +6V LTE | TPS54302DDCR. R103 49,9 Ω nối tiếp R104 102 kΩ ở DC. R105 11,3 kΩ. Các điện trở ±1%. | 5,978 V | 5,724–6,240 V |
| +3V3 MCU | TLV62569DBVR. R106 45,3 kΩ và R107 10 kΩ, đều ±1%. VFB 0,588–0,612 V. | 3,318 V | 3,199–3,440 V |
| +4V8 bơm/còi | TPS54302DDCR. R108 100 kΩ và R109 14,3 kΩ, đều ±1%. VFB 0,581–0,611 V theo điều kiện đo VIN = 12 V trong datasheet. | 4,764 V | 4,563–4,970 V |

Biên DC phía trên tới giới hạn **5,000 V của bơm** chỉ khoảng 30 mV. Trước khi nối bơm, dùng oscilloscope đo tại J601 với pump jumper và tải giả đại diện, bắt startup, PWM, bước tải tăng/giảm và trường hợp LTE phát cùng lúc. Chỉ nối bơm khi đỉnh điện áp cộng sai số đo nằm trong 5 V. Biên nhỏ này cần kiểm chứng trên PCB mẫu dù dải DC tính toán nằm dưới 5 V. [TPS54302, mục 5.5 và 7.2](https://www.ti.com/lit/ds/symlink/tps54302.pdf) · [TLV62569, mục 6.5 và 8.2](https://www.ti.com/lit/ds/symlink/tlv62569.pdf)

- **C103/C119 và lọc VIN.** Giữ Murata RDEC71H226MWK1H03B, 22 µF / 50 V X7S THT, pitch 5 mm. Đường cong khoảng 18 µF điển hình ở 15 V. C104/C102 100 nF cục bộ có khoảng cách thẳng từ pad VIN tới pad tụ lần lượt 2,68/4,11 mm. C103/C119 là tụ rời thân lớn, khoảng cách tương ứng 10,58/8,99 mm. C105/C120 giữ 100 nF giữa BOOT và SW. Cần scope VIN và SW, giữ chân tụ THT ngắn. [Murata RDE](https://www.farnell.com/datasheets/2722841.pdf) · [TI TPS54302](https://www.ti.com/lit/ds/symlink/tps54302.pdf)
- **C107/C108/C121/C122.** Giữ hai CCTC TCC1206X5R226M250HT, 22 µF / 25 V ±20%, trên mỗi buck. Tối thiểu theo dung sai ban đầu là 35,2 µF/cặp ở điều kiện đo danh định, trước DC bias và nhiệt. Tài liệu CCTC giải quyết kích thước nhưng chưa có đường cong định lượng của mã này tại 4,764/5,978 V. TI chọn COUT theo đáp ứng chuyển tải, ripple và ESR. Mốc 30 µF ở ví dụ TI dùng cho bước tải 1,5 A và dung sai 5% tại 5 V. Đo đáp ứng tải, nếu cần dùng tụ 1210 25 V có Ceff/ESR đã xác nhận trên cùng pad. [CCTC, mục 5](https://datasheet.lcsc.com/datasheet/pdf/7c7c1f8fb8282eab2492065cbbfa1665.pdf?productCode=C380359) · [TPS54302, mục 7.2.3.5.2](https://www.ti.com/lit/ds/symlink/tps54302.pdf)
- **C115/C117.** C115 lắp 10 µF / 25 V X5R 0805 ở VIN U103 (4,764 V), với pad hỗ trợ hàn tay 1210. C117 dùng CCTC TCC1206X5R226M250HT, 22 µF ±20% / 25 V X5R, footprint 1206. TI liệt kê 22 µF danh định cho TLV62569 với cuộn cảm 2,2 µH ở mức đầu ra này. Chưa có đường cong DC bias theo mã CCTC để xác nhận điện dung hiệu dụng tại 3,318 V. Trên mẫu, đo khởi động, gợn và sụt áp +3V3 khi ESP32 phát Wi-Fi. [Linh Kiện Thủ Đức](https://linhkienthuduc.com/san-pham/tu-ceramic-22uf-%c2%b120-25v-x5r-1206/) · [Datasheet CCTC](https://datasheet.lcsc.com/datasheet/pdf/7c7c1f8fb8282eab2492065cbbfa1665.pdf?productCode=C380359) · [TI TLV62569](https://www.ti.com/lit/ds/symlink/tlv62569.pdf)
- **C407.** Giữ 2,2 µF / 50 V X7R 0805. TLV70433 yêu cầu **Ceff ít nhất 0,47 µF tại OUT**. Phải tìm đường đặc tính đúng mã ở 3,3 V hoặc đo LCR có DC bias, rồi thử chuyển tải ở U403. C406 vẫn là tụ VIN 1 µF tại chỗ. [TI TLV704](https://www.ti.com/lit/ds/symlink/tlv704.pdf)
- **C101/C601.** Pitch 2,50 mm đã được người dùng xác nhận. PCB có pad Ø1,60 mm, lỗ mạ Ø0,80 mm, pad 1 dương và pad 2 GND. C101 100 µF / 35 V thân Ø6,3 × 12 mm. C601 SAMWHA 100 µF / 25 V thân Ø6,3 × 11 mm. Tên series, đường kính chân, độ hở chân–lỗ sau mạ và ESR/ripple của đúng lô còn cần xác nhận trước lắp.

### Hai footprint lắp tùy chọn

| Footprint | Pad đồng và mask | Paste và cơ khí |
| --- | --- | --- |
| C_1206_1210_COUT | Hai pad 1,15 × 2,70 mm, tâm ±1,475 mm, khe đồng 1,80 mm, F.Mask theo hình đồng. | Mỗi đầu có cửa F.Paste 1,15 × 1,80 mm theo 1206. Courtyard 4,60 × 3,20 mm. |
| C_0805_1210_CIN | Hai pad 1210 như trên, thêm phần đồng sát tâm rộng 1,45 mm theo chiều ngang thân, tới ±0,45 mm từ tâm footprint. Khe nhỏ nhất 0,90 mm. F.Mask theo hình pad ghép. | Cửa F.Paste 1,00 × 1,45 mm tại ±0,95 mm theo 0805. Courtyard 4,60 × 3,20 mm. |

Theo bản vẽ CCTC, thân 1206 CCTC ≥1 µF có chiều dài 3,20 ±0,30 mm, đầu cực 0,30–0,80 mm. Với thân đặt giữa, ngay ở chiều dài nhỏ nhất, đầu cực tối thiểu 0,30 mm vẫn nằm trong đoạn đồng 0,90–2,05 mm từ tâm. Tụ 1210 có thân danh định dài 3,20 mm, đầu cực nằm trên vùng đồng gốc 1210. Đối với C115, phần mở rộng khớp hình pad 0805 danh định. Kiểm mã OEM thực và kích thước đầu cực. Hai footprint bố trí được trên PCB hiện tại và DRC đạt clearance/courtyard. Cửa paste được chọn cho cỡ lắp chính. Khi thay 1210, tháo tụ cỡ nhỏ, làm sạch pad và hàn tay một tụ 1210 với kính soi. Chưa thử quá trình hàn trên mẫu. Nếu đầu cực lô mua không khớp hoặc quy trình không hàn được, chọn footprint chuyên dụng theo đúng mã như một thay đổi cần duyệt. [CCTC, mục 5](https://datasheet.lcsc.com/datasheet/pdf/7c7c1f8fb8282eab2492065cbbfa1665.pdf?productCode=C380359)

## 4. Rà theo khối schematic và PCB

| Khối | Điểm đã đối chiếu |
| --- | --- |
| Power | J101 pad 1 +, 2 GND, 3 switch NC. Giữ PJ-102B tâm Ø2,50 mm và phích 5,5 × 2,5 mm tâm dương. Tâm ba pad khớp hình bao 6,0/4,7 mm theo hai trục. PCB khoan ba lỗ tròn Ø1,60 mm trong khi hình khuyến nghị của hãng dùng rãnh 1,00 × 1,60 mm đổi hướng theo chân. Lắp khô đúng lô trước khi hàn để xác nhận chân dẹt đi qua lỗ tròn. F101 và TVS/diode nối đúng chuỗi nguồn. JP101–JP104 mặc định shunt 1–2, cấp ngoài dùng riêng 2–3. Xác minh power flag và hierarchical net trong ERC. [PJ-102B, trang 2](https://s3.amazonaws.com/snapeda/datasheet/PJ-102B_Same_Sky.pdf) |
| MCU | U201 WROOM-1U-N16R8, thân 18 × 19,2 × 3,2 mm, 40 pad ngoài pitch 1,27 mm. Pad 41 nối GND có đồng 3,90 × 3,90 mm trên bo so với exposed land 3,70 × 3,70 mm của module, 10 lỗ mạ Ø0,30 mm và 9 cửa paste 0,90 × 0,90 mm. Chốt quy trình chống hút thiếc vào lỗ với nơi lắp ráp. 3V3 vào pin 2, EN pin 3 với R201 10 kΩ và C201 1 µF. RESET kéo EN xuống. BOOT kéo GPIO0 xuống, R202 kéo lên. GPIO45/46 có kéo xuống, GPIO3 để strap tùy chọn R204 DNP. GPIO35–37 để NC và không đưa ra header. Flash và PSRAM dùng chung cấu hình của module, không đấu đường bộ nhớ ngoài. [Espressif](https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf) |
| USB | D− vào GPIO19 và D+ vào GPIO20 qua hai R nối tiếp/USBLC6. Q301 G/S/D ở 1/2/3, source nhận VBUS. Q302 gate 3V3 giám sát phía USB khi nguồn hệ thống tắt. Pinout điện khớp. Hình học J301 đã đối chiếu và cập nhật theo mục 2. |
| LTE | J401 1 = nguồn 6 V, 2 = GND, 3 = TX từ modem, 4 = RX của modem. Q401 AO4407A S1–3, G4, D5–8. Q402 gate có pulldown R401, mặc định không bật nguồn khi reset. U401/U404 phù hợp pin và có Ioff. F401, C401 470 µF và gate RC tham gia lúc đóng nguồn. Dải DC U101 nằm trong 5–12 V của TDM2520 Pro theo bảng chân TDLOGY. Xác minh VCC/UART của đúng phiên bản carrier, ưu tiên logic 3,3 V ở hướng hệ thống truyền sang carrier. Kiểm dòng nạp, đăng ký mạng, burst phát, sụt sau cầu chì và nhiệt khi cùng chạy bơm. [TDLOGY](https://docs.tdlogy.com/books/4g-5g-nb-iot-gps-gnss/page/tdm2520-a7680c-pro-v1) · [Buffer TI](https://www.ti.com/lit/ds/symlink/sn74lvc1g17.pdf) |
| Sensors | J501 JST XH 4P B4B-XH-A(LF)(SN). 4 lỗ Ø0,95 mm, pitch 2,50 mm, đúng thứ tự 1 3V3, 2 GND, 3 SDA, 4 SCL. Top-entry, kiểm đường kéo dây và lẫy XHP-4 trong hộp. R501/R502 kéo lên 3V3. J502–J504 PH 2P 2,00 mm, giữ trở cuối dây ở phao. D501–D503 giữ Nexperia PESD3V3L1BA,115 hai chiều SOD323. UMW chỉ là phương án thử sau khi so dòng rò/clamp và ngưỡng ADC. [JST XH](https://www.jst.com/wp-content/uploads/2021/01/eXH.pdf) · [Nexperia](https://assets.nexperia.com/documents/data-sheet/PESD3V3L1BA.pdf) |
| Pump/Alarm | Q601/Q604 AO3400A G1/S2/D3, source GND, gate có trở nối tiếp và kéo xuống. D601/D602 có cathode phía nguồn tải. R610 giữ 0,100 Ω, ±1%, 2 W, 2512, RLP25FEER100. Từ pad 2 của R610 đi riêng IN+ U603 và pad 1 đi IN− bằng đoạn 0,24 mm, độc lập với cấp dòng tải. INA180A1 gain 20, độ dốc danh định 2 V/A. R613–C610 cho 100 ms danh định theo trị số, cần đo. J602 pin 2 NC. [INA180](https://www.ti.com/lit/ds/symlink/ina180.pdf) · [RLP25](https://www.tai.com.tw/files/uploads/Prod_spec/RLP25.pdf) |
| Service/Expansion | J801/J802 và TP giữ đúng net. TP101 VIN_PROT, TP103 +6V, TP107 +4V8, TP105 +3V3. J801 có GND 1/18 và 3V3 pin 2. J802 có GND 2/16/24 và 3V3 pin 23. J801 pin 10/19/20 NC. Tránh áp 5 V và tránh kéo các chân strap khi reset. |

Đã kiểm tra các đường đồng theo net. VIN_PROT 0,48–0,90 mm, các nhánh cấp LTE 0,85–0,90 mm, dòng bơm 0,65–0,85 mm. Các đoạn SW nối trực tiếp tới cuộn cảm trên mặt trước dài xấp xỉ 3,0 mm ở U101/U104 và 3,7 mm ở U103. Tổng chiều dài net SW còn gồm nhánh BOOT nếu có. Ba mạng feedback rộng 0,25 mm, tách net SW. Mặt sau có vùng GND nhưng cũng có đường tín hiệu cắt vùng hồi dòng. DRC xác nhận liên thông. Nhiễu ghép và chất lượng hồi dòng cần đo khi buck chuyển tải. USB có trace 0,20 mm và chuyển lớp, chưa có stackup xưởng để xác nhận trở kháng hoặc đo USB hai chiều. Via đứng độc lập dùng đường kính 0,52–0,90 mm, lỗ 0,30–0,45 mm. Annular ring via nhỏ nhất hình học 0,11 mm so với quy tắc 0,10 mm. Giữ logo và nội dung in lụa.

U201 cần anten Wi‑Fi/BLE rời **2,4 GHz, 50 Ω, U.FL hoặc I-PEX MHF I**. Đầu nối nằm trên module. Chừa không gian phía trên module cho thao tác cắm, bán kính uốn theo cáp và cố định cáp khi lắp hộp. Chưa có hộp/mẫu module để xác nhận khoảng hở theo trục Z. Cấu hình ESP-IDF tương ứng là flash 16 MB Quad SPI, PSRAM 8 MB Octal SPI và partition table không vượt 16 MB, giữ các phân vùng ứng dụng/NVS/OTA phù hợp dự án thực. Firmware giữ nguyên. [Espressif, phần module 1U và anten](https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf)

## 5. Cần xác nhận trước lắp ráp hoặc cấp điện

| Hạng mục | Cần xác nhận thực tế |
| --- | --- |
| F101/F401/F601 | Hai kẹp mỗi vị trí. Footprint inline khớp bản vẽ **Littelfuse 01110005MR**, khoảng ngoài 20 mm, 5 mm trong mỗi cặp, lỗ Ø1,05 mm. Các mã 111501/111506 dùng bố trí khác. Giữ T2 A / T2 A / T500 mA chậm và chọn ống có định mức cắt DC, đặc tuyến phù hợp, ví dụ Eaton S505H-2-R/S505H-500-R. Kiểm I²t ở inrush và sụt áp F601. [Littelfuse 111/519 MR](https://www.littelfuse.com/assetdocs/111-mr-series-datasheet?assetguid=bc74b1bc-7507-4786-9a59-0f9eb414f154) · [Eaton S505H](https://www.eaton.com/mx/en-us/catalog/electronic-components/s505h-fuse.html) |
| L101/L104 | 8D43-100 10 µH, pad 2,00 × 2,80 mm, pitch 8,10 mm. Sumida tham chiếu Isat 4,0 A, dòng tăng nhiệt 3,5 A điển hình và DCR tối đa 36 mΩ. Kiểm đúng lô, nhiệt và dòng đỉnh. [Sumida](https://products.sumida.com/ProductsInfo/ProductGuide/PowerInductors/TypeDetail.php?lang=en&type=CDRH8D43) |
| L103 | 2,2 µH, pad 2,90 × 5,40 mm và tâm cách 9,90 mm. Lấy chính xác mã cho thân 12 × 12 mm, khớp chân, Isat, dòng tăng nhiệt và DCR. Giá trị dòng DC 8 A của gian hàng chưa xác nhận Isat hoặc Irms. Ở 2 A, ripple điển hình với 4,764 V, 3,318 V, 2,2 µH và 1,5 MHz cho dòng đỉnh khoảng 2,15 A. Xem đường cong và có biên trước khi chạy tải. |
| SW201/SW202, J101 | SW201/SW202 có mẫu lỗ 6,50 × 4,50 mm, Ø1,10 mm, hai cặp 1–1, 2–2. Đo chân và chiều cao nút. Kiểm lắp khô và hướng phích J101. |
| JP101–JP104 và dây | Chọn cả header và shunt ≥3 A ở pitch 2,54 mm, không lấy định mức header để suy ra shunt. JP401/402/403/601/602 để OPEN khi cấp lần đầu rồi chỉ đóng nhánh đang thử. Xem [danh sách phụ kiện](ASSEMBLY_ACCESSORIES_R12.csv). |
| Tụ, đầu cắm và tải | Xác nhận chân C101/C601, đặc tính C115/C407 và dữ liệu CCTC, chiều đầu dây J501/J401, và lô cổng J301 và khoảng hở cáp theo mục 2. Kiểm body/cáp anten rời trong hộp, quy trình stencil cho pad GND U201 và đúng mã MOSFET/cầu chì. |

## 6. Checklist PCB mẫu

- [ ] Mở các jumper tải và LTE. Cấp adapter 15 V có giới hạn dòng. Đo VIN_PROT, +6V, +4V8, +3V3. Kiểm nóng bất thường và mức EN lúc reset.
- [ ] Gắn tải giả để kiểm +4V8. Đo đỉnh áp, ripple và transient trên J601 với các bước tải và PWM, kể cả lúc cấp nguồn và nhả tải. Chỉ nối bơm sau khi đạt giới hạn 5 V.
- [ ] Đo dòng bơm khởi động/chạy và áp ngay hai dây bơm. Thử MID/HIGH và lưu lượng với ống, độ cao xả thực. Xác nhận chu kỳ PWM và thời gian lọc. 
- [ ] Kiểm LTE bằng nguồn bàn trước, xác định mức UART và vị trí chân. Sau đó dùng J401, đo sụt áp và dòng khi đăng ký mạng, truyền dữ liệu và chạy đồng thời bơm. Đo nhiệt U101, U104, cuộn cảm, Q401 và kẹp.
- [ ] Thử nạp USB cả hai hướng, RESET, BOOT. Kiểm 3V3 khi Wi‑Fi phát, anten gắn chắc và đúng 2,4 GHz.
- [ ] Thử SHT30, ba phao 2EOL ở các trạng thái bình thường/đứt/chập, buzzer và LED. Hiệu chỉnh INA180 với dòng chuẩn, kiểm offset, RAW/FILT và độ dốc 2 V/A.

## 7. Hồ sơ cập nhật

Cập nhật hai BOM CSV với cột Manufacturer, Supplier, Datasheet_Link, Candidate_Link và trạng thái shunt. Bổ sung nguồn mua R109/J501, ghi kích thước và trạng thái J301 sau sửa, và lập danh sách phụ kiện riêng. Tệp PCB và footprint Pharma của J301 đã cập nhật. Schematic và kết nối điện khớp với bản trước. [BOM theo reference](BOM_R12_LITE.csv) · [BOM gom nhóm](BOM_R12_LITE_GROUPED_UPDATED.csv) · [Bảng so sánh theo reference](verification/FINAL_REFERENCE_DIFF.csv)

Tài liệu cập nhật gồm báo cáo này, bảng phụ kiện, README/changelog, báo cáo ERC/DRC và netlist trích từ KiCad. Không tạo tệp Gerber hay Drill.
