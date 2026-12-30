# Kiểm tra cập nhật BOM R12

Tài liệu này ghi nhận đợt cập nhật BOM trước phép rà soát cơ khí cuối cùng. Xem [FINAL_HARDWARE_REVIEW.md](FINAL_HARDWARE_REVIEW.md) để lấy trạng thái gia công và cấu hình C117 hiện hành.

**READY FOR REVIEW.** PCB và schematic đã đồng bộ. Các vị trí được xác nhận theo ảnh đã cập nhật. Các tụ MLCC mới cần xác nhận điện dung hiệu dụng và đo nguồn trên mẫu.

## Kết quả kiểm tra

| Kiểm tra bằng KiCad 10.0.5 | Trước đợt xác nhận | Sau đợt xác nhận |
| --- | ---: | ---: |
| Lỗi ERC | 0 | 0 |
| Cảnh báo ERC | 0 | 0 |
| Lỗi DRC | 0 | 0 |
| Kết nối hở | 0 | 0 |
| Sai khác schematic–PCB | 0 | 0 |
| Cảnh báo DRC | 31 | 32 |

Cảnh báo cuối gồm 32 mục. lib_footprint_mismatch × 1, text_thickness × 22, text_height × 6, silk_overlap × 3. Cảnh báo mới sau đợt này gồm silk_overlap (Value field of TP604 (PUMP_I_FILT), Reference field of C610). [DRC sau](verification/DRC_routing.json) · [ERC sau](verification/ERC.txt)

Đối chiếu 451 nút schematic với bản trước. Chỉ có ba tên rail đổi từ 4V9 sang 4V8. Pinout J501 giữ 1 = 3V3, 2 = GND, 3 = SDA, 4 = SCL. Đầu cắm dời từ (94,0; 51,0) đến (94,0; 70,4) mm. Các đường nối gần J501, C117 và đoạn ALARM_EN gần đầu nối đã chỉnh cục bộ. [Netlist sau](verification/NETLIST.xml)

### Nguồn và tụ

| Khối | Kết quả rà soát | Cần xác nhận trên mẫu |
| --- | --- | --- |
| U101, TPS54302DDCR | R103 49,9 Ω mắc nối tiếp R104 trong nhánh DC trên. C106 mắc song song với R104. Với R104 102 kΩ và R105 11,3 kΩ, ra danh định **5,978 V**. | Xung nạp, mức thấp nhất tại J401 khi LTE phát và biên điện áp đúng carrier. |
| U103, TLV62569DBVR | Nguồn 3,318 V danh định. C115 10 µF / 25 V X5R 0805, pad đồng có phương án hàn tay 1210. C117 Samsung 22 µF / 25 V 0805, khoảng 14 µF điển hình ở 3,318 V theo đường cong xấp xỉ trong ảnh. | Kiểm Ceff C115 ở 4,764 V. Đo khởi động, sụt áp ESP32 khi phát và đáp ứng tải. Giá trị 14 µF là điển hình. |
| U104, TPS54302DDCR | R108 100 kΩ ±1%, R109 14,3 kΩ ±1%. VFB danh định 0,596 V cho **4,764 V**. Dải DC theo VFB 0,581–0,611 V và dung sai R là **4,563–4,970 V** tại điều kiện đo VFB của TI. | Biên DC trên so với 5 V khoảng 30 mV. Đo đỉnh lúc khởi động và lúc nhả tải tại J601/J602. |
| C103/C119 và C102/C104 | Giữ Murata RDEC71H226MWK1H03B 22 µF / 50 V X7S xuyên lỗ pitch 5 mm và tụ 100 nF / 50 V sát VIN. Đồ thị Murata cho khoảng 18 µF điển hình ở 15 V. | Hàn chân ngắn, đo gợn đầu vào, nhiệt và sụt áp khi tải đồng thời. |
| C107/C108 và C121/C122 | CCTC TCC1206X5R226M250HT, 22 µF / 25 V X5R ±20%, hai tụ trên mỗi buck. Pad đồng giữ hình học 1210. Hai cửa sổ kem hàn độc lập theo 1206. | Thiếu đường cong DC bias của đúng mã CCTC. Đo đáp ứng ở 5,978 V và 4,764 V. Có thể tháo 1206 và hàn một tụ 1210 phù hợp trên cùng pad. |
| Nhóm 0402 100 nF / 16 V | C105/C120 nằm giữa BOOT và SW. TI yêu cầu 0,1 µF tại cặp này, chênh áp tuyệt đối BOOT–SW tối đa 7 V. Các tụ còn lại ở USB VBUS, 6 V LTE, 3,3 V hoặc các nhánh phụ trợ dưới mức 16 V theo thiết kế. | Giữ vòng BOOT ngắn và kiểm đỉnh rung. Đối chiếu mã và công nghệ lắp 0402. |
| C202, C402, C407 | C202 và C402 giữ vai trò dự trữ ở 3,3 V và LTE VCC. C407 2,2 µF / 50 V X7R giữ footprint 0805. TLV704 cần Ceff ít nhất 0,47 µF tại OUT. C406 là tụ VIN cục bộ đã đổi 1206. | Lấy đường cong tụ đúng mã. Xác nhận C407 ở 3,3 V, C202/C402 ở điện áp vận hành, rồi đo tải bật/tắt. C202/C402 được ghi là hàng đã có trong BOM mua, cần đọc đúng nhãn lô. |
| R610, U603, R613 và C610 | R610 0,100 Ω, gain INA180A1 là 20 V/V, ra **2 V/A** danh định. Pad 2 R610 đi IN+ U603, pad 1 đi IN−. Hai đường Kelvin giữ hình học. R613 10 kΩ và C610 10 µF danh định cho khoảng 100 ms. | Dùng Ceff tại điện áp ADC để xác định hằng số lọc thực. Đo RAW/FILT và dòng chuẩn 100–200 mA rồi kiểm khởi động bơm. |

[TPS54302, bảng VFB và thiết kế tụ](https://www.ti.com/lit/ds/symlink/tps54302.pdf) · [TLV62569, Bảng 4 và ví dụ](https://www.ti.com/lit/ds/symlink/tlv62569.pdf) · [TLV704, điều kiện COUT](https://www.ti.com/lit/ds/symlink/tlv704.pdf) · [Murata RDE](https://www.farnell.com/datasheets/2722841.pdf) · [INA180](https://www.ti.com/lit/ds/symlink/ina180.pdf)

### Pinout và footprint

- **U201.** Datasheet Espressif Bảng 1-2 và Hình 11-2 cho bản 1U-N16R8. Giữ 40 chân ngoài, pad GND 41 và khoảng thao tác đầu anten. Flash 16 MB Quad SPI, PSRAM 8 MB Octal SPI. GPIO35–37 giữ NC. Mô hình 3D 1U đang thiếu trong bộ KiCad cài tại máy. [Datasheet Espressif](https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf)
- **U101/U104.** Pin 1 GND, 2 SW, 3 VIN, 4 FB, 5 EN, 6 BOOT khớp package DDC. Pad Pharma dài 1,325 × 0,60 mm, pitch 0,95 mm, khoảng hai hàng 2,275 mm. TI minh họa 1,10 × 0,60 mm và 2,70 mm. Cả hai bao phủ vùng chân hàn theo bản vẽ DDC, footprint hiện tại có biên toe nhỏ hơn bản tham chiếu TI. Đối chiếu stencil và mối hàn chân ngoài khi lắp mẫu. [Bản vẽ DDC0006A của TI](https://www.ti.com/lit/ds/symlink/tps54302.pdf)
- **J301 và U301.** HRO cũ giữ CC1 và CC2, 2 Rd riêng 5,11 kΩ ±1%, D+ và D− của hai chiều cắm cùng net, SBU NC và shield GND. USBLC6-2SC6 khớp chân 1/6 I/O1, 3/4 I/O2, 2 GND và 5 VBUS. Giữ đường ESD. Số tiếp điểm danh định 16 của USB4105 chưa xác định được pad của OEM SP000393. [USBLC6-2](https://www.st.com/resource/en/datasheet/usblc6-2.pdf) · [GCT USB4105](https://gct.co/connector/usb4105)
- **J401 và U401/U404.** Đầu bo pin 1 VCC, 2 GND, 3 carrier TX, 4 carrier RX. SN74LVC1G17DBVR đúng pin NC/A/GND/Y/VCC và hỗ trợ Ioff. Kiểm mức TX/RX 3,3 V theo carrier, thứ tự RX/TX và GND dây theo nhãn thực. [TI SN74LVC1G17](https://www.ti.com/lit/ds/symlink/sn74lvc1g17.pdf)
- **J110–J113, J601/J602 và J501.** Đầu XH pitch 2,50 mm. J110–J113 giữ DNP, pin 1 dương và pin 2 GND. J601 pin 1 dương và pin 2 âm đóng cắt. J602 pin 1 dương, 2 NC, 3 âm đóng cắt. J501 là JST B4B-XH-A(LF)(SN), 1 = 3V3, 2 = GND, 3 = SDA, 4 = SCL. Đối chiếu hướng cắm dây và khoảng hở hộp tại vị trí mới. [JST XH](https://www.jst.com/wp-content/uploads/2021/01/eXH.pdf)
- **J502–J504 và D501–D503.** Giữ PH-2 pitch 2,0 mm và mạch 2EOL ngoài bo. Nexperia và UMW đều TVS hai chiều SOD323, VRWM 3,3 V. Nexperia ghi dòng rò tối đa 2 µA ở 3,3 V và 25 °C. UMW ghi 1 µA ở 3,0 V và 25 °C, clamp 24 V tại 20 A (8/20 µs). Điều kiện khác nhau nên giữ Nexperia trong BOM kỹ thuật. Nếu dùng UMW, kiểm ngưỡng ADC của cả bốn trạng thái phao/dây và quá độ trên cáp. [Nexperia](https://assets.nexperia.com/documents/data-sheet/PESD3V3L1BA.pdf) · [UMW](https://www.umw-ic.com/static/pdf/6964431f0b145d19da5fac648c9b699f.pdf)
- **Q301/Q302/Q402, Q401 và Q601/Q604.** Q301, Q302/Q402, Q601/Q604 giữ footprint SOT-23 G1/S2/D3. Q401 AO4407A giữ S1–3, G4, D5–8. BSS84 trong thiết kế giữ nguyên cho tới khi đối chiếu datasheet và marking LBSS84LT1G của lô mua. [Nexperia BSS84](https://assets.nexperia.com/documents/data-sheet/BSS84.pdf) · [AOS AO4407A](https://www.aosmd.com/sites/default/files/res/datasheets/AO4407A.pdf)
- **SW201/SW202.** Giữ phân cặp pad 1–1 và 2–2. Đo nút RESET 6×6×21 mm và khoảng hở hộp. Nút BOOT đã mua, đối chiếu chân thực.
- **JP101–JP104 và JP401/402/403/601/602.** Giữ selector ONBOARD/EXT, shunt mặc định 1–2. Dùng đúng shunt/header ≥3 A cho selector. Các jumper LTE, bơm và còi vẫn ở OPEN lúc thử ban đầu. C603 và R204 giữ DNP.

### Cần xác nhận trước khi đặt hoặc đổi linh kiện

| Reference | Cần có |
| --- | --- |
| C101, C601 | Pitch 2,50 mm đã xác nhận. C101 giữ 100 µF / 35 V. C601 lắp chính SAMWHA 100 µF / 25 V. Cần đối chiếu series, cực tính, ESR và dòng ripple của lô. |
| C107/C108/C121/C122, C115, C117 | Dùng đúng trị số và mã mới. Rà DC bias và thử tải. C117 dùng CL21A226MAYNNNE 25 V thay cho ứng viên SP000309. |
| J501 | Mua đúng B4B-XH-A(LF)(SN) pitch 2,50 mm. Xác nhận đầu dây đối ứng và không gian cắm bên trong hộp. J101 và J301 dùng đúng loại đã xác nhận. |
| L101/L104, L103 | Hai cuộn 8D43-100 10 µH và cuộn 2R2 2,2 µH có footprint riêng. Hồ sơ 8D43 ghi Isat 4,0 A, dòng tăng nhiệt 3,5 A, DCR tối đa 36 mΩ. Với 2R2 cần đúng lô, vì mô tả gian hàng 8 A và 16 A khác điều kiện hoặc khác linh kiện. Giữ footprint đã đối chiếu và đo kích thước chân thực. |
| F101/F401/F601 | Giữ T2 A, T2 A, T500 mA chậm 5×20 mm. Cần hai kẹp cho mỗi cầu chì và mã cầu chì có DC interrupt rating, đồ thị thời gian–dòng. Chọn cuối theo xung LTE và bơm đo được, đặc biệt sụt áp F601 lúc khởi động. |

### Thử trên mẫu

1. Mở các jumper LTE, bơm và còi. Đo VIN_PROT, +6V, +4V8 và +3V3 trước khi nối tải.
2. Kiểm điện áp đỉnh tại bơm/còi, sụt áp và gợn khi bật PWM, LTE phát và hai nhánh chạy đồng thời. Theo dõi quá độ bằng oscilloscope.
3. Thử USB cả hai chiều, RESET/BOOT, LED xanh dương với R212 1 kΩ, SHT30 và ba đường phao. Đo độ dốc INA180 và lọc RC với dòng chuẩn. Giữ thử nghiệm chập/kẹt ngắn và có giới hạn dòng.

Dự án hiện có các tệp KiCad và tài liệu phần cứng. Chưa thấy mã nguồn, cấu hình hoặc hệ thống build firmware. Khi chuyển sang ESP-IDF, đặt flash 16 MB Quad SPI và PSRAM Octal 8 MB, giữ partition/OTA/NVS hiện có nếu phát triển tiếp từ dự án firmware khác.

Các kết quả trên là kiểm tra thiết kế. Phần cơ khí lô hàng, Ceff và đo tải còn chờ mẫu thực. Trạng thái xuất Gerber đang chờ duyệt.

[Thông số Samsung C117](https://product.samsungsem.com/mlcc/CL21A226MAYNNN.do) · [Ứng viên CCTC 1206](https://linhkienthuduc.com/san-pham/tu-ceramic-22uf-%C2%B120-25v-x5r-1206/)
