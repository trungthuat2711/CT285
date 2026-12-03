require('dotenv').config();
const bcrypt = require('bcryptjs');
const db = require('./db');
const USERS = [
  ['quanly', 'Nguyễn Văn Quản', 'ql'], ['phucvu', 'Trần Thị Phục', 'pv'],
  ['bep', 'Lê Văn Bếp', 'bep'], ['thungan', 'Phạm Thị Thu', 'tn']
];
(async () => {
  const hash = await bcrypt.hash('123456', 10);
  for (const [u, name, code] of USERS) {
    const [[ex]] = await db.query('SELECT ma_tk FROM TaiKhoan WHERE ten_dang_nhap=?', [u]);
    if (ex) continue;
    const email = code === 'ql' ? process.env.MANAGER_EMAIL || null : null;
    const [nv] = await db.query('INSERT INTO NhanVien (ho_ten, ngay_vao_lam, email) VALUES (?, CURDATE(), ?)', [name, email]);
    await db.query('INSERT INTO TaiKhoan (ten_dang_nhap, mat_khau_hash, ma_nv, ma_vai_tro) SELECT ?, ?, ?, ma_vai_tro FROM VaiTro WHERE ma_code=?', [u, hash, nv.insertId, code]);
  }
  console.log('Đã tạo tài khoản mẫu (mật khẩu: 123456): ' + USERS.map(x => x[0]).join(', '));
  process.exit(0);
})().catch(e => { console.error(e.message); process.exit(1); });
