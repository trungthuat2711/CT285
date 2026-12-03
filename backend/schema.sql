CREATE DATABASE IF NOT EXISTS quanly_nhahang CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE quanly_nhahang;

CREATE TABLE VaiTro (
  ma_vai_tro INT AUTO_INCREMENT PRIMARY KEY,
  ma_code VARCHAR(10) NOT NULL UNIQUE,            -- ql, pv, bep, tn (dùng trong JWT)
  ten_vai_tro VARCHAR(50) NOT NULL,
  mo_ta VARCHAR(200)
);
CREATE TABLE NhanVien (
  ma_nv INT AUTO_INCREMENT PRIMARY KEY,
  ho_ten VARCHAR(100) NOT NULL, sdt VARCHAR(15), email VARCHAR(254) UNIQUE, ngay_sinh DATE, dia_chi VARCHAR(200),
  ngay_vao_lam DATE, trang_thai ENUM('dang_lam','nghi_viec') NOT NULL DEFAULT 'dang_lam'
);
CREATE TABLE TaiKhoan (
  ma_tk INT AUTO_INCREMENT PRIMARY KEY,
  ten_dang_nhap VARCHAR(50) NOT NULL UNIQUE, mat_khau_hash VARCHAR(100) NOT NULL,
  ma_nv INT NOT NULL UNIQUE, ma_vai_tro INT NOT NULL,
  trang_thai ENUM('hoat_dong','khoa') NOT NULL DEFAULT 'hoat_dong',
  FOREIGN KEY (ma_nv) REFERENCES NhanVien(ma_nv), FOREIGN KEY (ma_vai_tro) REFERENCES VaiTro(ma_vai_tro)
);
CREATE TABLE PasswordResetToken (
  ma_reset BIGINT AUTO_INCREMENT PRIMARY KEY,
  ma_tk INT NOT NULL,
  token_hash CHAR(64) NOT NULL UNIQUE,
  expires_at DATETIME NOT NULL,
  used_at DATETIME NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ma_tk) REFERENCES TaiKhoan(ma_tk) ON DELETE CASCADE,
  INDEX idx_password_reset_account_created (ma_tk, created_at)
);
CREATE TABLE KhuVuc (ma_khu_vuc INT AUTO_INCREMENT PRIMARY KEY, ten_khu_vuc VARCHAR(50) NOT NULL);
CREATE TABLE Ban (
  ma_ban INT AUTO_INCREMENT PRIMARY KEY, ten_ban VARCHAR(30) NOT NULL, so_cho INT NOT NULL CHECK (so_cho > 0),
  ma_khu_vuc INT NOT NULL, trang_thai ENUM('trong','da_dat','co_khach') NOT NULL DEFAULT 'trong',
  FOREIGN KEY (ma_khu_vuc) REFERENCES KhuVuc(ma_khu_vuc)
);
CREATE TABLE KhachHang (ma_kh INT AUTO_INCREMENT PRIMARY KEY, ho_ten VARCHAR(100) NOT NULL, sdt VARCHAR(15));
CREATE TABLE DatBan (
  ma_dat_ban INT AUTO_INCREMENT PRIMARY KEY, ma_ban INT NOT NULL, ma_kh INT NOT NULL, ma_nv INT NOT NULL,
  thoi_gian_den DATETIME NOT NULL, so_nguoi INT NOT NULL CHECK (so_nguoi > 0), ghi_chu VARCHAR(200),
  trang_thai ENUM('cho','da_nhan','huy') NOT NULL DEFAULT 'cho',
  FOREIGN KEY (ma_ban) REFERENCES Ban(ma_ban), FOREIGN KEY (ma_kh) REFERENCES KhachHang(ma_kh), FOREIGN KEY (ma_nv) REFERENCES NhanVien(ma_nv)
);
CREATE TABLE DanhMuc (ma_dm INT AUTO_INCREMENT PRIMARY KEY, ten_dm VARCHAR(50) NOT NULL, mo_ta VARCHAR(200));
CREATE TABLE MonAn (
  ma_mon INT AUTO_INCREMENT PRIMARY KEY, ten_mon VARCHAR(100) NOT NULL, ma_dm INT NOT NULL,
  don_gia INT NOT NULL CHECK (don_gia > 0), don_vi_tinh VARCHAR(20) DEFAULT 'phần', hinh_anh VARCHAR(255), mo_ta VARCHAR(255),
  trang_thai ENUM('dang_ban','het','ngung') NOT NULL DEFAULT 'dang_ban',
  FOREIGN KEY (ma_dm) REFERENCES DanhMuc(ma_dm)
);
CREATE TABLE DonHang (
  ma_dh INT AUTO_INCREMENT PRIMARY KEY, ma_ban INT NOT NULL, ma_nv INT NOT NULL,
  thoi_gian_tao DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  trang_thai ENUM('dang_phuc_vu','da_thanh_toan','da_huy') NOT NULL DEFAULT 'dang_phuc_vu', ghi_chu VARCHAR(200),
  FOREIGN KEY (ma_ban) REFERENCES Ban(ma_ban), FOREIGN KEY (ma_nv) REFERENCES NhanVien(ma_nv)
);
CREATE TABLE ChiTietDonHang (
  ma_ctdh INT AUTO_INCREMENT PRIMARY KEY, ma_dh INT NOT NULL, ma_mon INT NOT NULL,
  so_luong INT NOT NULL CHECK (so_luong > 0), don_gia INT NOT NULL, ghi_chu VARCHAR(200),
  trang_thai_mon ENUM('cho_gui','da_gui','dang_che_bien','san_sang','da_phuc_vu','huy') NOT NULL DEFAULT 'cho_gui',
  thoi_gian_gui_bep DATETIME NULL, thoi_gian_xong DATETIME NULL,
  FOREIGN KEY (ma_dh) REFERENCES DonHang(ma_dh), FOREIGN KEY (ma_mon) REFERENCES MonAn(ma_mon)
);
CREATE TABLE KhuyenMai (
  ma_km INT AUTO_INCREMENT PRIMARY KEY, ma_code VARCHAR(20) NOT NULL UNIQUE, ten_km VARCHAR(100) NOT NULL,
  loai ENUM('phan_tram','so_tien') NOT NULL, gia_tri INT NOT NULL, don_toi_thieu INT NOT NULL DEFAULT 0,
  ngay_bat_dau DATE NOT NULL, ngay_ket_thuc DATE NOT NULL, trang_thai ENUM('hoat_dong','ngung') NOT NULL DEFAULT 'hoat_dong'
);
CREATE TABLE HoaDon (
  ma_hd INT AUTO_INCREMENT PRIMARY KEY, ma_dh INT NOT NULL UNIQUE, ma_nv INT NOT NULL, ma_km INT NULL,
  tong_tien INT NOT NULL, tien_giam INT NOT NULL DEFAULT 0, thanh_tien INT NOT NULL,
  phuong_thuc ENUM('tien_mat','chuyen_khoan') NOT NULL, thoi_gian_tt DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (ma_dh) REFERENCES DonHang(ma_dh), FOREIGN KEY (ma_nv) REFERENCES NhanVien(ma_nv), FOREIGN KEY (ma_km) REFERENCES KhuyenMai(ma_km)
);

-- Dữ liệu mẫu (tài khoản được tạo bằng: npm run seed)
INSERT INTO VaiTro (ma_code, ten_vai_tro, mo_ta) VALUES
 ('ql','Quản lý','Quản lý nhà hàng'),('pv','Nhân viên phục vụ','Tiếp khách, gọi món'),
 ('bep','Đầu bếp','Chế biến món'),('tn','Thu ngân','Thanh toán');
INSERT INTO KhuVuc (ten_khu_vuc) VALUES ('Tầng 1'),('Sân vườn');
INSERT INTO Ban (ten_ban, so_cho, ma_khu_vuc) VALUES
 ('Bàn 1',4,1),('Bàn 2',4,1),('Bàn 3',4,1),('Bàn 4',4,1),('Bàn 5',6,1),('Bàn 6',6,2),('Bàn 7',6,2),('Bàn 8',6,2);
INSERT INTO DanhMuc (ten_dm) VALUES ('Khai vị'),('Món chính'),('Đồ uống'),('Tráng miệng');
INSERT INTO MonAn (ten_mon, ma_dm, don_gia) VALUES
 ('Gỏi cuốn',1,35000),('Chả giò',1,40000),('Phở bò',2,55000),('Cơm tấm sườn',2,50000),('Bún chả',2,52000),
 ('Lẩu thái',2,220000),('Trà đá',3,5000),('Nước cam',3,30000),('Cà phê sữa',3,28000),('Chè khúc bạch',4,32000);
INSERT INTO KhuyenMai (ma_code, ten_km, loai, gia_tri, don_toi_thieu, ngay_bat_dau, ngay_ket_thuc) VALUES
 ('GIAM10','Giảm 10%','phan_tram',10,0,'2026-01-01','2026-12-31'),
 ('GIAM20K','Giảm 20.000đ cho đơn từ 100.000đ','so_tien',20000,100000,'2026-01-01','2026-12-31');
