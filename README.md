# Hệ thống quản lý nhà hàng – Nhóm 6 (CT285)

React + Vite + Tailwind CSS + shadcn/ui | Node.js + Express | MySQL | JWT

## 1. Cần cài trước
- Node.js 18 trở lên (https://nodejs.org)
- MySQL 8 (hoặc XAMPP/MariaDB đang chạy)
- Git (https://git-scm.com)

## 2. Lấy code và cài đặt
```
git clone <đường-dẫn-repo-của-nhóm>
cd nhahang-app
```

### Cơ sở dữ liệu
1. Mở MySQL (phpMyAdmin hoặc dòng lệnh) và chạy toàn bộ file `backend/schema.sql` (file tự tạo CSDL `quanly_nhahang`).
   Dòng lệnh: `mysql -u root -p < backend/schema.sql`
2. Chỉ chạy **một lần**. Muốn làm lại thì xóa CSDL `quanly_nhahang` rồi chạy lại.

### Backend
```
cd backend
copy .env.example .env        (macOS/Linux: cp .env.example .env)
```
Mở file `.env` vừa tạo, điền mật khẩu MySQL của **máy bạn** vào `DB_PASSWORD` (để trống nếu MySQL không có mật khẩu) và đổi `JWT_SECRET` thành chuỗi bất kỳ.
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
