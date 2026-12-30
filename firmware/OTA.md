# R12 Lite trên AWS

Truy cập https://example.invalid/ bằng khóa quản trị. Mở **Thiết bị** để xem đường truyền, phiên bản và tình trạng OTA. **Cảm biến** hiển thị ba kênh phao và SHT30. Khi mất cập nhật, các số trên màn hình là mẫu cuối cùng máy chủ nhận được. Trong chế độ giám sát, đầu ra bơm và còi bị khóa. Dữ liệu có thể gián đoạn khi tải và khởi động lại.

## Phát hành từ máy Mac

1. Giữ tệp khóa ký riêng trong .private/ota.pem, sao lưu riêng có mã hóa. Máy chủ chỉ nhận ứng dụng đã ký. Ảnh flash và ứng dụng chứa thông tin kết nối, không chia sẻ các tệp này.
2. Tăng số nguyên trong VERSION, dùng số mới cho mỗi bản phát hành. Giữ cấu hình R12_NET_CHECK bằng 1 và giữ nguyên phân vùng cùng khóa ký. Chạy từ thư mục R12-Control.

```sh
bash build.sh && node tests/server.mjs && python3 tests/uplink.py && bash deployment/release.sh
```

3. Kiểm tra **Thiết bị**. Bo hỏi phiên bản khi gửi mẫu. Mạng đang dùng có thể là Wi-Fi hoặc PPP qua SIM. Mỗi lượt tải tiêu tốn khoảng 1,25 MB cộng lưu lượng giao thức. Có thể đóng máy Mac sau khi máy chủ đã nhận tệp.
4. Đợi số phiên bản mới và trạng thái tự động xuất hiện trên mẫu mới. Nếu có sự cố sau khi chuyển vùng, bộ khởi động quay về bản cũ khi bo khởi động lại trước khi xác nhận. Bộ đếm 240 giây bắt đầu khi ứng dụng mới vào app_main. Dấu xác nhận là một bản tin được máy chủ chấp nhận. Điều này chưa kiểm tra toàn bộ cảm biến.
5. Muốn ngừng phân phối, dùng SSH quản trị đổi tên /opt/r12/ota/current thành /opt/r12/ota/paused. Việc này không thu hồi bản đã tải. Muốn phục hồi mã cũ trên bo đã xác nhận, ký lại mã đó với một số phiên bản lớn hơn.

## Giới hạn

Chỉ OTA ứng dụng. Thay đổi bộ khởi động hoặc bảng phân vùng vẫn cần USB. Chữ ký được kiểm tra khi cập nhật, không bật Secure Boot phần cứng. Không dùng máy chủ để tải lên khóa riêng. Nếu mất cả hai đường mạng, cần khôi phục kết nối trước. Mất khóa ký có thể phải nạp lại tại chỗ.
