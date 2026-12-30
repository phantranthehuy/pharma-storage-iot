# Pharma Storage IoT R12-LITE — phương án A

Bản dự phòng dùng một adapter 15 V, ESP32-S3-WROOM-1U-N16R8, USB-C và bo LTE rời. Dùng TDM-4G-V2 có buck tích hợp làm ứng viên lắp mẫu qua J401 khi TDM2520 Pro hết hàng. Giữ SHT30, ba phao LOW/MID/HIGH, bơm chìm và còi. LED nguồn báo rail 3,3 V, LED trạng thái do GPIO15 điều khiển.

Mở [dự án KiCad 10](pharma-storage-iot-lite.kicad_pro). Sơ đồ có sáu trang. PCB hai lớp **98 × 98 mm**, bốn góc R3, bốn lỗ M3 Ø3,2 mm trên hình vuông 89 × 89 mm. USB-C và jack DC nằm cạnh trái, các đầu phao ở cạnh phải, đầu LTE, bơm và còi ở cạnh dưới. Bo LTE rời nối qua dây vào J401. [Xem đường đồng hai mặt](verification/PCB_routing.png).
 
Họ tên, tên sản phẩm và logo nằm trên lớp F.Silkscreen. Vùng 30 × 15 mm ở góc trên phải chặn footprint, pad và via ở cả hai lớp đồng và cho phép đi dây bên dưới.

## Kết quả kiểm tra PCB

**FAB_READY_WITH_CONDITIONS.** J301 đã chỉnh theo bản vẽ Hroparts 08/12/2020. Khi gia công mẫu, dùng đúng đầu cắm và xác nhận rãnh mạ rộng 0,60 mm. [Rà soát phần cứng cuối](FINAL_HARDWARE_REVIEW.md)

PCB có 1,700 đoạn đồng và 189 via riêng. ERC báo **0 lỗi, 0 cảnh báo**. DRC báo **0 lỗi, 0 kết nối hở, 0 sai khác với schematic** và 32 cảnh báo liên quan đến in lụa và thư viện logo. [Báo cáo cập nhật BOM](REPORT_BOM_R12_VALIDATION.md) · [BOM gom nhóm](BOM_R12_LITE_GROUPED_UPDATED.csv) · [Báo cáo DRC](verification/DRC_routing.json) · [Báo cáo ERC](verification/ERC.txt)

Sơ đồ giữ bố cục System Overview và các khối chức năng. Đường nguồn +6V, +4V8 và +3V3 trên trang tổng đi qua Sheet Pin và các nhãn nối. Mạch **EXTERNAL FLOAT WIRING - 2EOL (OFF PCB)** là sơ đồ dây bên ngoài. SW1, R509, R510 và TP501 nằm ngoài PCB và BOM lắp ráp.

U201 dùng **ESP32-S3-WROOM-1U-N16R8** với flash 16 MB Quad SPI và PSRAM 8 MB Octal SPI. Cắm anten 2,4 GHz, 50 Ω có đầu U.FL hoặc I-PEX MHF I vào đầu nối trên module. Chừa khoảng mở phía trên U201 để thao tác cắm anten khi lắp hộp. [Datasheet Espressif](https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf)

## Nguồn và khởi động

| Đường | Thiết kế |
| --- | --- |
| Adapter | **15 V / 2 A**, đầu 5,5 × 2,5 mm, tâm dương. Sau F101, TVS và diode chống ngược, U101 và U104 nhận VIN_PROT song song. U101 tạo 6 V riêng cho LTE. Adapter 5 V ở đầu cáp có thể hụt dưới mức 5 V tại TDM2520 Pro. [TDLOGY TDM2520 Pro V1](https://docs.tdlogy.com/books/4g-5g-nb-iot-gps-gnss/page/tdm2520-a7680c-pro-v1) |
| Bơm và còi | U104 nhận VIN_PROT trực tiếp và tạo **4,764 V danh định**. Dải DC tính từ VFB và dung sai điện trở là khoảng 4,563–4,970 V. Kiểm mức đỉnh thực tế và giới hạn bơm/còi trước khi nối tải. Sau jumper và cầu chì, bơm được điều khiển PWM bằng MOSFET. Còi có jumper riêng. [TI TPS54302](https://www.ti.com/lit/ds/symlink/tps54302.pdf) |
| ESP32 và SHT30 | U103 tạo 3,3 V từ 4,764 V. Nút RESET tác động EN, nút BOOT tác động GPIO0. [Espressif](https://docs.espressif.com/projects/esp-hardware-design-guidelines/en/latest/esp32s3/schematic-checklist.html) |
| USB-C | Adapter cấp điện cho bo. USB-C nối D−/D+ tới GPIO19/20 để nạp và debug. VBUS dùng trong khối USB gồm bảo vệ ESD và tín hiệu phát hiện cắm cáp. |
| LTE | GPIO12 điều khiển Q402 2N7002 để bật Q401 AO4407A qua R405. R401 giữ GPIO thấp khi reset, R406 kéo gate Q401 về source khi tắt. F401 là cầu chì riêng cho nhánh LTE, chưa chốt đặc tuyến. `JP401` cô lập nguồn, `JP402` và `JP403` cô lập UART. J401 pin 1 VCC, pin 2 GND, pin 3 TX carrier, pin 4 RX carrier. Xác nhận bằng chữ in trên module. |

## Pad cấp nguồn ngoài và jumper chọn nguồn

J110–J113 là **pad xuyên lỗ**. Có thể hàn dây trực tiếp hoặc lắp đầu JST XH 2 chân. PCB chừa sẵn pad, BOM để DNP cho đến khi cần dùng. Với cả bốn cổng, **chân 1 là dương, chân 2 là GND**. Các nguồn chung mass.

| Cổng ngoài | Jumper | Điện áp đặt | Tải được cấp khi chọn EXT |
| --- | --- | --- | --- |
| J110 | JP101 | **15 VDC** | Toàn bo qua F101, TVS và diode chống ngược. Thay cho jack J101. |
| J111 | JP102 | **6,0 VDC ổn áp** | Nhánh LTE qua F401, Q401 và JP401. ESP32 cần đang có nguồn và bật GPIO12 để cấp điện cho carrier. |
| J112 | JP103 | **4,8 VDC ổn áp** | Bơm/còi và đầu vào U103. Nếu JP104 ở 1–2, U103 sẽ cấp 3,3 V cho ESP32. |
| J113 | JP104 | **3,30 VDC ổn áp** | ESP32, SHT30 và mạch logic 3,3 V. Bơm/LTE chỉ có điện nguồn khi rail tương ứng được cấp riêng. USB-C dùng nạp/debug. |

**Lắp một shunt cho mỗi JP101–JP104.** Chân 1 nhận nguồn trên bo, chân 2 đi tới tải, chân 3 nhận nguồn ngoài. Nối **1–2** để chạy mặc định từ jack và các buck của bo. Nối **2–3** để cấp từ pad tương ứng. Ngắt mọi nguồn trước khi đổi vị trí shunt và kiểm lại chân 1 trên silk hoặc trong KiCad. Dùng bộ header/shunt 2,54 mm có định mức tối thiểu 3 A, ví dụ họ Samtec TSW/SNT đúng thông số. Không ghép hai shunt trên cùng một selector. Tụ đầu ra và hồi tiếp của mỗi buck vẫn nối ngay phía buck khi selector ở EXT. [JST XH](https://www.jst-mfg.com/product/pdf/eng/eXH.pdf) · [Samtec TSW/SNT](https://suddendocs.samtec.com/catalog_english/pk.pdf)

**Thử riêng ESP32:** rút adapter, mở JP401–JP403 và JP601/JP602, chuyển JP104 sang 2–3, cấp 3,30 V vào J113 rồi cắm USB-C nếu cần nạp. J801/J802 là đầu tín hiệu và điểm lấy 3,3 V cho phụ kiện. Dùng J113 qua selector khi cấp 3,3 V từ nguồn bàn. Các cổng 6 V, 4,8 V, 3,3 V đi thẳng vào rail tương ứng và cần nguồn đúng điện áp có giới hạn dòng. [Datasheet WROOM-1/1U](https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf)

## GPIO mở rộng

| Đầu | Chân header | GPIO / chức năng |
| --- | --- | --- |
| J802 | 1 | GPIO2 |
| J802 | 3, 4, 5, 6 | GPIO13, 14, 16, 21 theo thứ tự |
| J802 | 7–11 | GPIO38–42 theo thứ tự. GPIO39–42 có thể dùng cho JTAG ngoài tùy cấu hình. |
| J802 | 12, 13 | GPIO43, 44. Kiểm tra UART0 trước khi dùng cho mục đích khác. |
| J802 | 14, 15 | GPIO47, 48 |
| J802 | 17–20 | GPIO8, 9, 17, 18. Dùng chung với I²C và UART LTE. |
| J802 | 21, 22, 23 | GPIO0, EN, 3,3 V |
| J802 | 2, 16, 24 | GND |
| J801 | 3–9 | GPIO5, 6, 7, 1, 10, 11, 12 theo thứ tự. Dùng chung với phao, dòng bơm, PWM, còi và LTE EN. |
| J801 | 11, 12 | GPIO4, 15. Dùng chung với USB VBUS sense và LED. |
| J801 | 13–17 | GPIO3, 45, 46, GPIO0, EN |
| J801 | 1, 18 / 2 / 10, 19, 20 | GND / 3,3 V / chưa nối |

GPIO0, 3, 45 và 46 ảnh hưởng quá trình boot. Dành GPIO19/20 cho USB-C và GPIO35–37 cho PSRAM của bản N16R8. Header chỉ dùng tín hiệu logic 3,3 V. [Datasheet WROOM-1/1U](https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf)

## Linh kiện và điều kiện xác nhận trước khi đặt PCB

| Vị trí | Cấu hình mẫu | Điều cần xác nhận |
| --- | --- | --- |
| C101 và C601 | Tụ hóa xuyên lỗ Ø6,3 mm, pitch 2,50 mm. C101 100 µF / 35 V, C601 100 µF / 25 V SAMWHA. | Đối chiếu kích thước, cực tính và thông số của đúng linh kiện mua. |
| C103 và C119 | Murata `RDEC71H226MWK1H03B`, 22 µF / 50 V, X7S, hai chân xuyên lỗ cách 5,00 mm. Dùng cùng mã cho đầu vào U101 và U104. | Đồ thị Murata cho khoảng 18 µF điển hình ở 15 V, 25 °C. Giữ C104 và C102 100 nF SMD sát VIN/GND của buck tương ứng. Hàn chân tụ ngắn và kiểm gợn áp ở lần cấp nguồn đầu. [Datasheet Murata](https://www.farnell.com/datasheets/2722841.pdf) |
| C107–C108, C121–C122, C117–C118 | C107/C108/C121/C122 lắp CCTC 22 µF / 25 V 1206 và có pad thay tay 1210. C117 lắp TCC1206X5R226M250HT 1206, cùng mã với bốn tụ đầu ra nói trên. | Kiểm điện dung hiệu dụng, gợn và quá độ khi đổi tải. Giữ các tụ bootstrap C105, C120 vì chúng mắc giữa BOOT và SW. |
| C401 | 470 µF / 16 V SMD Ø8 × 10,5 mm, Thế Giới IC IC312, ứng viên thử. | Xác nhận cực tính và kích thước đế, trở kháng và dòng ripple. Đo xung nạp và sụt áp ngay chân VCC LTE. |
| L101, L104 | 8D43-100 10 µH. Bản vẽ khớp Sumida CDRH8D43NP-100NC. Isat 4,0 A (5,5 A điển hình), dòng tăng nhiệt 3,5 A, DCR tối đa 36 mΩ. | Pad đã sửa 2,0 × 2,8 mm, cách tâm 8,1 mm. Xác nhận đúng lô. Đo dòng đỉnh và nhiệt, đặc biệt L101 khi LTE khởi động/phát. TPS54302 giới hạn dòng đỉnh high-side 4–6 A nên cần kiểm thêm hành vi quá tải. |
| L103 | Ứng viên mẫu CDRH127-2R2, 12 × 12 × 7 mm. Trang bán ghi 2,2 µH ±10%, DCR tối đa 11,5 mΩ và dòng DC tham khảo 8 A. | Giá trị 2,2 µH phù hợp với TLV62569. Xác nhận đáy linh kiện với pad 2,9 × 5,4 mm, cách tâm 9,9 mm. Mức 8 A trên trang bán chưa xác nhận Isat và Irms riêng. [Thông số cuộn 2R2](https://linhkienchatluong.vn/cuon-cam-dan-cd127-12x12x7mm/cuon-cam-dan-22uh-cdrh127-2r2-12x12x7mm_sp842_ct3435.aspx) · [TI TLV62569](https://www.ti.com/lit/ds/symlink/tlv62569.pdf) |
| R610 | TA-I RLP25FEER100, 0,100 Ω, 2512, 2 W, ±1%. | Đi hai đường đo Kelvin từ pad shunt. F601 tiếp tục là ứng viên để chọn sau số đo bơm. |

[Datasheet TPS54302](https://www.ti.com/lit/ds/symlink/tps54302.pdf) · [Datasheet TA-I RLP25](https://www.tai.com.tw/files/uploads/Prod_spec/RLP25.pdf) · [Sumida CDRH8D43](https://products.sumida.com/products/pdf/CDRH8D43.pdf) · [Sumida CDRH127/LD](https://products.sumida.com/products/pdf/CDRH127LD_Ver2.0_E.pdf) · [8D43-100](https://www.thegioiic.com/cuon-cam-dan-smd-8d43-100-10uh-5-5a) · [CDRH127-2R2](https://linhkienchatluong.vn/cuon-cam-dan-cd127-12x12x7mm/cuon-cam-dan-22uh-cdrh127-2r2-12x12x7mm_sp842_ct3435.aspx) · [Tụ xuyên lỗ C103/C119](https://www.lcsc.com/product-detail/C1620008.html) · [C401 IC312](https://www.thegioiic.com/tu-nhom-smd-470uf-16v-8x10-5mm)

### Chỉnh nguồn LTE trên mẫu

- R405 4,7 kΩ và C409 100 nF là giá trị ban đầu để thử đóng nguồn. Dùng oscilloscope theo dõi TP103, TP401 và gate Q401 qua TP404. Điều chỉnh R405/C409 dựa trên xung nạp và thời gian khởi động thực tế của carrier. R406 mặc định 100 kΩ để kéo gate về source.
- F401 là cầu chì rời 5 × 20 mm, T2 A mới là ứng viên. Chọn đặc tuyến theo dòng đăng ký mạng, dòng LTE phát, xung nạp C401 và mức chịu của đường dây. AO4407A là công tắc. Phương án này dựa vào cầu chì và giới hạn nội của U101 khi quá tải, không có cờ FLT hay giới hạn dòng nhánh chỉnh bằng điện trở.
- Hai buck dùng chung adapter và đầu vào đã bảo vệ. Đo đồng thời TP401, TP105 và VIN_PROT khi LTE phát, bơm khởi động. Nếu dùng nguồn bàn riêng cho TDM2520, mở JP401 và nối chung GND đúng phía hệ thống.

[AO4407A](https://www.aosmd.com/sites/default/files/res/datasheets/AO4407A.pdf) · [TDLOGY TDM2520 Pro](https://docs.tdlogy.com/books/4g-5g-nb-iot-gps-gnss/page/tdm2520-a7680c-pro-v1)

### Linh kiện trong ảnh và điều kiện lắp

- **382/392** là cầu chì chậm dạng chân cắm hàn trên bo. F101/F401/F601 hiện dùng kẹp cầu chì ống 5 × 20 mm để đổi dễ trên mẫu. Chọn đúng mã cầu chì ống có định mức DC và đặc tuyến phù hợp. Các mức T2 A, T2 A và T500 mA là ứng viên trước khi đo. Dòng chữ 250 V trên gian hàng chưa xác nhận định mức cắt DC. [Littelfuse 382](https://www.littelfuse.com/products/fuses-overcurrent-protection/fuses/axial-radial-thru-hole-fuses/tr5-fuses/382) · [Littelfuse 5 × 20 mm](https://www.littelfuse.com/products/fuses-overcurrent-protection/fuses/cartridge-fuses/5x20mm-fuses-cartridge-fuses)
- **Ứng viên có tài liệu DC** gồm Eaton `S505H-2-R` cho F101/F401 và `S505H-500-R` cho F601. Điện trở nguội điển hình của loại 500 mA là 0,507 Ω, tương ứng sụt khoảng 0,10 V ở 200 mA. Đo điện áp ngay hai dây bơm và kiểm khả năng khởi động trước khi chốt. [Eaton S505H](https://www.eaton.com/content/dam/eaton/products/electronic-components/resources/data-sheet/eaton-s505h-vac-time-delay-fuses-data-sheet.pdf)
- **C103/C119** dùng footprint không phân cực, lỗ mạ 1,20 mm, pitch 5,00 mm. Mua theo mã Murata in trên nhãn túi hoặc reel. Tụ xanh trong ảnh bán chỉ thay trực tiếp khi xác nhận đúng thông số và chân hàn. [LCSC C1620008](https://www.lcsc.com/product-detail/C1620008.html) · [DigiKey 490-16958-ND](https://www.digikey.com/en/products/detail/murata-electronics/RDEC71H226MWK1H03B/7362914)
- **L103** đo chân hàn của đúng lô 2R2 trước khi xuất Gerber. Đo rail 3,3 V và kiểm nhiệt U103/L103 trên mẫu. Với dòng tải thiết kế tối đa 2 A, dòng đỉnh tính theo 4,764 V vào, 3,3 V ra và 1,5 MHz điển hình là khoảng 2,16 A. Chọn Isat khoảng 3 A trở lên để có biên theo hướng dẫn TI. [TI TLV62569](https://www.ti.com/lit/ds/symlink/tlv62569.pdf)

## Ngoại vi và chương trình

| Chức năng | Tín hiệu |
| --- | --- |
| SHT30 `J501` JST XH 4P, pitch 2,50 mm | 1 = 3V3, 2 = GND, 3 = SDA GPIO8, 4 = SCL GPIO9. Kiểm thứ tự dây theo module trước khi cấp nguồn. |
| Phao LOW/MID/HIGH | `J502`/`J503`/`J504`, lần lượt GPIO5/6/7 ở ADC1. Mỗi phao giữ mạch cuối dây 2,2 kΩ nối tiếp với tiếp điểm đóng khi ướt, điện trở 10 kΩ mắc song song tiếp điểm tại đầu phao. |
| Bơm `J601` | Pin 1 dương, pin 2 âm đóng cắt, GPIO10 PWM. Dòng bơm đọc qua INA180 ở GPIO1, shunt TA-I RLP25FEER100 0,100 Ω, hệ số danh định 2 V/A, RC lọc 100 ms. |
| Còi `J602` | TMB12A05 active 5 V là ứng viên lắp ngoài, thử trên rail khoảng 4,764 V. Pin 1 dương, pin 3 âm đóng cắt bằng GPIO11. Pin 2 để trống. Điều khiển bật/tắt DC vì còi có dao động tích hợp. |
| LED | D202 báo 3,3 V. D201 điều khiển bằng GPIO15, mức cao sáng. |
| UART LTE | GPIO17 TX, GPIO18 RX. TP404 đo gate Q401. Đo gate và source cùng tham chiếu GND nếu cần tính VGS. J801 chân 10 để trống. |

Với TDM-4G-V2, nối J401 chân 1–4 lần lượt tới VCC, GND, TX và RX của modem theo nhãn in trên bo. Để hở PEN, NET và DTR. Đóng JP401–JP403 để thử. GPIO12 ở mức thấp lúc reset. Sau khi MCU khởi động, đưa GPIO12 lên mức cao một lần để cấp 6 V. PEN để hở cho phép modem tự khởi động khi VCC lên. Thử `AT` theo thời gian chờ; chỉ ngắt và cấp nguồn lại khi cần phục hồi modem. Khi thử ngắt nguồn, xác nhận VCC đã tụt đủ trước lần bật tiếp theo. [Tài liệu TDM-4G-V2](https://linhkienthuduc.com/san-pham/module-4g-simcom-da-ra-chan-tdm-4g-v2-sc-co-volte-cai/)

Code mẫu TDM2401 dùng UART 115200 8N1 với RX GPIO16, TX GPIO17 và điều khiển nguồn bằng GPIO15 mức thấp. Firmware R12 Lite cần dùng RX GPIO18, TX GPIO17 và bật nguồn qua GPIO12 mức cao. Thử `AT` đến khi nhận `OK`, rồi kiểm tra SIM và đăng ký mạng. Code mẫu dùng SMS/cuộc gọi, nên phần gửi dữ liệu lên web cần triển khai và thử riêng trong ESP-IDF. [Code mẫu TDM2401](https://github.com/minhieu03/Module-ESP32-TDM2401/blob/83668b28a043729f43d88f7ec2fbc7beaffc7cf3/sketch_jul3a/sketch_jul3a.ino)

Giá trị phao danh định ở nguồn 3,3 V là khoảng 0 V khi chập dây, 0,60 V khi ướt, 1,81 V khi khô và gần 3,3 V khi đứt dây. Chọn suy hao ADC phù hợp, hiệu chỉnh vùng đọc bằng phần cứng thật và xem bão hòa ở phía cao là kết quả cần thử trong ca đứt dây. Mốc danh định được suy ra từ điện trở kéo lên 10 kΩ. Chỉ cho phép bơm khi cả ba mẫu phao hợp lệ và thứ tự mức nước nhất quán.

Firmware ESP-IDF cần giữ PWM và còi tắt khi boot, chạy bơm ở MID mặc định 50%, tăng công suất ở HIGH và dừng khi LOW khô. Đọc lại phao liên tục, đặt thời gian bơm tối đa và dừng khi lỗi dòng hoặc dữ liệu. Bản LITE dùng cầu chì, MOSFET và giám sát dòng qua firmware. Phép thử kẹt/khởi động bơm xác định ngưỡng cuối vì bộ lọc làm giảm biên độ quan sát ở PWM 50%. Đặt ngưỡng dòng và thời gian xác nhận lỗi trong firmware sau khi đo. R613 10 kΩ và C610 10 µF có thể thay để chỉnh bộ lọc. F601 T500 mA là ứng viên, chọn lại theo số đo và đặc tuyến cầu chì. Mã firmware là phần bàn giao sau.

`J802` là đầu mở rộng 3,3 V. `J801` là đầu đo dịch vụ và có các tín hiệu chia sẻ. Khi nối dây thử, tránh tác động các chân strap GPIO0/3/45/46 trong lúc khởi động. GPIO35/36/37 dành cho PSRAM trên N16R8. Xem [BOM](BOM_R12_LITE.csv) và nhãn pin trên trang 02 trước khi cắm. [Datasheet ESP32-S3-WROOM-1/1U](https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf)

## Thử lần đầu

1. Đặt JP101–JP104 ở 1–2. Mở `JP401–JP403`, `JP601`, `JP602`. Cấp adapter và đo TP101 `VIN_PROT`, TP103 `+6V`, TP107 `+4V8`, TP105 `+3V3`. Mốc 0 V là TP102 hoặc TP608. Kiểm D202 sáng ổn định rồi cắm USB-C để nạp và dùng thử RESET/BOOT.
2. Nối shunt LTE và kiểm VCC ngay trên TDM2520 Pro khi đăng ký và phát. TP401 theo dõi nguồn LTE, TP403 theo dõi TX carrier, TP404 theo dõi gate Q401. Kiểm adapter, cáp, cầu chì và các rail trong ca LTE phát đồng thời bơm khởi động.
3. Thử SHT30 và từng trạng thái phao với điện trở giả lập. Đóng `JP601` sau khi kiểm điện áp. Dùng JP601 để mắc ampe kế nối tiếp nếu cần. Đo TP607 tại dương bơm, TP603 dòng thô, TP604 dòng đã lọc. Đo điện áp giữa hai dây bơm và thử xả bằng ống thực ở PWM 50% và 100%.
4. Kiểm còi và các tình huống lỗi phao, bơm không khởi động, mất mạng và khởi động lại sau khi cắm lại adapter. Chốt kích thước hộp bằng jack và cáp thực.

Xem [hồ sơ kiểm tra](verification) và [bản PDF schematic](pharma-storage-iot-lite.pdf). Nguồn dự phòng pin, relay, FC37, watchdog ngoài và mạch báo mất adapter đã được loại khỏi R12-LITE.
