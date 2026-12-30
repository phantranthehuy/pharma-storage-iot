# Nhật ký cập nhật BOM R12

## Thay C117 do linh kiện cũ hết hàng

C117 chuyển từ Samsung 0805 sang CCTC TCC1206X5R226M250HT 1206. Giữ trị số danh định, vị trí tâm và kết nối. Bỏ hai đoạn đồng nối vào tâm pad 0805. Các đường đồng hiện có nối đúng tâm pad 1206. [BOM gom nhóm](BOM_R12_LITE_GROUPED_UPDATED.csv)

## Sửa cơ khí USB-C sau rà soát cuối

Dời J301 về mép bo 1,13 mm và cập nhật pad, lỗ định vị, rãnh mạ theo Hroparts 08/12/2020. Đã kiểm lại ERC, DRC và netlist. [Kết quả cuối](FINAL_HARDWARE_REVIEW.md)

## Rà soát phần cứng cuối

Cấu hình điện và PCB không đổi so với đợt xác nhận bằng ảnh. BOM mới bổ sung nguồn mua R109 và J501, ghi rõ điều kiện J301 và tách danh sách phụ kiện. [Bảng so sánh theo reference](verification/FINAL_REFERENCE_DIFF.csv) · [Rà soát phần cứng cuối](FINAL_HARDWARE_REVIEW.md)

## Chốt linh kiện theo ảnh

| Reference | Thông số đã áp dụng | Cấu hình lắp |
| --- | --- | --- |
| C101 | 100 µF / 35 V | Giữ tụ xuyên lỗ Ø6,3 mm, pitch 2,50 mm đã xác nhận. |
| C601 | SAMWHA 100 µF / 25 V | Lựa chọn chính. Giữ tụ xuyên lỗ Ø6,3 mm, pitch 2,50 mm. |
| C107, C108, C121, C122 | CCTC TCC1206X5R226M250HT, 22 µF / 25 V X5R ±20% | Lắp chính 1206, cùng một cặp pad nhận tụ 1210 thay thế bằng hàn tay. |
| C115 | 10 µF / 25 V X5R 0805, SKU SP26010921 | Pad đồng ghép hỗ trợ 0805 và 1210. Cửa sổ kem hàn theo 0805. |
| C117 | Samsung CL21A226MAYNNNE, 22 µF / 25 V X5R ±20% | 0805. Dùng đường dẫn đúng part, bỏ đường dẫn SP000309. |
| R108, R109 | 100 kΩ ±1% / 0603 và 14,3 kΩ ±1% / 0402 | U104 về 4,764 V danh định. Định danh rail trở lại +4V8. |
| J501 | JST B4B-XH-A(LF)(SN) | XH 4 chân pitch 2,50 mm. Dời xuống 19,4 mm trên cùng cạnh phải. Giữ 3V3, GND, SDA, SCL. |
| J101, J301 | DC5525 và USB-C HRO hiện tại | Giữ nguyên footprint, vị trí và kết nối. |

Cửa sổ kem hàn của footprint ghép dành cho cỡ lắp chính. Khi thử tụ 1210, tháo tụ đang lắp và hàn một tụ thay vào cùng vị trí.

# Đợt đối chiếu trước khi có xác nhận bằng ảnh

Đối chiếu cả 162 reference từ bảng mua hàng với schematic, PCB và BOM thiết kế. Bảng sau dùng thông số đã thấy trong project làm cột trước. Cột sau ghi cấu hình thực tế của file KiCad sau cập nhật. HOLD giữ cấu hình hiện hành cho tới khi xác nhận được ứng viên.

| Reference | Dòng Excel | Trạng thái | Giá trị trước → sau | Footprint trước → sau | Lý do |
| --- | ---: | --- | --- | --- | --- |
| C101 | 2 | HOLD | `100uF / 35V` | `Capacitor_THT:CP_Radial_D6.3mm_P2.50mm` | PCB hiện đã có pad 2,50 mm, Ø6,3 mm. Cần pitch, đường kính chân và đúng mã lô. Ứng viên: 100 µF / 35 V, Ø6,3 × 12 mm |
| C105 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C106 | 6 | Cập nhật | `75pF C0G` → `75pF / 50V C0G` | `Pharma:C_0805_2012Metric` → `Pharma:C_0603_1608Metric` | Tụ feed-forward 75 pF C0G/NP0, 50 V, 0603. |
| C107 | 7 | HOLD | `22uF / 16V X7R` | `Pharma:C_1210_3225Metric` | Thiếu MPN/cây đặc tuyến DC bias, ESR và đáp ứng tải của hai buck. Giữ hai tụ 1210 trên mỗi rail. Ứng viên: 22 µF / 25 V X5R 1206 |
| C108 | 7 | HOLD | `22uF / 16V X7R` | `Pharma:C_1210_3225Metric` | Thiếu MPN/cây đặc tuyến DC bias, ESR và đáp ứng tải của hai buck. Giữ hai tụ 1210 trên mỗi rail. Ứng viên: 22 µF / 25 V X5R 1206 |
| C115 | 8 | HOLD | `10uF / 16V X7R` | `Pharma:C_1210_3225Metric` | Thiếu MPN và Ceff ở 4,95 V để xác nhận tụ đầu vào U103. Ứng viên: 10 µF / 25 V X5R 0805 |
| C117 | 9 | HOLD | `22uF / 10V X7R` | `Pharma:C_1210_3225Metric` | Điện áp trong link 6,3 V và BOM cũ 10 V khác nhau. Cần MPN và Ceff ở 3,3 V để xác nhận COUT U103. Ứng viên: 22 µF X5R 0805 |
| C118 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C120 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C121 | 7 | HOLD | `22uF / 16V X7R` | `Pharma:C_1210_3225Metric` | Thiếu MPN/cây đặc tuyến DC bias, ESR và đáp ứng tải của hai buck. Giữ hai tụ 1210 trên mỗi rail. Ứng viên: 22 µF / 25 V X5R 1206 |
| C122 | 7 | HOLD | `22uF / 16V X7R` | `Pharma:C_1210_3225Metric` | Thiếu MPN/cây đặc tuyến DC bias, ESR và đáp ứng tải của hai buck. Giữ hai tụ 1210 trên mỗi rail. Ứng viên: 22 µF / 25 V X5R 1206 |
| C123 | 6 | Cập nhật | `75pF C0G` → `75pF / 50V C0G` | `Pharma:C_0805_2012Metric` → `Pharma:C_0603_1608Metric` | Tụ feed-forward 75 pF C0G/NP0, 50 V, 0603. |
| C202 | 11 | Cập nhật có điều kiện | `10uF / 16V X7R` → `10uF / 25V X5R` | `Pharma:C_0805_2012Metric` | Tụ dự trữ giữ 0805. Cần MPN và DC bias tại 3,3 V. Kiểm marking hoặc nhãn lô đang có. |
| C203 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C301 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C302 | 12 | Cập nhật | `10nF / 16V` → `10nF / 50V` | `Pharma:C_0805_2012Metric` | Tăng định mức áp, giữ 10 nF, package và mạng USB VBUS sense. |
| C402 | 14 | Cập nhật có điều kiện | `10uF / 10V X7R` → `10uF / 25V X5R` | `Pharma:C_0805_2012Metric` | Giữ 0805 và tụ bulk C401. Cần xác nhận Ceff tại 6 V. Kiểm marking hoặc nhãn lô đang có. |
| C403 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C404 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C405 | 15 | Cập nhật | `1uF / 16V X7R` → `1uF / 100V X7R` | `Pharma:C_0805_2012Metric` → `Pharma:C_1206_3216Metric` | Tăng định mức áp và đổi footprint 1206. C406 là tụ VIN cục bộ của U403. |
| C406 | 15 | Cập nhật | `1uF / 16V X7R` → `1uF / 100V X7R` | `Pharma:C_0805_2012Metric` → `Pharma:C_1206_3216Metric` | Tăng định mức áp và đổi footprint 1206. C406 là tụ VIN cục bộ của U403. |
| C407 | 16 | Cập nhật có điều kiện | `2u2 / 10V X7R` → `2.2uF / 50V X7R` | `Pharma:C_0805_2012Metric` | Giữ 0805. Chỉ duyệt mã mua có Ceff ≥0,47 µF ở 3,3 V. |
| C408 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C409 | 17 | Cập nhật | `100nF / 25V X7R` → `100nF / 50V X7R` | `Pharma:C_0805_2012Metric` | Đổi cấp áp lên 50 V. Giữ RC gate LTE. |
| C501 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C503 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C504 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C505 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C601 | 18 | HOLD | `100uF / 10V` | `Capacitor_THT:CP_Radial_D6.3mm_P2.50mm` | PCB hiện đã có pad 2,50 mm. Chờ series Samwha, pitch, đường kính chân, ESR/ripple. Giữ cấu hình 10 V đang thiết kế. Ứng viên: 100 µF / 25 V, Ø6,3 × 11 mm |
| C602 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C604 | 20 | Cập nhật có điều kiện | `10uF / 10V` → `10uF / 25V X5R` | `Pharma:C_0805_2012Metric` | Giữ 0805 và 10 µF danh định. Kiểm Ceff ở rail bơm. Kiểm marking hoặc nhãn lô đang có. |
| C605 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C608 | 5 | Cập nhật | `100nF / 16V` | `Pharma:C_0805_2012Metric` → `Pharma:C_0402_1005Metric` | Đổi đúng nhóm 100 nF / 16 V sang 0402. Duy trì vị trí linh kiện và đấu nối. |
| C610 | 20 | Cập nhật có điều kiện | `10uF / 10V` → `10uF / 25V X5R` | `Pharma:C_0805_2012Metric` | Giữ lọc 100 ms danh định với R613 10 kΩ. Cần đo đáp ứng thực. Kiểm marking hoặc nhãn lô đang có. |
| D201 | 23 | Xác nhận | `GREEN` | `Pharma:LED_0805_2012Metric` | Xác nhận LED xanh lá. Giữ Value GREEN và cực tính. |
| D202 | 24 | Cập nhật | `POWER LED` → `POWER LED / BLUE` | `Pharma:LED_0805_2012Metric` | Đổi mô tả màu sang xanh dương. Giữ 0805, phân cực và R212. |
| J101 | 32 | HOLD | `DC 15V 5.5x2.5` | `Pharma:SameSky_PJ-102B_5525_RA` | Adapter đã chọn 5,5 × 2,5 mm. Giữ PCB DC5525. Cần jack đúng kích thước, vị trí chân switch và ≥2 A DC. Ứng viên: Jack DC5521 |
| J112 | 35 | Cập nhật | `EXT 4V8 IN` → `EXT 4V9 IN` | `Pharma:JST_XH_B2B-XH-A_1x02_P2.50mm_Vertical` | Đổi nhãn rail cấp ngoài 4V8 thành 4V9. Giữ chân và DNP. Kiểm marking hoặc nhãn lô đang có. |
| J301 | 37 | HOLD | `USB-C USB2.0` | `Pharma:USB_C_Receptacle_HRO_TYPE-C-31-M-12` | Chưa có bản vẽ pad, shield, chốt/lỗ và setback đúng mã OEM. Giữ HRO TYPE-C-31-M-12. Ứng viên: USB-C 16 tiếp điểm OEM SP000393 |
| J501 | 39 | HOLD | `SHT30_CABLE` | `Pharma:PinHeader_1x04_P2.54mm_Vertical` | Link ghi 2,54 mm. Giữ header 2,54 mm hiện tại đến khi xác nhận mã XH, pitch và dây 1=3V3, 2=GND, 3=SDA, 4=SCL. Ứng viên: JST XH 4 chân B4B-XH-A(LF)(SN), pitch 2,50 mm |
| JP103 | 49 | Cập nhật | `4V8 SEL ONBOARD / EXT` → `4V9 SEL ONBOARD / EXT` | `Pharma:PinHeader_1x03_P2.54mm_Vertical` | Đổi nhãn 4V8 thành 4V9. Giữ cách chọn nguồn 1–2 hoặc 2–3. Kiểm marking hoặc nhãn lô đang có. |
| R102 | 63 | Cập nhật | `105k 1%` | `Pharma:R_0603_1608Metric` → `Pharma:R_0805_2012Metric` | Giữ 105 kΩ ±1% cho EN. Đổi footprint 0805. |
| R104 | 65 | Cập nhật | `102k 0.1%` → `102k 1%` | `Pharma:R_0603_1608Metric` → `Pharma:R_0805_2012Metric` | Đổi dung sai và footprint. Cấu trúc phản hồi U101 giữ nguyên. |
| R105 | 66 | Cập nhật | `11k3 0.1%` → `11k3 1%` | `Pharma:R_0603_1608Metric` → `Pharma:R_0402_1005Metric` | Đổi dung sai và footprint theo yêu cầu. Dùng lắp ráp phù hợp 0402. |
| R106 | 67 | Cập nhật | `45k3 0.1%` → `45k3 1%` | `Pharma:R_0603_1608Metric` | Chỉ đổi dung sai của nhánh FB U103. |
| R107 | 68 | Cập nhật | `10k 0.1%` → `10k 1%` | `Pharma:R_0603_1608Metric` | Chỉ đổi dung sai của nhánh FB U103. |
| R108 | 69 | Cập nhật | `100k 0.1%` → `100k 1%` | `Pharma:R_0603_1608Metric` | Đổi dung sai của nhánh FB U104. |
| R109 | 70 | Cập nhật có điều kiện | `14k2 0.1%` → `13k7 0.1%` | `Pharma:R_0603_1608Metric` → `Pharma:R_0402_1005Metric` | Đổi nguồn U104 sang +4V9. Dung sai ±0,1% chưa được link shop xác nhận. |
| R111 | 63 | Cập nhật | `105k 1%` | `Pharma:R_0603_1608Metric` → `Pharma:R_0805_2012Metric` | Giữ 105 kΩ ±1% cho EN. Đổi footprint 0805. |
| R301 | 74 | Cập nhật | `5k1 1%` → `5k11 1%` | `Pharma:R_0603_1608Metric` | Dùng 5,11 kΩ ±1%, giữ hai điện trở Rd riêng cho CC1/CC2. |
| R302 | 74 | Cập nhật | `5k1 1%` → `5k11 1%` | `Pharma:R_0603_1608Metric` | Dùng 5,11 kΩ ±1%, giữ hai điện trở Rd riêng cho CC1/CC2. |
| TP107 | 90 | Cập nhật | `+4V8` → `+4V9` | `Pharma:TestPoint_Pad_D1.5mm` | Đổi nhãn điểm đo +4V8 thành +4V9. |
| U201 | 102 | Cập nhật | `ESP32-S3-WROOM-1U-N8R8` → `ESP32-S3-WROOM-1U-N16R8` | `Pharma:ESP32-S3-WROOM-1U` | Note chọn N16R8 và link ghi đúng bản 1U. Cùng land pattern của 1U-N8R8, giữ 41 chân và anten rời. |


## Các tệp cập nhật

- Schematic gốc cùng các trang 01, 02, 03, 04 và 06. Trang 05 chỉ thay đổi footprint tụ điện và giữ nguyên dây phao 2EOL.
- PCB với các nối pad cục bộ. Dời C405, C406, C605, R104 và R111 để đủ khoảng hở. Dời một phần ngắn đường nhận UART quanh C406 trên cùng mặt đồng. Giữ nguyên các tuyến USB, đường công suất chính tới R610, via và hai lớp đồng.
- Thư viện symbol Pharma có thêm biến thể U201. Các land pattern bị thay đổi lấy từ KiCad và dùng quy ước thư viện Pharma. Mô hình STEP KiCad của các footprint mới có sẵn tại máy thiết kế.
- BOM theo reference, BOM gom nhóm có trạng thái xác nhận, PDF schematic, ERC, DRC, netlist và hồ sơ đối chiếu chân.
