# R12 Lite trên AWS Lightsail

Cập nhật ngày 18/12/2026, giờ Việt Nam. Máy chủ datn-iot-server ở Singapore dùng IP tĩnh example.invalid. Dữ liệu thử đã được tách riêng. Lịch sử vận hành đã có số đo từ ESP32-S3, đánh dấu netCheck=1 trong các phiên khóa tải.

## Xem số đo

1. Mở [dashboard](https://example.invalid/) và kiểm tra trình duyệt chấp nhận chứng chỉ. Trên Mac của chủ dự án, lấy khóa quản trị trong R12-Control/.private/dashboard-admin.txt. Không đưa khóa vào URL, ảnh chụp, nhật ký hay mã nguồn.
2. Nhập khóa vào ô đăng nhập. Khi chưa có mẫu, trang chờ dữ liệu. Khi có mẫu, đối chiếu tuổi dữ liệu, nhiệt độ, độ ẩm, mức nước và cờ cảnh báo. Mở trang phao để xem từng điện áp. Mức âm biểu thị lỗi. PWM chỉ biểu thị lệnh điều khiển.
3. Chọn mốc dự báo RLS và xem số cặp đã học. Đợi đủ dữ liệu trước khi đánh giá sai số. Chọn khoảng thời gian ở phần báo cáo để xuất CSV. Tệp HTML mở trực tiếp từ ổ đĩa chạy chế độ minh họa.
4. Lệnh dừng hoặc tạm im chỉ chờ tối đa 30 giây trong RAM. Phải kiểm tra bản tin mới để xác nhận. Không dùng dashboard thay cho ngắt tại chỗ.

## Kiến trúc và phân quyền

ESP32-S3 → Wi-Fi hoặc PPP iTel → HTTPS → Nginx → Node.js → SQLite. Trình duyệt dùng cùng máy chủ HTTPS. Học RLS và quyết định điều khiển nằm trên bo. MQTT chỉ dùng trong phép so sánh trên máy tính. Không triển khai broker, SNS, RDS, máy ảo khác hoặc snapshot tính phí.

Ubuntu 24.04 LTS, 2 vCPU, 1 GB RAM danh định, SSD 40 GB, swap 1 GiB trong /swapfile, múi giờ Asia/Ho_Chi_Minh. Node.js 24.24.0 qua /usr/local/bin/node, Nginx 1.24, SQLite WAL, Certbot 5.12.1 trong /opt/r12-acme. Cơ sở dữ liệu dành cho một bo. Lần ghi mới xóa các mẫu cũ hơn 30 ngày. Xuất dữ liệu định kỳ nếu cần lưu dài hơn.

| Cổng TCP | Mục đích |
|---|---|
| 22 | SSH dùng khóa. Quy tắc Lightsail hiện cho mọi IPv4 và IPv6. Nên thu hẹp theo địa chỉ quản trị khi đã có IP ổn định. |
| 80 | HTTP-01 cho chứng chỉ và chuyển hướng 308. Không gửi khóa qua HTTP. |
| 443 | HTTPS cho mọi IPv4. Chỉ thêm quy tắc này trên Lightsail. |
| 8787 | Node chỉ nghe trên 127.0.0.1. SQLite là tệp nội bộ. |

UFW chặn kết nối vào ngoài danh sách cho phép. Nginx dùng TLS 1.2/1.3 với [chứng chỉ IP ngắn hạn của Let's Encrypt](https://letsencrypt.org/2026/03/11/shorter-certs-certbot). Không cần mua tên miền. Giữ IP tĩnh và đường xác minh trên cổng 80. Bộ định thời kiểm tra mỗi 6 giờ với độ trễ ngẫu nhiên tối đa 10 phút, tải lại Nginx sau gia hạn. Đã thử gia hạn mô phỏng thành công. Không đăng ký email nhắc hạn.

| Yêu cầu tại https://example.invalid | Khóa trong X-Key | Nội dung |
|---|---|---|
| POST /ingest | DEVICE_KEY | JSON như main/main.cpp, chống trùng bằng boot và seq, phản hồi chứa cmd |
| GET /api/state | ADMIN_KEY | Mẫu gần nhất, tuổi và tối đa 180 dòng |
| GET /api/export | ADMIN_KEY | start và end theo Unix ms, mặc định 24 giờ, tối đa 31 ngày |
| GET /api/tide, /api/hydro | ADMIN_KEY | Thủy triều theo date dạng YYYYMMDD và dữ liệu thủy văn ngoài hệ thống |
| POST /api/cmd | ADMIN_KEY | Trường cmd nhận stop hoặc mute |

## Vận hành và cập nhật

Trên Mac dùng lệnh sau. Không chép khóa SSH lên VPS.

~~~sh
ssh -i ~/.ssh/datn-server.pem ubuntu@example.invalid
~~~

Trên Ubuntu chọn lệnh tương ứng. Lệnh stop làm gián đoạn tiếp nhận. Nginx quay vòng log hằng ngày, giữ 14 bản. Journal giới hạn 150 MB trên đĩa và 32 MB trong RAM.

~~~sh
sudo systemctl status r12 nginx r12-acme.timer --no-pager
sudo systemctl start r12
sudo systemctl stop r12
sudo systemctl restart r12
sudo journalctl -u r12 -n 50 --no-pager
sudo tail -30 /var/log/nginx/error.log
sudo nginx -t
sudo ufw status
systemctl list-timers r12-acme.timer
sudo journalctl -u r12-acme.service -n 20
sudo /opt/r12-acme/bin/certbot certificates
free -m
df -h /
~~~

Trên máy chủ hiện tại, mã nằm ở /opt/r12, dịch vụ dùng tài khoản r12 và đọc /etc/r12.env do root quản lý. Mẫu r12.env.example chỉ mô tả tên biến. Script tạo hai khóa độc lập khi chưa có tệp. Không thay tệp đang hoạt động bằng mẫu rỗng. Nếu đổi khóa ghi phải biên dịch lại firmware.

Sửa server/server.mjs, server/tide.mjs hoặc tệp trong web. Từ R12-Control trên Mac, sao lưu trước rồi chạy các lệnh sau. publish.sh dành cho máy đã cài Node, Nginx, Certbot và đã cấp chứng chỉ IP. Script dựng lại trang, truyền danh sách tệp xác định qua SSH, kiểm tra Nginx rồi khởi động lại dịch vụ. Nếu lỗi, phát hành lại bản mã đã sao lưu.

~~~sh
bash deployment/publish.sh
python3 deployment/verify.py
~~~

verify.py cần tệp riêng .private/lightsail.env trên Mac. Chế độ mặc định đọc dữ liệu và thử truy cập sai quyền. Tùy chọn --write-lab kiểm tra đường dẫn DB của tiến trình qua SSH trước khi gửi mẫu. Chỉ chạy trong phiên thử riêng khi đã tách bo và cấu hình DB=/var/lib/r12/acceptance1812.sqlite. Đổi lại DB=/var/lib/r12/r12.sqlite và restart sau thử. Không dùng dữ liệu thử làm lịch sử đo.

## Sao lưu và khôi phục

Trên VPS, dùng SQLite để lấy ảnh nhất quán kể cả khi WAL đang mở. Thư mục sao lưu chỉ cho tài khoản quản trị. Sao chép bản sao sang thiết bị lưu trữ riêng để phòng mất ổ đĩa.

~~~sh
umask 077
mkdir -p ~/r12-backups
file="$HOME/r12-backups/r12-$(date +%Y%m%d-%H%M%S).db"
sudo sqlite3 -readonly /var/lib/r12/r12.sqlite ".backup '$file'"
sudo chown ubuntu:ubuntu "$file"
chmod 600 "$file"
sqlite3 -readonly "$file" 'pragma integrity_check;select count(*) from sample;'
~~~

Để phục hồi, chọn biến file trỏ đến bản sao đã kiểm tra. Khôi phục vào đường dẫn mới và kiểm tra số mẫu trước khi chuyển dịch vụ. Giữ nguyên cả tệp cũ lẫn WAL để có đường quay lại.

~~~sh
new="/var/lib/r12/restored-$(date +%s).sqlite"
sudo sqlite3 "$new" ".restore '$file'"
sudo chown r12:r12 "$new"
sudo chmod 600 "$new"
sudo sqlite3 -readonly "$new" 'pragma integrity_check;select count(*) from sample;'
echo "$new"
~~~

Khi kết quả là ok và đủ số dòng, dùng sudoedit /etc/r12.env đổi duy nhất DB sang đường dẫn vừa in, chạy sudo systemctl restart r12 và kiểm tra lại dashboard. Nếu cần quay về, đặt DB về đường dẫn trước và khởi động lại. Các lần sao lưu tiếp theo cần dùng đường dẫn DB đang chạy.

## Thử PCB sau khi nạp

Đã nạp bản kiểm tra mạng với #define R12_NET_CHECK 1 trong main/local.hpp. Phải thêm dòng này khi tạo lại cấu hình kiểm tra để khóa cả GPIO10 và GPIO11. Trên Mac dùng main/local.hpp riêng, Wi-Fi của mô hình, CLOUD_URL=https://example.invalid/ingest, DEVICE_KEY của thiết bị, APN m9-itelecom và MODEM_BOOT bật. FIELD_MODE, SMS và gọi đều tắt. Khi dựng mới dùng python3 configure.py. Không chia sẻ binary đã cá nhân hóa.

1. Giữ tải cách ly khi thử mạng, ngắt nguồn trước khi đổi giắc. Kiểm tra SIM, anten, JP401–403. Chạy bash build.sh. Khi đã sẵn sàng nạp, trong môi trường ESP-IDF 5.5 chạy idf.py -p PORT flash monitor với PORT là cổng USB của bo. Loại bỏ dòng chứa khóa Wi-Fi cục bộ trước khi lưu nhật ký.
2. **Wi-Fi**. Đợi đồng bộ giờ và ba dòng R12 upload có path=WiFi và cloud=1. So boot, seq, t, h và mức với dữ liệu của máy chủ. Chu kỳ bình thường khoảng 10 giây.
3. **PPP**. Ghi giờ và tắt điểm phát riêng của bo. Đợi path=PPP, cloud=1 và ít nhất ba bản tin mới. Chu kỳ sau thành công khoảng 20 giây. Ghi khoảng từ lần thành công cuối qua Wi-Fi tới lần đầu qua PPP, tách riêng thời gian từ sự kiện mất Wi-Fi nếu có nhật ký đồng bộ. Mã 204 ở điểm thử Internet không chứng minh VPS nhận mẫu.
4. **Phục hồi**. Bật lại Wi-Fi và kiểm tra ba lần ghi thành công với cùng boot. Đếm seq thiếu và trùng, đối chiếu tuổi dữ liệu, lặp ba chu kỳ. Khi mất cả hai mạng, theo dõi số đo tại bo, không bật AUTO. Chưa có cơ chế gửi bù đầy đủ.
5. **Đứt cáp thật**. Dùng công tắc thử lắp khi đã ngắt điện, giữ tải cách ly. Ngắt riêng LOW, MID, HIGH, xác nhận đúng kênh mất tín hiệu, mức âm và PWM 0. Nối lại từng kênh, kiểm tra trạng thái khóa trong điều kiện thử có điều khiển trước khi cho chạy. Phân biệt báo lỗi khi tải đã khóa với phép thử tự dừng khi đang chạy.

Trên VPS có thể đối chiếu số thứ tự mà không in khóa.

~~~sh
sudo sqlite3 -readonly /var/lib/r12/r12.sqlite "SELECT datetime(ts/1000,'unixepoch','localtime'),json_extract(body,'$.boot'),json_extract(body,'$.seq'),json_extract(body,'$.wifi'),json_extract(body,'$.ppp'),json_extract(body,'$.t'),json_extract(body,'$.h'),json_extract(body,'$.level') FROM sample ORDER BY ts DESC LIMIT 12;"
~~~

## Kết quả và xử lý sự cố

- evidence/aws-acceptance.log và aws-public.log ghi hai lượt từ Mac qua SSH và trực tiếp Internet. Mỗi lượt gửi ba bản tin giả lập và một lần lặp. Tổng sáu dòng. Trình duyệt hiển thị MID đứt dây tại 3050 mV. Nhật ký ghi mã HTTP rồi đến kết quả kiểm tra TLS, 0 nghĩa là hợp lệ.
- evidence/aws-host.log ghi tiến trình khởi động lại sau 3 giây, sao lưu và phục hồi đủ ba dòng của lượt đầu. Đã bật tự khởi động, chưa reboot VPS. CPU tiến trình 0,1%, RSS 82 180 KiB, RAM khả dụng 519 MiB, đĩa trống 35 GiB ở tải nhẹ.
- evidence/aws-production.log xác nhận lịch sử vận hành ban đầu rỗng. evidence/aws-build.log xác nhận bản biên dịch 1 175 200 byte. evidence/cable.csv có 15 lượt mô phỏng gồm 6 lượt hở dây. Đã truyền từ PCB lên Lightsail. Cả ba cuộc gọi đều lỗi.
- Nếu hết thời gian chờ, kiểm tra cả UFW và Networking trong Lightsail. Nếu lỗi TLS, kiểm tra thời gian SNTP, chứng chỉ IP và nhật ký gia hạn. Không tắt kiểm tra chứng chỉ. Với 502 kiểm tra r12 và cổng nội bộ. Với 401 đối chiếu vai trò khóa. Với 400 kiểm tra các mảng mv, wet, fc và bộ đôi boot, seq. Với cloud=-2 kiểm tra giờ. Với cloud=-1 kiểm tra phản hồi HTTP và mạng.
- Đã bỏ hướng dẫn Oracle Cloud, install-oci.sh, Caddyfile và gói phát hành cũ khỏi bản triển khai. Bản sao trước chuyển đổi nằm trong .private/lightsail-backup trên Mac. Không xóa tài nguyên từ xa.

## Đối chiếu trực tiếp ngày 18/12

- Chạy python3 tests/pcb_audit.py từ R12-Control để đối chiếu nhật ký USB, dữ liệu SQLite trích theo thời điểm và tệp CSV từ dashboard. Các ảnh trong luận văn phân biệt dữ liệu giả lập và số đo trực tiếp.
- Phiên 123025651 ghi các bản tin 2–18 sau lần bắt tay đầu không hoàn tất khi đổi giao diện. Có 5 dòng chỉ dùng PPP. Khoảng ghi chuyển sang 4G là 9,685 s và về Wi-Fi là 5,105 s. Mẫu 13 có cả hai cờ mạng. Nhánh Wi-Fi được chọn khi có cả hai IP. Sau lệnh mute, mẫu số 5 báo còn 290 s với cờ ngập vẫn bật.
- Phiên 2762320641 ghi lệnh gọi trên HIGH trả lỗi sau 57 ms. Bản thử chỉ dùng một lần, kiểm tra HIGH liên tục ít nhất 5 s, chờ ít nhất 30 s sau khởi động và ghi cờ vào NVS trước khi gọi. Điện thoại nhận đúng một SMS TEST HIGH theo xác nhận của người thử. Không có cuộc gọi đến. Mẫu số 4 có call=-1 và sms=1. Chưa xác định nguyên nhân thiếu thoại. Bản kiểm tra mạng cuối đã bỏ nhánh thử đặc biệt và tắt gọi, SMS tự động.
- Phiên 108157185 khởi động riêng bằng 4G, có phản hồi đầu tiên sau khoảng 12,9 s kể từ nhật ký đầu. Khi mất Internet dù Wi-Fi còn IP, số 5–7 lỗi và không có trong SQLite. Số 8 tới qua 4G sau bản ghi số 4 là 31,192 s. Không có gửi bù. Khi USB bị rút, giao diện báo dữ liệu cũ tại 41 s.
- Giao diện đã thử 7 trang trên Edge, tải lại với khung 390 × 844 và đối chiếu 25 dòng CSV. Đây là mô phỏng kích thước màn hình. Cần thử riêng trên điện thoại. Thông báo qua SNS chưa bật. Không coi xác nhận modem là bằng chứng có cuộc gọi đến.
