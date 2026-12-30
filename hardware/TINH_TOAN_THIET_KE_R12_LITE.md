# Tính toán thiết kế hệ thống Pharma Storage IoT R12 Lite

Tài liệu trình bày các phép tính cho phương án phần cứng R12 Lite, bộ hồ sơ PCB ngày 26/11/2026. Công thức có thể đưa vào báo cáo đồ án, kèm thông số và giới hạn sử dụng. Thông số linh kiện được đối chiếu với sơ đồ, BOM và tài liệu nhà sản xuất trong mục Tài liệu tham khảo.

**Trạng thái kết quả:** Các giá trị dưới đây là tính toán lý thuyết hoặc ví dụ theo giả thiết, không phải số đo trên PCB. Điện áp thực còn phụ thuộc linh kiện, tổn hao, nhiệt độ và tải. Không thay các kết quả này bằng số liệu thực nghiệm khi chưa đo.

## 1. Thông số đầu vào và cấu trúc nguồn

Hệ thống dùng adapter DC 15 V, tạo ba đường nguồn bằng bộ biến đổi hạ áp (buck): nguồn khoảng 6 V cho nhánh LTE, nguồn khoảng 4,8 V cho bơm và còi, và nguồn 3,3 V cho ESP32 cùng cảm biến. Hai bộ buck 6 V và 4,8 V nhận điện từ đường `VIN_PROT`; bộ 3,3 V lấy đầu vào từ đường 4,8 V. Mức VIN_PROT thực tế nhỏ hơn điện áp tại adapter do sụt áp trên đường bảo vệ. [1], [2]

| Đại lượng | Giá trị dùng tính | Ghi chú |
|---|---:|---|
| Điện áp adapter | 15 V DC | Nguồn thiết kế, tâm dương |
| U101, U104 | TPS54302 | VFB điển hình 0,596 V; fSW điển hình 400 kHz [3] |
| U103 | TLV62569 | VFB điển hình 0,600 V; fSW điển hình 1,5 MHz [4] |
| L101, L104 | 10 µH | Các cuộn cảm của nguồn 6 V, 4,8 V |
| L103 | 2,2 µH | Cuộn cảm nguồn 3,3 V |
| R610 | 0,100 Ω ±1%, 2 W | Điện trở shunt đo dòng bơm [1] |
| U603 | INA180A1, hệ số khuếch đại 20 V/V | Cảm biến dòng nhánh bơm [5] |

## 2. Điện áp đầu ra của ba bộ nguồn

### 2.1. Công thức

Với điện trở trên \(R_\text{trên}\), điện trở dưới \(R_\text{dưới}\) và điện áp tham chiếu hồi tiếp \(V_\text{FB}\), bỏ qua dòng đi vào chân FB:

\[
V_\text{out}=V_\text{FB}\left(1+\frac{R_\text{trên}}{R_\text{dưới}}\right)
\]

Khi xét đồng thời sai số điện trở ±1% và giới hạn VFB, trường hợp biên độc lập bất lợi nhất là:

\[
V_\text{min}=V_{\text{FB,min}}\left(1+\frac{0{,}99R_\text{trên}}{1{,}01R_\text{dưới}}\right),\qquad
V_\text{max}=V_{\text{FB,max}}\left(1+\frac{1{,}01R_\text{trên}}{0{,}99R_\text{dưới}}\right)
\]

Các biên này không gồm ripple, xung quá độ, sai số đo hay ảnh hưởng nhiệt độ ngoài giới hạn thông số sử dụng. Đây là tính toán worst-case, không phải phân bố xác suất. [2]–[4]

### 2.2. Nguồn LTE 6 V — U101

Ở DC, nhánh hồi tiếp trên gồm R103 = 49,9 Ω nối tiếp R104 = 102 kΩ, nhánh dưới là R105 = 11,3 kΩ. Theo [3], dùng VFB điển hình 0,596 V; VFB min/max lần lượt 0,581/0,611 V tại điều kiện kiểm tra VIN = 12 V.

\[
R_\text{trên}=102\,000+49{,}9=102\,049{,}9\ \Omega
\]
\[
V_{6V}=0{,}596\left(1+\frac{102\,049{,}9}{11\,300}\right)\approx 5{,}978\text{ V}
\]

Với tất cả điện trở ±1%, khoảng DC tính được **5,724–6,240 V**. Giá trị này là điện áp nguồn trên bo; điện áp tại carrier còn chịu sụt qua cầu chì, khóa nguồn, jumper và dây. Mức VIN = 12 V là điều kiện công bố đặc tính VFB của IC, không phải kết quả đo tại 15 V.

### 2.3. Nguồn bơm 4,8 V — U104

R108 = 100 kΩ, R109 = 14,3 kΩ, VFB điển hình = 0,596 V. [1], [3]

\[
V_{4V8}=0{,}596\left(1+\frac{100}{14{,}3}\right)\approx4{,}764\text{ V}
\]

Với điện trở ±1% và cùng giới hạn VFB, dải DC tính toán là **4,563–4,970 V**. Nếu giới hạn trên của bơm thực là 5,000 V, phần chênh ở biên DC chỉ:

\[
\Delta V=5{,}000-4{,}970\approx0{,}030\text{ V}=30\text{ mV}
\]

Khoảng 30 mV không bao gồm xung quá độ hoặc sai số đo. Theo quy trình kiểm tra, cần đo đỉnh TP607 và điện áp vi sai tại J601 bằng tải giả trước khi gắn bơm; đỉnh cộng sai số đo phải nằm trong giới hạn của bơm. [2], [12]

### 2.4. Nguồn vi điều khiển 3,3 V — U103

R106 = 45,3 kΩ, R107 = 10 kΩ, VFB điển hình = 0,600 V. Với VFB = 0,588–0,612 V và điện trở ±1%: [2], [4]

\[
V_{3V3}=0{,}600\left(1+\frac{45{,}3}{10}\right)=3{,}318\text{ V}
\]

Khoảng điện áp DC tính toán là **3,199–3,440 V**. Giá trị này cần đối chiếu với giới hạn của tất cả tải trên rail 3,3 V, kể cả điện áp tức thời khi khởi động và thay đổi tải.

## 3. Ước lượng gợn dòng cuộn cảm

Với buck lý tưởng chạy liên tục (CCM), dòng cuộn cảm có dạng gần tam giác. Dùng điện áp đầu vào danh định để ước lượng hệ số đóng cắt và biên độ gợn đỉnh–đỉnh:

\[
D\approx\frac{V_\text{out}}{V_\text{in}},\qquad
\Delta I_L\approx\frac{V_\text{out}(1-D)}{L f_\text{SW}},\qquad
I_{L,\text{đỉnh}}\approx I_\text{out}+\frac{\Delta I_L}{2}
\]

Bảng sau dùng **VIN = 15 V giả định tại đầu vào hai buck U101/U104**, 4,764 V cho đầu vào U103, tần số điển hình và giá trị L danh định. Thực tế VIN_PROT có sụt áp; L giảm theo dòng và nhiệt; ở tải nhẹ buck có thể không còn CCM. Vì vậy đây là phép tính sàng lọc, không phải dòng đỉnh cực đại bảo đảm. [3], [4]

| Khối | D xấp xỉ | Gợn dòng ΔIL đỉnh–đỉnh | Dòng đỉnh với tải ví dụ |
|---|---:|---:|---|
| U101, 6 V, L101 = 10 µH, 400 kHz | 39,9% | 0,899 A | Iout + 0,449 A |
| U104, 4,8 V, L104 = 10 µH, 400 kHz | 31,8% | 0,813 A | Iout + 0,406 A |
| U103, 3,3 V, L103 = 2,2 µH, 1,5 MHz | 69,6% | 0,305 A | Iout + 0,153 A |

Ví dụ **giả định** tải 3,3 V bằng 2 A thì đỉnh dòng L103 xấp xỉ 2,153 A. Điều này không xác nhận L103 chịu được tải đó: cần so Isat với dòng đỉnh trong điều kiện xấu nhất, và Irms với dòng hiệu dụng cùng khả năng tản nhiệt của đúng mã. Với sóng tam giác CCM, \(I_{L,\mathrm{rms}}\approx\sqrt{I_\mathrm{out}^2+\Delta I_L^2/12}\). Tại ví dụ trên giá trị gần 2,002 A. [2], [4]

## 4. Tụ lọc nguồn

Mỗi đầu ra buck U101 và U104 có hai tụ 22 µF ±20% mắc song song, C107/C108 hoặc C121/C122. Ở điều kiện đo danh định của linh kiện:

\[
C_\text{danh định}=22+22=44\ \mu\text{F},\qquad
C_\text{min theo dung sai}=44(1-0{,}20)=35{,}2\ \mu\text{F}
\]

**35,2 µF chưa tính suy giảm do DC bias, nhiệt độ và lão hóa.** Do chưa có đường cong Ceff định lượng cho đúng mã trong hồ sơ, không suy ra Ceff tại 4,764 V hoặc 5,978 V từ con số này. C117 nguồn 3,3 V danh định 22 µF; điện dung hiệu dụng cũng cần xác nhận. Với U403, C407 là 2,2 µF danh định, cần bảo đảm Ceff tại điều kiện thực tế đáp ứng yêu cầu IC. [2], [3], [4], [6]

## 5. Tính đầu vào phao và điện áp ADC

Mỗi ngõ phao có điện trở kéo lên 10 kΩ trên PCB (R503, R505 hoặc R507). Mạng cuối dây có điện trở nối tiếp 2,2 kΩ và điện trở 10 kΩ song song tiếp điểm phao. Hai điện trở cuối dây đặt ngoài PCB tại phao. Với nguồn \(V_{CC}=3{,}3\) V làm giả thiết (đầu ra tính toán là 3,318 V), bỏ qua dòng vào ADC và dòng rò linh kiện bảo vệ, điện áp tĩnh được ước lượng bởi:

\[
V_\text{ADC}\approx V_{CC}\frac{R_\text{phao}}{10\,000+R_\text{phao}}
\]

| Trạng thái ở đầu phao | Điện trở tương đương | Điện áp ADC danh định |
|---|---:|---:|
| Chập hai dây | 0 Ω | 0 V |
| Ướt, tiếp điểm đóng | 2,2 kΩ | \(3,3\times2,2/(10+2,2)=0,595\) V |
| Khô, tiếp điểm mở | 12,2 kΩ | \(3,3\times12,2/(10+12,2)=1,814\) V |
| Hở dây | Hở mạch | Gần 3,3 V |

Ví dụ, với ADC lý tưởng 12 bit, dải giả định 0–3,3 V, các mã tương ứng xấp xỉ 0, 738, 2250 và 4095. **Đây chỉ là quy đổi lý tưởng để minh họa**. ESP32-S3 có suy hao ADC, giới hạn dải và sai số hiệu chuẩn phụ thuộc cấu hình; không dùng các mã này làm ngưỡng firmware cố định. Đo từng trạng thái và chọn ngưỡng có khoảng cách an toàn từ dữ liệu thực tế. [1], [2], [7]

## 6. Cảm biến dòng bơm và mạch lọc

### 6.1. Điện áp trên shunt và công suất

Theo định luật Ohm:

\[
V_\text{shunt}=I_\text{bơm}R_\text{shunt},\qquad
P_\text{shunt}=I_\text{bơm}^2R_\text{shunt}
\]

Với R610 = 0,100 Ω danh định:

| Dòng DC | Điện áp trên R610 | Công suất R610 |
|---:|---:|---:|
| 0,10 A | 10 mV | 1 mW |
| 0,20 A | 20 mV | 4 mW |
| 0,50 A | 50 mV | 25 mW |

Các giá trị này giả thiết dòng DC ổn định và nhiệt độ phù hợp. R610 có công suất danh định 2 W. Đối chiếu thêm đặc tính nhiệt, xung và điều kiện lắp của linh kiện thực tế; phép tính DC không xác nhận khả năng chịu mọi xung khởi động. [1], [8]

### 6.2. Đầu ra INA180A1

Với hệ số khuếch đại danh định \(G=20\) V/V:

\[
V_\text{OUT}\approx V_\text{offset}+G\,I\,R_\text{shunt}
=V_\text{offset}+2I
\]

Ở DC, sau trừ offset, 100 mA tương ứng **0,20 V**, 200 mA tương ứng **0,40 V**. Đây là độ dốc danh định 2 V/A, chưa tính sai số gain, offset và giới hạn swing của INA180. Khi dòng bằng 0 hoặc đầu ra gần GND, sai lệch có thể đáng kể. Đo offset và hiệu chuẩn bằng ít nhất hai mức dòng đã biết. [5]

### 6.3. Bộ lọc R613–C610

R613 = 10 kΩ, C610 = 10 µF danh định:

\[
\tau=RC=10\,000\times10\times10^{-6}=0{,}100\text{ s}
\]
\[
f_c=\frac{1}{2\pi RC}\approx1{,}59\text{ Hz},\qquad t_{10-90\%}\approx2{,}2\tau=0{,}22\text{ s}
\]

Đây là xấp xỉ lọc bậc một, giả sử nguồn kích có trở kháng thấp và tải ngõ ra lớn. Dung sai và DC bias của tụ làm thời gian thực thay đổi. Khi dùng PWM, TP604 là tín hiệu đã lọc; không suy trực tiếp dòng tức thời hoặc dòng đỉnh từ TP604. [1], [12]

## 7. Tải giả bơm và cầu chì

Chọn tải giả danh định 24 Ω, công suất tối thiểu 2 W; ví dụ tại 4,764 V DC:

\[
I_\text{tải}=\frac{4{,}764}{24}=0{,}1985\text{ A},\qquad
P_\text{tải}=\frac{4{,}764^2}{24}\approx0{,}946\text{ W}
\]

Ở 5,00 V, công suất là 1,042 W. Điện trở ≥2 W tạo biên công suất danh định, nhưng vẫn cần kiểm nhiệt độ, điều kiện làm mát và dung sai khi chạy liên tục. Với PWM, công suất trung bình phụ thuộc dạng sóng và duty thực tế.

Các cầu chì F101/F401 T2 A và F601 T500 mA là **phương án ban đầu**, chưa phải kết luận cuối. Dòng định mức không có nghĩa cầu chì sẽ đứt tức thời tại mức đó. Cần so đường cong thời gian–dòng, I²t xung, khả năng cắt DC, nhiệt, dòng khởi động và dòng vận hành. [1], [9]

Ví dụ với cầu chì F601 có điện trở nguội điển hình giả định 0,507 Ω theo một mã ứng viên [9], tại 0,20 A:

\[
\Delta V=IR=0{,}20\times0{,}507\approx0{,}101\text{ V},\qquad
P=I^2R\approx0{,}020\text{ W}
\]

Đây là ví dụ theo điện trở nguội điển hình, không đại diện mọi cầu chì và không bao gồm điện trở hai kẹp. Điện áp ở bơm cần đo thực tế.

## 8. Cân bằng công suất và chọn adapter

Công suất đầu ra của từng nhánh và dòng adapter xấp xỉ:

\[
P_{6V}=V_{6V}I_{6V},\quad P_{3V3}=V_{3V3}I_{3V3},\quad P_{4V8,\text{ngoài}}=V_{4V8}I_{4V8,\text{ngoài}}
\]
\[
I_\text{adapter}\approx\frac{P_{6V}/\eta_{6V}+\left(P_{4V8,\text{ngoài}}+P_{3V3}/\eta_{3V3}\right)/\eta_{4V8}}{V_\text{adapter}}
\]

Trong đó tải 4,8 V ngoài gồm bơm/còi; **không cộng tải 3,3 V hai lần** vì U103 đã lấy năng lượng từ 4,8 V. Hiệu suất từng cấp phải lấy theo datasheet ứng với điểm làm việc hoặc đo thực.

Ví dụ minh họa, giả sử LTE tiêu thụ 0,50 A ở 5,978 V, ESP32 và ngoại vi 0,30 A ở 3,318 V, bơm 0,20 A ở 4,764 V, cả ba hiệu suất bằng 85% và adapter 15 V. Các dòng và hiệu suất này **chỉ là giả thiết tính thử, không phải thông số đã đo**:

\[
P_\text{LTE}=2{,}989\text{ W},\quad P_{3V3}=0{,}9954\text{ W},\quad P_\text{bơm}=0{,}9528\text{ W}
\]
\[
P_\text{vào}\approx\frac{2{,}989}{0{,}85}+\frac{0{,}9528+0{,}9954/0{,}85}{0{,}85}=6{,}01\text{ W}
\]
\[
I_\text{adapter}\approx6{,}01/15=0{,}40\text{ A}
\]

Con số này không bao gồm chính xác tổn hao diode, cầu chì, khóa, dây và dòng chờ, cũng không bao gồm xung LTE hoặc khởi động bơm. Adapter 15 V / 2 A có công suất danh định 30 W, nhưng không được suy ra hệ thống đã đủ biên chỉ từ ví dụ trên. Cần đo dòng và Vmin khi LTE truyền đồng thời bơm khởi động. [1], [12]

**Jack đã mua:** sản phẩm DC5521 người dùng cung cấp ghi 5,5 × 2,1 mm và dòng danh định 1 A [10], khác cấu hình ban đầu J101 5,5 × 2,5 mm. Không coi jack 1 A đáp ứng hệ thống chỉ vì adapter ghi 2 A hoặc ví dụ tính ra 0,40 A. So dòng liên tục và xung với thông số đúng jack, kiểm sụt áp/nhiệt và phích phù hợp. Footprint bo có ba lỗ tròn Ø1,60 mm; chân dẹt theo bản vẽ người dùng cung cấp rộng 3,0–3,5 mm nên không lắp trực tiếp qua lỗ. Đấu cực phải xác minh bằng đồng hồ, với J101 pad 1 VIN, pad 2 GND, pad 3 chân công tắc không dùng. [1], [10], [11]

## 9. Điện trở kéo lên I²C

R501 và R502 mỗi điện trở 4,7 kΩ kéo SDA và SCL lên 3,3 V. Với một điện trở 4,7 kΩ duy nhất trên một đường, dòng kéo xuống ở mức thấp lý tưởng:

\[
I_\text{LOW}\approx\frac{3{,}3}{4700}=0{,}702\text{ mA}
\]

Nếu module cảm biến cũng có điện trở kéo lên, các điện trở song song làm tăng dòng kéo xuống. Ví dụ hai điện trở 4,7 kΩ song song cho \(R_\text{eq}=2{,}35\) kΩ và dòng lý tưởng khoảng 1,40 mA. Điện áp mức thấp thực không bằng 0 V và còn phụ thuộc thiết bị kéo xuống.

Với mô hình RC đơn giản và sườn 30–70%, \(t_r\approx0{,}8473R_PC_B\). Giả sử điện dung bus **100 pF**, một điện trở 4,7 kΩ cho \(t_r\approx398\) ns. Đây là ví dụ, không khẳng định điện dung thực hoặc bus đạt chuẩn tốc độ nào; đo sườn SDA/SCL với dây và module thật, rồi đối chiếu giới hạn thiết bị và tốc độ bus. [1], [13]

## 10. Đo lưu lượng bơm

Với thể tích nước \(V\) tính bằng lít thu được trong \(t\) giây:

\[
Q=\frac{60V}{t}\quad(\text{L/phút})
\]

Ví dụ 0,40 L trong 30 s cho \(Q=0,80\) L/phút. Đây là ví dụ tính, không phải số đo của bơm. Ghi chiều cao xả, chiều dài ống, điện áp tại bơm, duty PWM và số lần thử để kết quả có thể so sánh. [12]

## 11. Các phép tính bổ sung từ sơ đồ

### 11.1. Mạch lọc tại mỗi ngõ phao

Ở nhánh LOW, R503 = 10 kΩ kéo lên, R504 = 1 kΩ nối tiếp và C503 = 100 nF từ ADC xuống GND; MID và HIGH dùng cấu hình tương tự. Khi xét đáp ứng bước nhỏ sau khi phao đã ở một trạng thái xác định và giả sử nguồn 3,3 V lý tưởng, điện trở Thevenin nhìn từ tụ là:

\[
R_{th}=R_{504}+(R_{503}\parallel R_{phao}),\quad
\tau_{ADC}=R_{th}C_{503},\quad f_c=\frac{1}{2\pi\tau_{ADC}}
\]

| Trạng thái | Rphao | Rth danh định | τ danh định | fc xấp xỉ |
|---|---:|---:|---:|---:|
| Chập | 0 Ω | 1,000 kΩ | 0,100 ms | 1,59 kHz |
| Ướt | 2,2 kΩ | 2,803 kΩ | 0,280 ms | 568 Hz |
| Khô | 12,2 kΩ | 6,495 kΩ | 0,650 ms | 245 Hz |
| Hở | ∞ | 11,0 kΩ | 1,10 ms | 145 Hz |

Kết quả bỏ qua dòng rò, điện dung dây, ADC và đặc tính phi tuyến của phần bảo vệ. Đây là thời hằng điện của mạch, không phải thời gian chống rung tiếp điểm hoặc thời gian xác nhận lỗi firmware. Dòng qua R504 gần bằng 0 ở trạng thái DC nếu dòng ADC và rò được bỏ qua, nên công thức phân áp ở mục 5 vẫn áp dụng. [1], [12]

### 11.2. Dòng mạch phao và biến thiên điện áp nguồn

Tại 3,300 V, dòng qua mạng ở trạng thái ướt và khô lần lượt là:

\[
I_\text{ướt}=3{,}3/(10+2{,}2)\,\text{k}\Omega=0{,}2705\text{ mA},\qquad
I_\text{khô}=3{,}3/(10+12{,}2)\,\text{k}\Omega=0{,}1486\text{ mA}
\]

Nếu thay nguồn giả định 3,300 V bằng giá trị tính toán danh định 3,318 V, điện áp trở thành khoảng 0,598 V khi ướt và 1,823 V khi khô. Nếu chỉ xét dải nguồn 3,199–3,440 V và giữ mọi điện trở danh định, điện áp ướt là khoảng 0,577–0,620 V, khô là 1,758–1,890 V. Đây chưa phải biên tổng hợp: còn phải tính dung sai 2,2 kΩ và 10 kΩ tại phao, R503/R505/R507, dòng rò, sai số ADC và điện trở dây. Không đặt ngưỡng chính thức dựa riêng vào các biên này. [1], [7]

### 11.3. RC khởi động EN của ESP32

R201 = 10 kΩ và C201 = 1 µF cho thời hằng danh định \(\tau=10\) ms. Với giả thiết nguồn 3,3 V lên tức thời, đầu EN ban đầu bằng 0 V, dòng rò và ngõ vào EN bỏ qua:

\[
V_{EN}(t)=V_{3V3}(1-e^{-t/\tau})
\]

Ở 10 ms EN đạt khoảng 63,2% nguồn, tương ứng 2,09 V nếu nguồn 3,300 V. Ở 22 ms đạt khoảng 89,0%, tương ứng 2,94 V. Giá trị chỉ mô tả mô hình RC lý tưởng: nguồn 3,3 V lên dần, dòng rò, trạng thái nút RESET và ngưỡng EN thực đều ảnh hưởng thời điểm khởi động. Chưa thể suy ra thời gian reset bảo đảm chỉ từ τ. [1], [7]

### 11.4. Bộ chia cảm nhận USB VBUS

Sau phần khóa Q301, mạng R306 = 100 kΩ và R307 = 150 kΩ đưa tín hiệu về `USB_VBUS_SENSE`. Khi Q301 dẫn, bỏ qua sụt áp Q301 và dòng GPIO:

\[
V_\text{sense}\approx V_\text{VBUS}\frac{150}{100+150}=0{,}6V_\text{VBUS}
\]

Ví dụ VBUS = 5,00 V cho Vsense ≈ 3,00 V và dòng mạch chia ≈ 20 µA. Với R306 và R307 đều ±1%, chỉ xét sai số điện trở, hệ số chia nằm trong 0,5952–0,6048, tương ứng khoảng 2,976–3,024 V ở VBUS đúng 5,00 V. Không coi đây là biên an toàn đầy đủ; còn cần xét VBUS thực, Q301, điện áp rail 3,3 V và giới hạn GPIO/khởi động. [1], [7]

### 11.5. Năng lượng tụ và dòng nạp carrier LTE

C401 = 470 µF / 16 V danh định. Nếu tụ được nạp lý tưởng từ 0 V lên 5,978 V:

\[
E=\frac12 CV^2=\frac12(470\times10^{-6})(5{,}978)^2\approx8{,}40\text{ mJ}
\]

Điện tích tương ứng \(Q=CV\approx2{,}81\) mC. Nếu **giả sử** nạp tuyến tính trong 10 ms, dòng tụ trung bình chỉ trong khoảng nạp là \(I_{avg}=Q/\Delta t\approx0{,}281\) A. Thời gian 10 ms là ví dụ giả định; không suy ra dòng đỉnh từ giá trị trung bình. Dòng thực phụ thuộc bộ nguồn, Q401, R405/C409, ESR, dây và tải carrier. Cần đo xung nạp để đánh giá cầu chì và công tắc. [1], [9], [12]

### 11.6. Biên công suất điện trở hồi tiếp và bộ nguồn

Ở trạng thái danh định, công suất nhánh hồi tiếp tính theo dòng chuỗi \(I=V_{out}/(R_{trên}+R_{dưới})\). Các điện trở được xem lý tưởng, bỏ qua dòng FB và linh kiện song song ở DC.

| Nguồn | Dòng chia áp | Công suất điện trở trên | Công suất điện trở dưới |
|---|---:|---:|---:|
| 6 V, R103+R104 / R105 | 52,74 µA | tổng khoảng 0,284 mW | khoảng 0,0314 mW |
| 4,8 V, R108 / R109 | 41,68 µA | khoảng 0,174 mW | khoảng 0,0248 mW |
| 3,3 V, R106 / R107 | 60,0 µA | khoảng 0,163 mW | khoảng 0,0360 mW |

So sánh công suất với định mức đúng cỡ và mã điện trở thực tế, đồng thời xét điện áp làm việc và hệ số giảm công suất theo nhiệt. Giá trị ở bảng là danh định, không xác nhận điều kiện bất thường hoặc xung. [1], [3], [4]

### 11.7. Biên chọn điện trở kéo lên I²C

Giả sử yêu cầu sườn 30–70% không vượt 300 ns và điện dung bus 100 pF:

\[
R_{P,max}=\frac{t_{r,max}}{0{,}8473C_B}=\frac{300\text{ ns}}{0{,}8473\times100\text{ pF}}\approx3{,}54\text{ k}\Omega
\]

Nếu giả sử riêng cho ví dụ rằng thiết bị kéo xuống bảo đảm \(V_{OL}\le0{,}4\) V tại \(I_{OL}=3\) mA, thì \(R_{P,min}=(3{,}3-0{,}4)/3\text{ mA}\approx0{,}967\) kΩ. Khi đó 4,7 kΩ vượt ngưỡng trên của **ví dụ** 300 ns/100 pF, còn 2,35 kΩ nằm trong khoảng ví dụ. Trước khi thay linh kiện phải xác nhận tốc độ bus, điện dung, điện trở kéo lên sẵn trên module và khả năng kéo xuống của từng thiết bị. [13]

### 11.8. Mức điện áp cho phép và tính chất mẫu

TPS54302 có dải VIN hoạt động 4,5–28 V; TLV62569 là 2,5–5,5 V theo điều kiện nhà sản xuất. Tính dải DC +4V8 là 4,563–4,970 V, nằm trong dải VIN danh nghĩa của U103 khi bỏ qua quá độ. Điện áp +3V3 DC tính toán 3,199–3,440 V nằm trong dải nguồn module ESP32-S3-WROOM-1U 3,0–3,6 V; biên tới 3,6 V là khoảng 160 mV theo phép tính này. Cần xét xung quá độ, sụt dây, điều kiện datasheet và kiểm toàn bộ tải trên rail. [3], [4], [7]

## 12. Nội dung cần bổ sung sau thực nghiệm

| Thông số | Kết quả tính hoặc giả thiết | Kết quả đo cần điền |
|---|---|---|
| TP103 / TP107 / TP105 | 5,978 / 4,764 / 3,318 V danh định | … V, dụng cụ và điều kiện tải … |
| Ripple và Vmin/Vmax của ba rail | Chưa đủ dữ liệu để tính đáng tin cậy | … Vpp, … V, ảnh scope … |
| Dòng đỉnh, dòng chạy và lưu lượng bơm | Chưa có số đo | … A, … ms, … L/phút |
| VCC thấp nhất và dòng đỉnh carrier | Phụ thuộc carrier và mạng | … V, … A, … ms |
| Điện áp ADC bốn trạng thái phao | 0 / 0,595 / 1,814 / gần 3,3 V danh định | Min/max … V, mã ADC … |
| Offset và hệ số đo dòng | 2 V/A danh định sau trừ offset | … V, … V/A |
| Nhiệt, cầu chì, jack và hiệu suất | Chưa xác nhận | Điều kiện, thời gian, kết quả … |

## 13. Nhật ký rà soát và giới hạn của nguồn

- Tính lại toàn bộ số học danh định, các khoảng hồi tiếp và ví dụ công suất. Sửa mã ADC lý tưởng ở mức khô từ **2251 thành 2250** khi làm tròn gần nhất theo 4095 mức, Vref giả định 3,300 V.
- TPS54302 Rev. C, bảng thông số, ghi VFB 0,581 / 0,596 / 0,611 V tại VIN = 12 V; TLV62569 ghi VFB 0,588 / 0,600 / 0,612 V. Không dùng các biên này như xác nhận điện áp đỉnh ở VIN = 15 V. [3], [4]
- Nguồn [3]–[6], [8], [9], [13] đã mở trực tiếp; nguồn [1], [2], [11], [12] đã đối chiếu file nội bộ. Trang [10] truy cập lại chỉ trả về tên sản phẩm qua công cụ, nên thông số 1 A giữ theo kết quả tra cứu trước đó và cần xác nhận lô thực.
- Trang CCTC [6] là tài liệu chung; chưa đối chiếu được mã TCC1206X5R226M250HT từ phần văn bản trích xuất và chưa có đồ thị DC bias cho mã này. Các nguồn không thay thế phép đo hoặc tài liệu đúng lô.
- Báo cáo không xác nhận Isat/Irms, công suất adapter tối thiểu, độ chính xác ADC, nhiệt, ngưỡng dòng firmware, cầu chì cuối, hay khả năng tương thích vật lý và điện của jack từ dữ liệu chưa có. Điền kết quả thực vào mục 12.

## Tài liệu tham khảo

[1] Hồ sơ nội bộ, [BOM R12 Lite](R12_LITE_FAB_2026-11-26/KiCad/BOM_R12_LITE.csv), [netlist](R12_LITE_FAB_2026-11-26/KiCad/verification/NETLIST.xml) và [hướng dẫn phần cứng](R12_LITE_FAB_2026-11-26/KiCad/README.md), phiên bản 26/11/2026. Cơ sở cho reference, trị số, kết nối và cấu trúc hệ thống.

[2] Hồ sơ nội bộ, [Rà soát phần cứng R12 Lite](R12_LITE_FAB_2026-11-26/KiCad/FINAL_HARDWARE_REVIEW.md), mục 3–4. Cơ sở cho dải điện áp tính toán và các điều kiện cần đo. Phần cập nhật ở đầu tài liệu thay thế thông tin cũ khi có mâu thuẫn.

[3] Texas Instruments, [TPS54302 Datasheet](https://www.ti.com/lit/ds/symlink/tps54302.pdf), thông số điện, bộ chia hồi tiếp và mạch ứng dụng. Truy cập 12/12/2026.

[4] Texas Instruments, [TLV62569 Datasheet](https://www.ti.com/lit/ds/symlink/tlv62569.pdf), thông số điện, nguồn hồi tiếp và lựa chọn cuộn cảm. Truy cập 12/12/2026.

[5] Texas Instruments, [INA180 Datasheet](https://www.ti.com/lit/ds/symlink/ina180.pdf), gain, offset và đặc tính đầu ra. Truy cập 12/12/2026.

[6] Texas Instruments, [TLV704 Datasheet](https://www.ti.com/lit/ds/symlink/tlv704.pdf), yêu cầu tụ đầu ra; CCTC, [tài liệu dòng tụ gốm](https://datasheet.lcsc.com/datasheet/pdf/7c7c1f8fb8282eab2492065cbbfa1665.pdf?productCode=C380359), thông số dòng tụ; BOM và nhãn linh kiện là cơ sở xác nhận mã cụ thể. Tài liệu CCTC không nêu trực tiếp đầy đủ mã TCC1206X5R226M250HT trong phần văn bản tra được. Truy cập 12/12/2026.

[7] Espressif, [ESP32-S3-WROOM-1/1U datasheet](https://documentation.espressif.com/esp32-s3-wroom-1_wroom-1u_datasheet_en.pdf), tài liệu module; [ADC ESP-IDF](https://docs.espressif.com/projects/esp-idf/en/stable/esp32s3/api-reference/peripherals/adc/index.html) và [ADC calibration](https://docs.espressif.com/projects/esp-idf/en/stable/esp32s3/api-reference/peripherals/adc/adc_calibration.html), cấu hình và hiệu chuẩn ADC. Truy cập 12/12/2026.

[8] TA-I Technology, [RLP Series](https://www.tai.com.tw/files/uploads/Prod_spec/RLP25.pdf), thông số điện trở shunt. Truy cập 12/12/2026.

[9] Eaton, [S505H datasheet](https://www.eaton.com/content/dam/eaton/products/electronic-components/resources/data-sheet/eaton-s505h-vac-time-delay-fuses-data-sheet.pdf), dòng định mức, điện trở nguội và đặc tuyến cầu chì. Truy cập 12/12/2026.

[10] Thế Giới IC, [DC5521 đầu nối nguồn DC cái 5,5 × 2,1 mm](https://www.thegioiic.com/dc5521-dau-noi-nguon-dc-cai-5521-han-pcb-kim-2-1mm), thông số sản phẩm ghi 1 A. Trang sản phẩm đã tra cứu trước đó nêu 1 A. Khi kiểm tra lại ngày 12/12/2026 công cụ chỉ truy xuất được tên sản phẩm; định mức và đặc tính xung của đúng lô cần được nhà bán hoặc nhà sản xuất xác nhận.

[11] [Bản vẽ kích thước DC5521 do người dùng cung cấp](tai-lieu-tham-khao/ban-ve-jack-dc5521-nguoi-dung.png); footprint gốc [SameSky PJ-102B](R12_LITE_FAB_2026-11-26/KiCad/libraries/Pharma.pretty/SameSky_PJ-102B_5525_RA.kicad_mod). Bản vẽ người dùng là cơ sở cho kích thước chân dẹt; cần kiểm đúng linh kiện thực tế.

[12] Hồ sơ nội bộ, [Quy trình đo linh kiện rời](R12_LITE_FAB_2026-11-26/QUY_TRINH_DO_LINH_KIEN_ROI_R12_LITE.md) và [Checklist đo kiểm PCB](R12_LITE_FAB_2026-11-26/CHECKLIST_DO_KIEM_PCB_R12_LITE.md).

[13] Texas Instruments, [I2C Bus Pullup Resistor Calculation](https://www.ti.com/lit/an/slva689/slva689.pdf), mô hình RC và thời gian lên I²C. Truy cập 12/12/2026.
