// Dọn dữ liệu thử do api-test.js tạo ra (bàn TEST-..., món "TEST ...", nhân viên/tài khoản "TEST NV ...").
// Chạy trong thư mục backend:  node tests/cleanup-test-data.js   (dùng đúng cấu hình CSDL trong backend/.env, không cần MySQL Workbench)
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });
const db = require('../src/db');
const { xoaAnh } = require('../src/upload');

const STEPS = [
  ['Chi tiết đơn hàng của bàn TEST', "DELETE ct FROM ChiTietDonHang ct JOIN DonHang d ON d.ma_dh = ct.ma_dh JOIN Ban b ON b.ma_ban = d.ma_ban WHERE b.ten_ban LIKE 'TEST-%'"],
  ['Hóa đơn của bàn TEST', "DELETE h FROM HoaDon h JOIN DonHang d ON d.ma_dh = h.ma_dh JOIN Ban b ON b.ma_ban = d.ma_ban WHERE b.ten_ban LIKE 'TEST-%'"],
  ['Đơn hàng của bàn TEST', "DELETE d FROM DonHang d JOIN Ban b ON b.ma_ban = d.ma_ban WHERE b.ten_ban LIKE 'TEST-%'"],
  ['Phiếu đặt bàn của bàn TEST', "DELETE x FROM DatBan x JOIN Ban b ON b.ma_ban = x.ma_ban WHERE b.ten_ban LIKE 'TEST-%'"],
  ['Bàn TEST', "DELETE FROM Ban WHERE ten_ban LIKE 'TEST-%'"],
  ['Khách đặt bàn thử', "DELETE FROM KhachHang WHERE ho_ten = 'Khách TEST' AND ma_kh NOT IN (SELECT ma_kh FROM DatBan)"],
  ['Món ăn TEST', "DELETE FROM MonAn WHERE ten_mon LIKE 'TEST %' AND ma_mon NOT IN (SELECT ma_mon FROM ChiTietDonHang)"],
  ['Tài khoản TEST', "DELETE t FROM TaiKhoan t JOIN NhanVien n ON n.ma_nv = t.ma_nv WHERE n.ho_ten LIKE 'TEST NV %'"],
  ['Nhân viên TEST', "DELETE FROM NhanVien WHERE ho_ten LIKE 'TEST NV %' AND ma_nv NOT IN (SELECT ma_nv FROM TaiKhoan) AND ma_nv NOT IN (SELECT ma_nv FROM DonHang) AND ma_nv NOT IN (SELECT ma_nv FROM DatBan) AND ma_nv NOT IN (SELECT ma_nv FROM HoaDon)"]
];

(async () => {
  // xóa file ảnh của các món TEST trước khi xóa dòng dữ liệu
  const [imgs] = await db.query("SELECT hinh_anh FROM MonAn WHERE ten_mon LIKE 'TEST %' AND hinh_anh IS NOT NULL");
  imgs.forEach((r) => xoaAnh(r.hinh_anh));
  for (const [name, sql] of STEPS) {
    const [r] = await db.query(sql);
    console.log(String(r.affectedRows).padStart(3), 'dòng –', name);
  }
  console.log('Xong. Dữ liệu thật (bàn, món, tài khoản mẫu, hóa đơn của bạn) không bị đụng tới.');
  process.exit(0);
})().catch((e) => { console.error('Lỗi:', e.message); process.exit(1); });
