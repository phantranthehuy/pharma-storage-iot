> **Bộ dây ngày 18/12/2026.** Phao LOW đi vào J502, MID vào J503, HIGH vào J504. Các phao mở tiếp điểm khi nổi. Kiểm lại cấu hình nếu thay đổi giắc hoặc chiều gá. Các bản nạp cũ được tạo trước khi nhận dạng dây nên không dùng để vận hành bơm trên mô hình này. Xem [nhật ký kiểm thử](KIEM-THU.md).

# R12 Control · ESP32-S3 và trạm quản lý kho

[Mở bản trình diễn](main/index.html) bằng cách mở tệp trực tiếp trong trình duyệt. Khi địa chỉ bắt đầu bằng file://, giao diện dùng số liệu mẫu và không liên hệ bo. Chạy bằng HTTP cần ứng dụng ESP32 hoặc máy chủ Node đi kèm. Không dùng máy chủ chỉ phục vụ tệp tĩnh.

## Phiên thử ngày 18/12

Bản hiện tại dùng R12_NET_CHECK=1. GPIO10 và GPIO11 giữ ở mức thấp. Chỉ nhận lệnh dừng và tạm im. Khi JP601 còn hở, kênh đo dòng báo 0 mV. Sau khi đóng JP601, lần thử xung 0,5 s có nước ra đầu ống rồi dừng, dòng suy từ ADC khoảng 223 mA. Modem trả lời AT và đăng ký LTE sau khi đóng jumper UART, PPP có IP, HTTPS trả 204 và điện thoại nhận SMS. Hai lần gọi đều lỗi. Gói R12-Kiem-thu.zip gồm mã nguồn và nhật ký, không chứa bản nạp hay khóa truy cập. Xem KIEM-THU.md để tái lập kết quả.

## Chức năng của bản tích hợp

Bảng này mô tả bản tích hợp. Các lệnh điều khiển không có trên trang giám sát đang chạy ở bo.

| Nơi thao tác | Tác dụng |
|---|---|
| Dashboard | Số đo hiện tại, công suất thử 0–255 quy đổi sang phần trăm, phản hồi PWM và dòng, biểu đồ, dự báo |
| Thiết bị | Khóa bơm, bật tự động theo phao khi đủ điều kiện, kiểm còi, trạng thái modem, nguồn LTE |
| Cảm biến | Nhập kết quả đo từ máy ngoài, đối chiếu giới hạn DC, lưu CSV, kiểm tín hiệu ADC và tải giả |
| Dữ liệu | Lọc ngày, đại lượng, phân trang và xuất CSV trong cửa sổ xem nhanh |
| Báo cáo | Chọn loại báo cáo và thời gian, xem min/trung bình/max, in PDF bằng trình duyệt hoặc xuất CSV |
| Cài đặt | Ngưỡng nhiệt ẩm, thời gian trễ, độ bù, giới hạn bơm lưu NVS |
| Thông báo | Cảnh báo, im còi 5 phút, thông báo trình duyệt khi đang mở trang có HTTPS |

Giao diện dùng bố cục và tài sản BKU, SVG từ 03._EE4011/Code/Code_Website/public. Đã đối chiếu BAOCAO_TONGHOP_HETHONG_IOT.md, Code_ESP32/main/i2c_simple_main.c và driver UART của Đồ án 2. Giữ thanh bên, tìm kiếm, bảng thiết bị/cảm biến, 12 mốc thời gian, trung bình/mới nhất trên từng khoảng, đồ thị đường/cột, màu, tên, giới hạn trục và lưới. Kéo tiêu đề để đổi thứ tự hoặc dùng nút mũi tên. Kéo cạnh dưới hoặc chọn chiều cao trong Tùy chỉnh. Thiết lập hiển thị lưu tại trình duyệt, không tự nhập cấu hình hay dữ liệu người dùng cũ.

Bản mới dành cho một bo và một vai trò quản trị. Không có đăng ký tài khoản, xóa cơ sở dữ liệu từ web, BLE provisioning, chat SMS điều khiển, cảm biến khí, báo cáo broker hay quản lý nhiều node. Không cần Socket.IO, Chart.js, CDN hoặc thư mục node_modules. Trên bo, trình duyệt lấy trạng thái mỗi 2,5 giây và giữ 180 mẫu khi đang mở trang. Mất tab sẽ mất mẫu tại chỗ. Máy chủ lưu gói nhận qua HTTPS 30 ngày. Khi mất Internet, bo tiếp tục điều khiển cục bộ nhưng chưa gửi bù lịch sử. Trên máy chủ, trang Dữ liệu lấy tối đa khoảng 24 giờ gần đây. Báo cáo có thể truy vấn trong 30 ngày, bảng và bản in chi tiết chỉ hiện 200 dòng cuối, CSV gồm toàn bộ kết quả lọc. Thời gian máy chủ là thời điểm nhận. Kiểm tra ngày giờ thiết bị xem web.

## Phần cứng R12 Lite ngày 26/11/2026

| Chân | Vai trò |
|---|---|
| GPIO8, 9 | SDA, SCL · SHT30 0x44/0x45, CRC-8. Lấy mẫu khoảng 2 giây |
| GPIO5, 6, 7 | ADC1 tại J502–504. Dây trên mô hình 18/12 tương ứng LOW, MID, HIGH. Mạch 2EOL 2,2 kΩ nối tiếp và 10 kΩ song song tiếp điểm |
| GPIO1, 4 | Dòng bơm ở TP604, USB VBUS sense. 2 mV/mA sau trừ offset |
| GPIO10, 11, 15 | PWM bơm 1 kHz, còi active, LED trạng thái |
| GPIO12, 17, 18 | Nguồn LTE, TX sang RX modem, RX từ TX modem. 115200 8N1 |
| GPIO0, 19, 20 | BOOT và USB Serial/JTAG. Gắn anten ngoài cho WROOM-1U |

Đối chiếu chân và phép đo bằng KiCad/README.md cùng CHECKLIST_DO_KIEM_PCB_R12_LITE.md của bản phát hành. Không nhập điện áp 15 V hay 6 V vào GPIO. VOM hoặc scope đo độc lập các rail. Không có mạch ADC đưa trực tiếp điện áp các rail này vào MCU. Khi đo qua tải dùng [hướng dẫn đo vi sai Tektronix](https://www.tek.com/en/support/faqs/how-can-i-make-differential-measurement-passive-probes).

## Cập nhật qua AWS

Bo đã chuyển sang hai phân vùng ứng dụng. Đọc [hướng dẫn OTA](OTA.md) trước khi phát hành. Bản dựng yêu cầu đúng khóa ký tại `.private/ota.pem`. Không tạo lại khóa cho bo đang sử dụng. Chỉ dùng lệnh nạp USB bên dưới khi cài lần đầu hoặc khôi phục tại chỗ vì lệnh này ghi lại vùng chọn ứng dụng.

## Biên dịch và nạp

Dùng ESP-IDF 5.5.2, chip esp32s3, flash 16 MB. Chạy từ thư mục gốc mã nguồn. Máy hiện tại có bộ công cụ tại ~/esp/esp-idf. Không cần PSRAM cho ứng dụng này.

```sh
python3 configure.py
bash build.sh
```

Bỏ qua bước configure.py nếu chỉ biên dịch bản thử mặc định. Chương trình tạo main/local.hpp, không ghi đè tệp đã có. Mật khẩu, số điện thoại, APN và khóa đồng bộ nằm trong binary riêng khi đã cấu hình. Không công khai tệp này hoặc bản build riêng. Chạy trong terminal đã kích hoạt ESP-IDF khi nạp.

```sh
idf.py -p /dev/cu.usbmodemXXXX flash monitor
```

Thay cổng thực tế. Lệnh flash ghi đè firmware. Không chạy khi chưa sao lưu dữ liệu cần giữ. Dùng USB Serial/JTAG để đọc khóa Wi-Fi và khóa web giống nhau, tạo ngẫu nhiên lần đầu, lưu NVS. Nối trực tiếp AP R12 và mở http://192.168.4.1/. Không chuyển tiếp cổng này ra ngoài. Web tại chỗ dùng HTTP trên AP WPA2 riêng, giới hạn người có thể truy cập Wi-Fi và USB. Không có secure boot hay mã hóa flash mặc định. Nạp lại có thể giữ cài đặt cũ trong NVS. Luôn đối chiếu mục Cài đặt sau nạp.

## Kiểm tra và vận hành

1. Kiểm điện áp, chập, nhiệt, phao, SHT30, tải giả và giới hạn dòng tại tiệm. Phép đo tại đây là kiểm tra thực nghiệm, chưa phải chứng nhận kiểm định.
2. Mỗi lần đọc phao lấy trung vị 7 mẫu ADC hiệu chuẩn. Vùng thử ban đầu dưới 180 mV là chập, 350–950 mV là khô, 1300–2300 mV là ướt, trên 2700 mV là đứt. Các vùng còn lại hoặc sai thứ tự bị khóa. Đo lại cả bốn trạng thái từng dây trên bo, chỉnh contact() trong main/core.hpp nếu cần. ADC có thể bão hòa khi hở.
3. So SHT30 với thiết bị chuẩn sau khi cân bằng nhiệt ở nhiều điểm. Ghi độ bù bằng chuẩn trừ số đọc chưa bù. Ví dụ 15–30 °C, 30–70 %RH và trễ 60 giây chỉ để thử. Chọn ngưỡng theo yêu cầu kho và từng loại hàng.
4. Kiểm tra bơm riêng với nguồn phù hợp, tải nước và chiều cao xả thực. Đo dòng chạy ở 50%, 100%, dòng khởi động, đỉnh áp và thời gian xả. Nếu chưa xác minh bơm khởi động ở 50% hoặc giới hạn đỉnh áp thì tiếp tục giữ tải giả. Chân đo dòng đã lọc RC nên firmware không thay cầu chì và bảo vệ quá dòng phần cứng.
5. Chỉ sau khi có số liệu, tạo bản FIELD_MODE bật trong cấu hình. Bản này từ chối mọi lệnh PWM tải thử. Cài minMA, maxMA, runSec và zeroMV theo thực nghiệm. Các giá trị 0 mặc định khóa chế độ tự động. Trần phần mềm 450 mA và 120 giây là giới hạn mẫu thử, không phải đặc tính bơm. Nếu không phù hợp thì dừng đánh giá lại phần cứng.
6. Xác nhận trên BOOT khi bo đang chạy, chọn Thiết bị → Cho phép tự động. MID ổn định 500 ms bắt đầu ở 50%, HIGH tăng 100%, khi nước hạ tiếp tục 50% đến LOW khô. Lỗi phao, mất dữ liệu, quá dòng, quá thời gian hoặc thiếu dòng kéo dài sẽ dừng và khóa. Nếu còi báo, kiểm tra nguyên nhân trước khi xóa khóa. Sau khi reset cần cho phép lại. Điều khiển từ xa chỉ cho yêu cầu dừng và im còi. Không dựa vào lệnh từ xa để dừng khẩn vì có độ trễ và khả năng mất mạng.

## A7680C-LNXV trên TDM4G-V2

Đối chiếu trực tiếp nhãn carrier, VCC và mức UART. Dùng JP401–403 sau khi xác nhận đường 6 V. PEN để hở theo phương án bo trong hồ sơ. Thiết bị thử AT, CPIN, CSQ, CEREG. Trạng thái CSQ là mã 0–31, 99 hiển thị chưa biết. Nhập APN theo SIM. Có thể để trống nếu chỉ dùng cuộc gọi và SMS. Cấu hình MODEM_BOOT bật nếu cần duy trì dự phòng sau khởi động. Cần đăng ký LTE, SIM có thoại, hỗ trợ VoLTE của nhà mạng và cấu hình modem phù hợp. [Tài liệu TDM](https://maker.tdlogy.com/san-pham/module-4g-simcom-da-ra-chan-tdm-4g-v2-sc-co-volte/) và [SIMCom A76XX](https://www.simcom.com/technical_files-p1.html?filetype=0&pro_cat=0&pro_li=155&time=0).

Khi Wi-Fi mất kết nối, UART chuyển sang PPP qua ATD*99***1# nếu modem đã bật và có APN. Nếu đồng bộ Wi-Fi thất bại liên tiếp, bo tạm rời Wi-Fi để thử 4G. Không hỗ trợ APN yêu cầu PAP/CHAP trong cấu hình này. SMS và thoại dùng cùng UART nên tạm dừng PPP. Cần kiểm tra thực tế chuyển PPP về AT và đăng ký lại với firmware modem đang lắp. SMS dùng chữ ASCII. Khi lỗi kéo dài 5 giây sau thời gian trễ, gửi nếu đã bật. HIGH hoặc khóa bơm có thể gọi số đã cấu hình, yêu cầu ngắt sau 20 giây. Có giới hạn lặp theo nhóm 15 phút trong phiên. Một sự cố nghiêm trọng có thể ưu tiên hơn cảnh báo môi trường trước đó. Reset làm mất bộ đếm. Modem nhận lệnh khác với người nhận đã nhận SMS hoặc nghe máy. Không có giọng đọc. Không thử bằng số của người khác nếu chưa được phép.

## AWS Lightsail

Xem [hướng dẫn triển khai và vận hành](deployment/README.md). Dashboard tại https://example.invalid/ dùng khóa quản trị. Chỉ dùng khóa thiết bị cho đường ghi.

## Học máy và giới hạn

- ESP32 học ngay tại bo. Mỗi phút ghép mẫu cách nhau 5, 10, 20, 30 và 60 phút cho năm bộ dự báo độc lập. Mỗi bộ dùng hai mô hình hồi quy bình phương tối thiểu đệ quy RLS dự báo độ thay đổi nhiệt độ và độ ẩm, hệ số quên 0,995. Đầu vào gồm hằng số, nhiệt độ, độ ẩm và thay đổi nhiệt độ một phút. Bắt đầu hiển thị khi có 30 cặp hợp lệ. Kiểm chứng bằng MAE của dự báo đã lưu khi quan sát đến sau, đối chiếu với giữ nguyên giá trị hiện tại. Độ bù thay đổi sẽ làm học lại.
- Với phao, mô hình đếm chuyển trạng thái có suy giảm 0,998 và làm trơn cộng một. Điều kiện là mức hiện tại cùng trạng thái bơm chạy hoặc dừng. Hiển thị xác suất từng phao ướt sau 5, 10, 20, 30 hoặc 60 phút khi có khoảng 20 quan sát hiệu dụng cho trạng thái hiện tại. Tỷ lệ đúng mức có thể cao khi nước hiếm đổi mức. Cần thử nhiều chu kỳ lên/xuống độc lập. Mô hình không dự báo chính xác thời điểm ngập.
- Lưu tham số NVS khoảng mỗi giờ. Mẫu chưa lưu có thể mất khi mất điện. Không dùng số liệu giả lập làm chứng cứ độ chính xác. Dự báo không can thiệp khóa bảo vệ. Kiểm tra chất lượng trên kho thật trước khi sử dụng.

## Dashboard và các mốc dự báo

- Chọn 5, 10, 20, 30 phút hoặc 1 giờ trong thẻ dự báo. Mỗi biểu đồ có mốc riêng trong Cấu hình biểu đồ, độc lập với mốc trong thẻ dự báo. Nút Dự báo bật hoặc tắt đường cho toàn bộ biểu đồ. Đường xám liền là dự báo đã ghi trước đó tại mốc xảy ra, nét đứt là dự báo mới. Không dựng lại dự báo quá khứ khi không có bản ghi.
- Bảng hover so sánh dự báo đã ghi với số đo gần mốc dự báo, tối đa 35 giây lệch thời gian. Sai số tại mốc là trị tuyệt đối giữa số đo và dự báo. MAE trong thẻ là trung bình các lần đánh giá tại bo.
- Sau khi nâng cấp máy chủ và firmware, dự báo lịch sử chỉ bắt đầu xuất hiện từ dữ liệu mới đã ghi. Xem trực tiếp trên bo lưu mẫu trong tab, máy chủ lưu lịch sử lên đến 30 ngày. Mất dữ liệu hoặc sai lệch thời gian lớn sẽ tạo khoảng trống.
- Các bộ dự báo mới học riêng, thời gian khởi đầu tối thiểu là mốc dự báo cộng 30 phút mẫu liên tục. Sau đó cần chờ thêm một mốc để có đánh giá dự báo đầu tiên.


- Bấm **＋ Sóng Wi-Fi / 4G** để thêm nhanh hai đồ thị. Kéo tiêu đề ⠿ lên đồ thị đích để đổi thứ tự. Kéo cạnh phải, cạnh dưới hoặc góc sọc xanh để đổi kích thước. Khi màn hình hẹp, mỗi biểu đồ chiếm toàn hàng. Bố cục lưu riêng cho từng trình duyệt và địa chỉ web.
- RSSI tính bằng dBm của mạng Wi-Fi mà bo tham gia. CSQ là chỉ số 0–31 do modem trả về. Không có số đo khi modem tắt. Khi PPP chiếm UART, CSQ ngừng cập nhật và hết hiệu lực sau 30 giây. Các mẫu cũ thiếu tín hiệu sẽ để trống trong bảng và CSV.
- Bấm **TP.HCM** dưới lời chào để nhập tọa độ kho. Trình duyệt cần Internet để tải [Open-Meteo](https://open-meteo.com/en/docs) mỗi 15 phút, kể cả khi kết nối trực tiếp với bo. Tọa độ gửi đến Open-Meteo, tên địa điểm lưu tại trình duyệt. Bản lưu dùng tối đa một giờ. Giờ hiển thị theo đồng hồ máy đang xem.
- Mốc ngoài trời luôn cách hiện tại 60 phút, tính lại mỗi phút. Nội suy nhiệt độ và độ ẩm giữa hai mốc giờ, lấy trạng thái trời gần nhất và xác suất mưa của khoảng giờ chứa mốc dự báo. Dữ liệu này tách biệt với SHT30, kể cả khi mở bản mô phỏng.
- Dự báo kho 60 phút cập nhật theo mẫu phút trên bo. Học từ đầu cần khoảng 90 phút đo liên tục cho 30 cặp nhiệt độ và độ ẩm. Phao có thể cần lâu hơn tùy trạng thái. MAE là sai số tuyệt đối trung bình trên các lần dự báo đã có kết quả đối chiếu.
- Khi nâng cấp hệ thống từ xa, cập nhật máy chủ và HTML trước khi nạp firmware mới để máy chủ nhận mảng fc. Biên dịch lại với cấu hình riêng nếu đang dùng Wi-Fi ngoài hoặc đám mây. Bản Bench không chứa thông tin đăng nhập.

## Mực nước trạm thủy văn

- Máy chủ R12 đọc bộ dữ liệu quan trắc công khai từ [BOP Data](https://data.bop.ink/khi-tuong-thuy-van/song-ho-quan-trac-thuy-van/muc-nuoc-va-luu-luong-cac-song-chinh), đối chiếu tỉnh/thành với vị trí thời tiết và cho chọn trạm. Danh sách không đầy đủ và không có tọa độ để tính trạm gần nhất. Không hiển thị trạm ở tỉnh khác khi không tìm thấy trạm phù hợp.
- Giá trị được gắn thời gian quan trắc, không phải dữ liệu trực tiếp tại thời điểm xem. Bộ nguồn hiện không cung cấp dự báo mực nước sau một giờ nên phần dự báo ghi rõ chưa có dữ liệu.
- Biểu đồ **Mực nước trạm (m)** dùng lịch sử quan trắc đã nhận và lưu tại trình duyệt, ghi theo thời điểm quan trắc thực tế. Không suy diễn số liệu cho khoảng thiếu. Khi bản tin cũ hơn khoảng thời gian đang xem, hãy đặt khoảng thời gian biểu đồ theo ngày bản tin.
- Tính năng đọc trạm yêu cầu máy chủ R12 có Internet. Trang xem thử bằng tệp HTML và trang mở trực tiếp từ bo hiện không lấy được nguồn này. Đây là nguồn bên ngoài và không dùng để điều khiển hay báo động bơm.

## Thủy triều Sài Gòn

- Máy chủ lấy bảng dự báo từng giờ cho Sài Gòn tại [Ủy ban Thủy đạc Việt Nam](https://thuydacvietnam.org.vn/thuy-trieu/sai-gon-DNP280101983DIZI29.html), kiểm tra ngày yêu cầu và đủ 24 mốc. Qua nửa đêm dùng bảng ngày tiếp theo.
- Thời điểm hiện tại và sau một giờ được nội suy tuyến tính giữa hai giờ liền kề, ghi rõ là nội suy. Không hiển thị nếu thiếu dữ liệu phù hợp. Đây là dự báo theo mốc nước của nguồn, không phải số đo thực tế của phao hay trạm quan trắc. Mỗi biểu đồ có thể chọn **Thủy triều Sài Gòn dự báo (m)**.
- Nguồn này chỉ là vị trí Sài Gòn, không tự đổi sang trạm khác theo địa điểm thời tiết. Muốn cập nhật trên hệ thống thực phải cập nhật và chạy máy chủ R12. HTML xem thử và kết nối trực tiếp bo hiện chưa tải được nguồn.

## Kiểm thử và mã nguồn

- main/main.cpp điều phối điều khiển, ADC, SHT30, NVS, web cục bộ và HTTPS. main/modem.cpp phụ trách UART, PPP, SMS và gọi. main/core.hpp chứa logic phao, bơm và học máy.
- Sửa web/template.html, web/styles.css, web/app.js và web/dashboard.js. Chạy python3 web/build.py để đóng gói lại main/index.html. Ảnh và biểu tượng cục bộ trong web/assets. Không sửa trực tiếp tệp đã tạo.
- C++17 kiểm thử logic bằng c++ -std=c++17 tests/core.cpp -o /tmp/r12-test và /tmp/r12-test. Node kiểm tra SQLite và phân quyền bằng node tests/server.mjs. tests/ui.cjs và tests/integration.cjs chạy Playwright với Edge, hiện trỏ tới Playwright có sẵn trên máy phát triển.
- Đã nạp bản kiểm tra mạng Lightsail lên PCB và đối chiếu bản tin qua Wi-Fi và PPP. Kết quả thử máy chủ và chương trình giám sát được ghi riêng.

Xem KIEM-THU.md cho kết quả AUTO theo phao, PPP iTel và SMS ngày 18/12. Nhật ký nằm trong evidence/auto.csv và evidence/lte-retest.log.
