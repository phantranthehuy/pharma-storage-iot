# BK Presentation Template

Template LaTeX cho báo cáo / bảo vệ luận văn theo phong cách Đại học Bách Khoa TP.HCM (HCMUT), sử dụng Beamer.

---

## Mục lục

1. [Cài đặt môi trường](#1-cài-đặt-môi-trường)
2. [Cấu hình VSCode](#2-cấu-hình-vscode)
3. [Cấu trúc project](#3-cấu-trúc-project)
4. [Sử dụng template](#4-sử-dụng-template)
5. [Các lệnh và packages có sẵn](#5-các-lệnh-và-packages-có-sẵn)
6. [Thêm tài liệu tham khảo](#6-thêm-tài-liệu-tham-khảo)
7. [Compile và xuất PDF](#7-compile-và-xuất-pdf)
8. [Lưu ý quan trọng](#8-lưu-ý-quan-trọng)

---

## 1. Cài đặt môi trường

### 1.1 Cài TeX Distribution

Đây là "engine" để biên dịch file `.tex` ra PDF. Cần cài **một trong các bản** sau:

| Hệ điều hành | Distribution | Link tải |
|---|---|---|
| Ubuntu / Debian | TeX Live | `sudo apt install texlive-full` |
| Windows | TeX Live | https://tug.org/texlive |
| macOS | MacTeX | https://tug.org/mactex |

> **Lưu ý:** Nên cài bản `full` để có đầy đủ packages. Quá trình cài có thể mất 30–60 phút và ~5GB dung lượng.

Sau khi cài xong, kiểm tra bằng lệnh trong terminal:
```bash
lualatex --version
```

### 1.2 Cài VSCode

Tải tại: https://code.visualstudio.com

### 1.3 Cài Extension LaTeX Workshop

Trong VSCode:
1. Mở **Extensions** (`Ctrl+Shift+X`)
2. Tìm **LaTeX Workshop** (tác giả: James Yu)
3. Nhấn **Install**

Extension này cung cấp:
- Tự động compile khi lưu file
- Preview PDF ngay trong VSCode
- Gợi ý lệnh LaTeX, snippets
- Highlight lỗi trực tiếp trong editor
- SyncTeX: click vào PDF để nhảy đến dòng code tương ứng

---

## 2. Cấu hình VSCode

Template này dùng **LuaLaTeX** (thay vì pdfLaTeX mặc định). Cần cấu hình LaTeX Workshop để dùng đúng compiler.

Tạo file `.vscode/settings.json` trong thư mục project với nội dung:

```json
{
  "latex-workshop.latex.recipes": [
    {
      "name": "latexmk (lualatex)",
      "tools": ["latexmk-lualatex"]
    }
  ],
  "latex-workshop.latex.tools": [
    {
      "name": "latexmk-lualatex",
      "command": "latexmk",
      "args": [
        "-synctex=1",
        "-interaction=nonstopmode",
        "-file-line-error",
        "-lualatex",
        "-outdir=%OUTDIR%",
        "%DOC%"
      ]
    }
  ],
  "latex-workshop.view.pdf.viewer": "tab"
}
```

> Sau khi lưu file này, mở lại VSCode để cài đặt có hiệu lực.

---

## 3. Cấu trúc project

```
bk-presentation-template/
│
├── main.tex                    ← File CHÍNH, chỉnh sửa thông tin ở đây
├── bkpresentation.cls          ← Class file (không cần sửa)
├── references.bib              ← Danh sách tài liệu tham khảo
│
├── images/
│   ├── FrontBackground.pdf     ← Background trang bìa
│   ├── Background.pdf          ← Background slide thường
│   ├── Background_content.pdf  ← Background slide Table of Contents
│   └── End.pdf                 ← Background slide kết thúc
│
└── sections/
    ├── introduction.tex        ← Phần Giới thiệu
    ├── preliminaries.tex       ← Phần Kiến thức nền
    ├── related_works.tex       ← Phần Nghiên cứu liên quan
    ├── proposed_method.tex     ← Phần Phương pháp đề xuất
    ├── experiments.tex         ← Phần Thực nghiệm
    └── conclusion.tex          ← Phần Kết luận
```

### Vai trò từng file

| File | Vai trò |
|---|---|
| `main.tex` | Điểm vào của toàn bộ project. Khai báo thông tin trang bìa, thứ tự các section, slide mở đầu/kết thúc |
| `bkpresentation.cls` | Định nghĩa toàn bộ style, màu sắc, packages — không cần và không nên sửa |
| `references.bib` | Chứa thông tin các tài liệu tham khảo theo định dạng BibTeX |
| `sections/*.tex` | Mỗi file là một chương/phần của bài thuyết trình |
| `images/` | Chứa ảnh nền (background) cho từng loại slide |

---

## 4. Sử dụng template

### 4.1 Bước 1 — Điền thông tin trang bìa

Mở `main.tex` và chỉnh phần đầu file:

```latex
\title[Short Title]                          % Tiêu đề ngắn (hiện ở footer)
{\textbf{GRADUATE THESIS}\\\textbf{Thesis Title}}  % Tiêu đề đầy đủ trên slide

\subtitle{}                                  % Tiêu đề phụ (để trống nếu không có)

\author[Student Name]{
  Supervisor: Lecturer Name\\                % Tên giảng viên hướng dẫn
  Student: Student Name - ID                 % Tên và MSSV của bạn
}

\institute[HCMUT]{
  Faculty of ...\\                           % Tên khoa
  Ho Chi Minh City University of Technology\\
  Vietnam National University Ho Chi Minh City
}

\date[January 2024]{January $01^{st}$ 2024} % Ngày báo cáo
```

### 4.2 Bước 2 — Viết nội dung từng section

Mở file tương ứng trong `sections/`, ví dụ `sections/introduction.tex`:

```latex
\section{Introduction}        % Tên section — sẽ hiện trong TOC và footer

\begin{frame}
  \frametitle{Motivation}     % Tiêu đề slide

  Nội dung slide ở đây...

\end{frame}
```

**Cú pháp slide cơ bản:**

```latex
% Slide với bullet points
\begin{frame}
  \frametitle{Tiêu đề}
  \begin{itemize}
    \item Điểm thứ nhất
    \item Điểm thứ hai
    \begin{itemize}
      \item Sub-item
    \end{itemize}
  \end{itemize}
\end{frame}

% Slide với danh sách đánh số
\begin{frame}
  \frametitle{Tiêu đề}
  \begin{enumerate}
    \item Bước 1
    \item Bước 2
  \end{enumerate}
\end{frame}

% Slide có hiệu ứng xuất hiện từng dòng
\begin{frame}
  \frametitle{Tiêu đề}
  \begin{itemize}
    \item Dòng 1 \pause      % \pause: click tiếp theo mới hiện dòng sau
    \item Dòng 2 \pause
    \item Dòng 3
  \end{itemize}
\end{frame}

% Slide chia 2 cột
\begin{frame}
  \frametitle{Tiêu đề}
  \begin{columns}
    \begin{column}{0.5\textwidth}
      Cột trái
    \end{column}
    \begin{column}{0.5\textwidth}
      Cột phải
    \end{column}
  \end{columns}
\end{frame}
```

**Chèn hình ảnh:**

```latex
\begin{frame}
  \frametitle{Tiêu đề}
  \begin{figure}
    \centering
    \includegraphics[width=0.6\textwidth]{images/ten_anh.png}
    \caption{Chú thích hình}
  \end{figure}
\end{frame}
```

**Chèn bảng:**

```latex
\begin{frame}
  \frametitle{Tiêu đề}
  \begin{table}
    \centering
    \begin{tabular}{lcc}
      \toprule
      Tên & Giá trị 1 & Giá trị 2 \\
      \midrule
      Phương pháp A & 0.85 & 0.90 \\
      Phương pháp B & 0.88 & 0.92 \\
      \bottomrule
    \end{tabular}
    \caption{Chú thích bảng}
  \end{table}
\end{frame}
```

**Chèn công thức toán:**

```latex
\begin{frame}
  \frametitle{Tiêu đề}

  Công thức inline: $E = mc^2$

  Công thức trên dòng riêng:
  \[
    \mathcal{L} = \sum_{i=1}^{N} \ell(y_i, \hat{y}_i)
  \]

  Công thức có số thứ tự:
  \begin{equation}
    f(x) = \frac{1}{\sigma\sqrt{2\pi}} e^{-\frac{(x-\mu)^2}{2\sigma^2}}
  \end{equation}
\end{frame}
```

### 4.3 Bước 3 — Thêm/bỏ section trong main.tex

Mặc định template có 6 section. Để thêm section mới:

1. Tạo file `sections/ten_section.tex`
2. Thêm vào `main.tex`:
```latex
\input{sections/ten_section}
```

Để bỏ một section, comment lại dòng `\input`:
```latex
% \input{sections/related_works}   % tạm ẩn section này
```

### 4.4 Bước 4 — Chỉnh slide mở đầu và kết thúc

**Slide dedication** (ngay sau trang bìa) trong `main.tex`:
```latex
\begin{frame}
  \vspace{1cm}
  To anyone you love...\\         % Lời đề tặng
  \begin{flushright}
    Your Name
  \end{flushright}
\end{frame}
```

**Slide THE END** trong `main.tex`:
```latex
\begin{frame}
  \color{white}
  \centering
  \vspace{1cm}
  \textbf{\Huge{- THE END -}}\\
  \vspace{0.2cm}
  \textit{\Large{Thank you for your attention}}\\
  \vspace{15pt}
  Acknowledgements:\\
  I want to...\\                   % Lời cảm ơn
  \vspace{20pt}
  Contact:\\
  huy.phantgk@hcmut.edu.vn           % Email liên hệ
\end{frame}
```

---

## 5. Các lệnh và packages có sẵn

### 5.1 Lệnh background (định nghĩa sẵn trong class)

| Lệnh | Dùng cho |
|---|---|
| `\setfrontbackground` | Slide trang bìa |
| `\setmainbackground` | Các slide nội dung thông thường |
| `\setcontentbackground` | Slide Table of Contents |
| `\setendbackground` | Slide kết thúc |

### 5.2 Lệnh toán học tùy chỉnh

| Lệnh | Kết quả |
|---|---|
| `\mathbi{x}` | Vector/ma trận in đậm nghiêng: **_x_** |
| `\nicefrac{1}{2}` | Phân số inline nhỏ gọn: ¹⁄₂ |

### 5.3 Packages được nạp sẵn

| Package | Dùng để làm gì |
|---|---|
| `amsmath`, `amsfonts`, `mathtools` | Công thức toán nâng cao |
| `dsfont` | Ký hiệu tập hợp: `\mathds{R}`, `\mathds{N}` |
| `stmaryrd` | Ký hiệu logic, lý thuyết tập hợp |
| `graphicx` | Chèn hình ảnh |
| `tikz` | Vẽ đồ thị, sơ đồ |
| `subcaption` | Hình ảnh có sub-caption (a), (b) |
| `xcolor`, `colortbl` | Màu sắc, tô màu bảng |
| `booktabs` | Bảng đẹp với `\toprule`, `\midrule`, `\bottomrule` |
| `diagbox` | Ô chéo trong bảng |
| `multicol` | Nhiều cột |
| `algorithm2e` | Pseudocode / thuật toán |
| `natbib` | Trích dẫn tài liệu |
| `forest` | Cây (tree diagram) |
| `comment` | Comment nhiều dòng với `\begin{comment}...\end{comment}` |

---

## 6. Thêm tài liệu tham khảo

### 6.1 Thêm vào references.bib

Mở `references.bib` và thêm entry theo định dạng BibTeX:

```bibtex
% Bài báo khoa học
@article{author2024title,
  author  = {Nguyen, Van A and Tran, Thi B},
  title   = {Tên bài báo},
  journal = {Tên tạp chí},
  year    = {2024},
  volume  = {10},
  pages   = {1--20},
}

% Sách
@book{lecun2015deep,
  author    = {LeCun, Yann and Bengio, Yoshua and Hinton, Geoffrey},
  title     = {Deep Learning},
  publisher = {MIT Press},
  year      = {2015},
}

% Hội nghị (conference paper)
@inproceedings{vaswani2017attention,
  author    = {Vaswani, Ashish and others},
  title     = {Attention is All You Need},
  booktitle = {Advances in Neural Information Processing Systems},
  year      = {2017},
}
```

> **Tip:** Google Scholar có nút "Cite" → "BibTeX" để copy sẵn định dạng.

### 6.2 Trích dẫn trong slide

```latex
Phương pháp đề xuất bởi \cite{vaswani2017attention} đã...

% Trích dẫn nhiều tài liệu cùng lúc
\cite{author2024title, lecun2015deep}
```

Slide References cuối bài sẽ tự động hiển thị danh sách tài liệu được trích dẫn.

---

## 7. Compile và xuất PDF

### 7.1 Compile trong VSCode

- **Tự động:** Nhấn `Ctrl+S` để lưu → LaTeX Workshop tự compile
- **Thủ công:** `Ctrl+Shift+P` → gõ `LaTeX: Build with Recipe` → chọn `latexmk (lualatex)`
- **Xem PDF:** `Ctrl+Alt+V` hoặc click icon PDF ở góc trên phải editor

### 7.2 Số lần compile cần thiết

| Trường hợp | Số lần compile |
|---|---|
| Thay đổi nội dung thông thường | 1 lần |
| Thay đổi TOC, thêm/xóa section | 2 lần |
| Thêm tài liệu tham khảo mới | Compile LaTeX → BibTeX → LaTeX → LaTeX |

> **latexmk tự động xử lý** việc compile nhiều lần, nên thường không cần lo vấn đề này khi dùng VSCode.

### 7.3 Compile từ terminal

```bash
latexmk -lualatex -synctex=1 main.tex
```

Dọn file tạm sau khi compile:
```bash
latexmk -c
```

---

## 8. Lưu ý quan trọng

### Tên file phân biệt chữ hoa/thường (Linux/Mac)

Trên Linux và Mac, `End.pdf` và `end.pdf` là **hai file khác nhau**. Kiểm tra tên file trong thư mục `images/` phải khớp chính xác với những gì khai báo trong `bkpresentation.cls`.

### Không sửa bkpresentation.cls (trừ khi cần thiết)

File này định nghĩa toàn bộ style của template. Thay đổi sai có thể khiến toàn bộ template bị lỗi.

### File tạm (.aux, .log, .nav, ...)

LaTeX sinh ra nhiều file tạm trong quá trình compile. Các file này **không cần commit** vào git. Thêm vào `.gitignore`:

```
*.aux
*.log
*.nav
*.out
*.snm
*.synctex.gz
*.toc
*.bbl
*.blg
*.fls
*.fdb_latexmk
```

### Xử lý lỗi thường gặp

| Lỗi | Nguyên nhân | Cách xử lý |
|---|---|---|
| `Undefined control sequence` | Dùng lệnh chưa được khai báo hoặc sai tên | Kiểm tra lại tên lệnh, đảm bảo package tương ứng đã được nạp |
| `File not found` | Đường dẫn ảnh sai | Kiểm tra tên file và vị trí trong thư mục `images/` |
| `Missing $ inserted` | Ký tự toán học dùng ngoài môi trường math | Bọc trong `$...$` hoặc `\(...\)` |
| TOC không cập nhật | Cần compile lại | Compile thêm 1–2 lần nữa |
| PDF không cập nhật | PDF đang mở bằng phần mềm khác | Đóng file PDF bên ngoài lại |
