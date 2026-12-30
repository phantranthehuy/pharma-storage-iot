# Vận hành R12 v5 trên AWS

Mở https://example.invalid/ và đăng nhập với khóa quản trị. Vào **Thiết bị**. Kiểm tra tuổi bản tin, phiên bản, trạng thái OTA và mức nước trước khi ra lệnh. Khi dữ liệu cũ, không suy đoán bơm đã dừng. Lệnh AWS chờ tối đa 30 giây, thiết bị nhận lệnh khi gửi số liệu. Nút Dừng qua Internet không thay thế ngắt nguồn tại chỗ.

## Phiên điều khiển

1. Sau khởi động, bơm ở OFF. Xác nhận giắc phao đúng, ống xả cố định, bơm ngập, nguồn và tải đã kiểm tra. Không chạy thử tại nơi không có người giám sát.
2. Giữ BOOT 2–3 giây rồi thả. Chờ web báo đã xác nhận. Chọn **Cho phép từ xa** trong cửa sổ 60 giây. Đợi bo xác nhận. Quyền hết khi thu hồi, khóa lỗi hoặc khởi động lại.
3. Khi OFF, mở **Cấu hình tự động**. PWM mặc định LOW/MID/HIGH là 50/50/100%. Cho phép 50–100% theo thứ tự không giảm. LOW dùng khi đang xả. Ngưỡng bắt đầu 2 là MID, 3 là HIGH. Nghỉ 2–300 giây sau chu kỳ bình thường, chạy tối đa 5–60 giây và chịu giới hạn cục bộ. Lưu rồi chờ xác nhận và Đọc lại. Chỉ thử 60/70/100% có giám sát sau kiểm tra điện.
4. Chọn **Cho phép tự động**. Khi LOW hạ, PWM về 0, AUTO vẫn chờ chu kỳ mới. **Dừng bơm** thoát AUTO. **Dừng và thu hồi quyền** kết thúc phiên.
5. Chạy tay từ OFF khi LOW vượt ngưỡng. Chọn PWM và 1–30 giây trong giới hạn trên bo. Hết giờ hoặc LOW hạ thì dừng. Theo dõi dòng nước trực tiếp vì chu kỳ ngắn có thể nằm giữa hai lần gửi.
6. Còi mặc định tắt khi mới cài v5. Lựa chọn bật hoặc tắt được lưu. Có thể tạm im 5, 30 hoặc 60 phút. Chọn nhóm cảnh báo trong Cấu hình tự động. SMS và thoại chưa bật ở bản này.

## Kiểm tra phản hồi

Nhật ký lệnh AWS lưu 30 ngày, hiển thị 30 lệnh mới nhất. Bo chấp nhận lệnh chỉ xác nhận xử lý phần mềm. Đối chiếu PWM, dòng và quan sát nước để xác nhận hoạt động cơ khí. Khi khóa lỗi, xử lý nguyên nhân, xác nhận tại chỗ bằng BOOT rồi xóa khóa. Không tự khởi động lại sau lỗi. Không có chế độ xả dưới LOW trong bản này.

## Quyền xem

Máy chủ có hai khóa riêng. Khóa quản trị dành cho người vận hành. Khóa chỉ xem cho phép đọc dữ liệu và xuất CSV, không điều khiển thiết bị hay xem nhật ký lệnh. Trên máy triển khai, tệp khóa chỉ xem là `.private/dashboard-viewer.txt`. Không đưa khóa vào báo cáo hay ảnh chụp. Các tài khoản dùng chung một khóa chưa phân biệt được danh tính từng người.

Dashboard hiển thị cảnh báo tham khảo nếu ba mẫu liên tiếp vẫn có dòng từ 40 mA khi PWM bằng 0, hoặc bơm chạy mà mức phao không giảm trong ba mẫu kéo dài từ 35 đến 75 giây. Đây là dấu hiệu cần kiểm tra thực tế. Nước vào liên tục hoặc khoảng cách giữa các phao cũng có thể làm mức phao không thay đổi.
