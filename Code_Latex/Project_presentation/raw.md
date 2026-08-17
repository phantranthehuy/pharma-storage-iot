#### Slide 1: Tiêu đề (Copy y xì trang bìa)
*   **Tiêu đề:** PHÁT TRIỂN WEB APP PHƯƠNG PHÁP ĐƠN HÌNH ỨNG DỤNG CHO HỌC TẬP
*   **Thông tin:** Tên SV: Phan Trần Thế Huy, MSSV: 2211259, Tên GVHD: Hồ Thanh Phương.
**Ngày thuyết trình:** tháng 4 năm 2026
** Môn học:** Kỹ thuật ra quyết định, bộ môn cung cấp điện, khoa Điện - điện tử
*   *(Mẹo: Chèn cái logo trường Bách Khoa thật to và rõ nét).*

#### Slide 2: Đặt vấn đề (Tại sao lại làm đề tài này?)
*   *Gạch đầu dòng (Ngắn gọn):*
    *   Giải tay quy hoạch tuyến tính (LP): Mất thời gian, dễ tính sai ma trận.
    *   Dùng phần mềm chuyên nghiệp (Solvers): Hoạt động như "Hộp đen" (Black-box), chỉ ra kết quả, không rõ các bước $\rightarrow$ Gây khó khăn cho việc dạy và học.
*   **Chốt lại:** Cần một công cụ VỪA minh bạch các bước (để học), VỪA chạy nhanh (để thực tế).

#### Slide 3: Giải pháp đề xuất - Kiến trúc Dual-mode
*   *Text:* Hệ thống phân định tuyến 2 chế độ giải (Mode Routing).
*   *Cắt hình dán vào:* **Cắt Hình 4.1 (Lưu đồ định tuyến chế độ giải - Trang 17)** dán vào giữa slide.

#### Slide 4: Công nghệ & Kiến trúc hệ thống
*   *Gạch đầu dòng:*
    *   **Frontend:** Dash, Bootstrap, KaTeX (Render công thức toán đẹp mắt).
    *   **Backend:** FastAPI (Xử lý đa luồng, nhanh, sinh tài liệu tự động).
    *   **Lõi thuật toán:** Python, NumPy (Xử lý ma trận).
*   *Cắt hình dán vào:* **Cắt Hình 4.2 (Lưu đồ tổng quan hệ thống - Trang 17)** để minh họa dòng chảy dữ liệu.

#### Slide 5: Lõi Thuật toán (Đảm bảo tính chính xác)
*(Đầy là slide lấy điểm kỹ thuật, chỉ cần gạch 3 dòng)*
*   **Xử lý khởi tạo:** Dùng phương pháp **Hai Pha (Two-Phase)** thay cho Big-M để tránh sai số máy tính.
*   **Chống lặp vòng vô hạn:** Tích hợp **Quy tắc Bland (Bland’s Rule)** xử lý triệt để các bài toán suy biến.
*   **Bảo vệ hệ thống:** Guardrails giới hạn số ô ma trận và Soft-timeout (Tránh sập Web).

#### Slide 6: Chế độ Học tập (Learning Mode)
*   *Text:* Minh bạch toàn bộ quá trình biến đổi đại số.
*   *Cắt hình dán vào:* **Cắt Hình 5.3 (Trang 38 - Kết quả hiển thị Learning Mode)** và **Hình 5.6 (Trang 41 - Khối diễn giải đại số)**.
*   *Khi thuyết trình nói:* "Ở chế độ này, Web sẽ hiện từng bảng Simplex, chỉ rõ đâu là biến vào, biến ra (pivot) và giải thích bằng chữ để sinh viên dễ hiểu."

#### Slide 7: Chế độ Vận hành (Production Mode)
*   *Text:* Tốc độ cao, tinh gọn, ứng dụng thực tế. Sử dụng thuật toán **Revised Simplex** (Đơn hình chỉnh lý).
*   *Cắt hình dán vào:* **Cắt Hình 5.7 (Trang 42 - Panel trạng thái)** và **Hình 5.8 (Trang 43 - Báo cáo độ nhạy)**.
*   *Khi thuyết trình nói:* "Chế độ này bỏ qua các bước trung gian, trả thẳng về nghiệm, số vòng lặp và báo cáo độ nhạy (Sensitivity Report) cho doanh nghiệp."

#### Slide 8: Demo Trực tiếp (Rất quan trọng)
*   *Cắt hình dán vào:* **Cắt cái Mã QR (Trang 36)** dán thật to vào giữa màn hình.
*   *Khi thuyết trình nói:* "Mời quý thầy cô quét mã QR trên màn hình để truy cập trực tiếp vào hệ thống Web đang chạy live của em." 
*   *(Nếu có thời gian, bạn có thể escape ra khỏi slide và bấm giải thử 1 bài max nhanh trên Web cho thầy cô xem).*

#### Slide 9: Đánh giá Hiệu năng (Chứng minh nó chạy tốt)
*   *Gạch đầu dòng:* Đã vượt qua 35/35 kịch bản kiểm thử (Smoke tests).
*   *Cắt hình dán vào:* **Cắt Bảng 5.3 (Kết quả benchmark - Trang 44)**.
*   *Khi thuyết trình nói:* "Như thầy cô thấy, khi quy mô bài toán tăng lên (bài toán Large), chế độ Production chạy **nhanh hơn gần 4 lần (3.896x)** so với chế độ Learning. Điều này chứng minh thuật toán Revised Simplex đã được cài đặt tối ưu."

#### Slide 10: Kết luận & Hướng phát triển
*   *Gạch đầu dòng:*
    *   Đã hoàn thành: Xây dựng thành công kiến trúc 2 luồng giải, giao diện trực quan, thuật toán chạy đúng mọi trạng thái (Optimal, Infeasible, Unbounded).
    *   Hướng phát triển tới: Tích hợp giải Quy hoạch nguyên (ILP) và thuật toán Điểm trong (Interior Point); Cho phép import dữ liệu từ Excel/CSV.

#### Slide 11: Q&A
*   Ghi chữ: Cảm ơn quý thầy cô đã lắng nghe.
*   Mời thầy cô đặt câu hỏi.
