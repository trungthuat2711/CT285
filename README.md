# Hệ thống quản lý nhà hàng – Nhóm 6 (CT285)

React + Vite + Tailwind CSS + shadcn/ui | Node.js + Express | MySQL | JWT

## 1. Cần cài trước
- Node.js 20 trở lên (khuyến nghị bản LTS, https://nodejs.org)
- MySQL 8 (hoặc XAMPP/MariaDB đang chạy)
- Git (https://git-scm.com)

## 2. Lấy code và cài đặt
```
git clone https://github.com/trungthuat2711/CT285.git
cd CT285
```

### Cơ sở dữ liệu
1. Khởi động MySQL, mở phpMyAdmin, chọn **Import** và nhập file `backend/schema.sql`. File sẽ tạo CSDL `quanly_nhahang` cùng dữ liệu nền.
2. Chỉ import schema khi tạo CSDL lần đầu. Nếu đang có CSDL cần giữ dữ liệu, không import lại; xem hướng dẫn migration bên dưới.

### Backend
```
cd backend
copy .env.example .env        (macOS/Linux: cp .env.example .env)
```
Mở file `.env` vừa tạo (Windows: `notepad .env`), điền cấu hình MySQL **của máy bạn** vào `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`; để trống `DB_PASSWORD` nếu MySQL không có mật khẩu. Đổi `JWT_SECRET` thành chuỗi bí mật riêng của bạn. Không dùng chung file `.env` qua Git.

SMTP là tùy chọn để chạy ứng dụng; chỉ cần cấu hình nếu muốn gửi email khôi phục mật khẩu. Điền `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` và `SMTP_FROM`. Với Gmail, dùng App Password thay cho mật khẩu đăng nhập. `MANAGER_EMAIL` có thể được đặt trước khi chạy seed lần đầu để gán email khôi phục cho tài khoản quản lý.
```
npm install
npm run seed      (tạo 4 tài khoản mẫu, chỉ cần chạy một lần)
npm run dev       (API chạy ở http://localhost:5000)
```

### Frontend (mở cửa sổ terminal khác)
```
cd frontend
npm install
npm run dev       (mở http://localhost:5173)
```

Tài khoản mẫu (mật khẩu 123456): `quanly`, `phucvu`, `bep`, `thungan`

### Cập nhật CSDL hiện có để dùng quên mật khẩu
Nếu CSDL đã được tạo trước đây, chạy một lần file `backend/migrations/20261203_password_reset.sql` trên MySQL. CSDL mới tạo bằng `backend/schema.sql` đã có sẵn các cột/bảng này. Quản lý cần nhập email khôi phục cho nhân viên tại trang **Nhân viên**; email phải là duy nhất. Với tài khoản quản lý cũ chưa có email, người có quyền cập nhật nhân viên hoặc CSDL cần gán email trước. Liên kết khôi phục hết hạn sau 15 phút và chỉ dùng một lần.

## 3. Kiểm thử API tự động
Bật backend rồi chạy trong thư mục `backend`:
```
node tests/api-test.js            (kiểm thử, tạo dữ liệu TEST)
node tests/cleanup-test-data.js   (dọn dữ liệu TEST sau khi chạy xong)
```

## 4. Quy tắc làm việc nhóm
- **Không** đưa lên Git: file `.env`, thư mục `node_modules`, `frontend/dist`, `backend/uploads` (đã chặn trong `.gitignore`).
- Mỗi người làm trên nhánh riêng (ví dụ `loc/dat-ban`, `tai/bao-cao`), xong thì tạo Pull Request vào nhánh `main` để người khác xem lại.
- Trước khi bắt đầu làm: `git pull`. Trước khi đẩy: `git pull` rồi chạy thử ứng dụng.
- Muốn đổi cấu trúc CSDL: sửa `backend/schema.sql` và báo cả nhóm chạy lại (mỗi máy có CSDL riêng).
- Ảnh món ăn lưu ở máy mỗi người; không đồng bộ qua Git.

## 5. Cấu trúc
- `backend/src/routes`: 10 nhóm API (auth, staff, accounts, tables, reservations, menu, orders, promotions, invoices, reports)
- `backend/src/middleware/auth.js`: xác thực JWT, kiểm tra vai trò
- `backend/schema.sql`: tạo CSDL và dữ liệu mẫu
- `frontend/src/pages`: các trang giao diện; `frontend/src/components`: thành phần dùng chung
