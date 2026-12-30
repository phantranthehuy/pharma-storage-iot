# Kiểm tra trước gia công ngày 26/11/2026

**FAB_READY_WITH_CONDITIONS** cho PCB thử nghiệm 2 lớp, 98 × 98 mm, góc R3.

Bản nguồn là Pharma_Storage_IoT_R12_LITE_J301_C117_1206, PCB lưu lúc 23:39 ngày 26/11/2026. Đã đổ lại vùng đồng và kiểm tra trên bản sao xuất xưởng.

ERC 0 lỗi, 0 cảnh báo. DRC 0 lỗi, 0 cảnh báo, 0 kết nối hở, 0 sai khác schematic–PCB. Giữ 7 nhóm kiểm tra Ignore đã có trong cấu hình, danh sách nằm trong DRC.json. Không có DRC exclusion. Kết nối ref–pad–net của 163 footprint giống bản đã rà soát trước đó. R109 14k3 1% 0402, C117 22 µF/25 V X5R 1206, USB-C Hroparts và rail +4V8 đúng cấu hình đã chốt.

Người dùng đổi kẹp F101/F401/F601 trên PCB sang footprint Littelfuse 520 với pitch 20,50 × 5,80 mm, lỗ Ø1,30 mm. Đã đồng bộ ba schematic và hai BOM theo PCB trong bản KiCad kèm theo. Phải mua kẹp khớp footprint 520 này, xác nhận kích thước lô mua trước lắp ráp. Thông tin kẹp 111 trong hồ sơ cũ đã được thay thế bởi bản rà soát này.

ZIP Gerber chứa 2 lớp đồng, 2 lớp mask, 2 lớp silk, đường bao, job file, khoan PTH và NPTH. Gerber và drill dùng chung gốc tọa độ tuyệt đối, đơn vị mm. File PTH có 327 lỗ gồm 4 rãnh vỏ USB rộng 0,60 mm. File NPTH có 6 lỗ gồm 2 lỗ định vị 0,60 mm và 4 lỗ bắt vít 3,20 mm. Xưởng phải hỗ trợ rãnh mạ 0,60 mm.

Trạng thái này cho phép đặt PCB prototype. Chưa có phép đo thực tế xác nhận nguồn và vận hành toàn hệ thống. Trước kết nối bơm, đo đỉnh +4V8 ở J601 khi khởi động và đổi tải để bảo đảm trong giới hạn 5 V. Đo startup, ripple và bước tải các nguồn +3V3/+6V/+4V8, kiểm điện dung hiệu dụng CCTC, nhiệt và LTE phát đồng thời. Cầu chì vẫn cần xác nhận đặc tuyến, định mức cắt DC và dòng khởi động. Xác nhận đúng carrier LTE, chân nguồn/UART và nguồn anten. Các điều kiện thử nghiệm chi tiết nằm trong hồ sơ phần cứng kèm theo.

Bản kiểm tra dữ liệu CAD và dữ liệu xuất không thay thế thử nghiệm trên bo thật.
