const r = require('express').Router();
const bcrypt = require('bcryptjs');
const db = require('../db');

r.get('/roles', async (req, res) => res.json((await db.query('SELECT ma_vai_tro, ma_code, ten_vai_tro FROM VaiTro ORDER BY ma_vai_tro'))[0]));

// Tạo tài khoản cho nhân viên (UC03)
r.post('/', async (req, res) => {
  const { ma_nv, ten_dang_nhap, mat_khau, ma_vai_tro } = req.body || {};
  if (!ma_nv || !ma_vai_tro) return res.status(400).json({ error: 'Vui lòng chọn nhân viên và vai trò' });
  if (!/^[a-zA-Z0-9_]{4,30}$/.test(ten_dang_nhap || '')) return res.status(400).json({ error: 'Tên đăng nhập 4–30 ký tự, chỉ gồm chữ không dấu, số, dấu gạch dưới' });
  if (!mat_khau || mat_khau.length < 6) return res.status(400).json({ error: 'Mật khẩu tối thiểu 6 ký tự' });
  const [[nv]] = await db.query('SELECT trang_thai FROM NhanVien WHERE ma_nv=?', [ma_nv]);
  if (!nv || nv.trang_thai !== 'dang_lam') return res.status(400).json({ error: 'Nhân viên không tồn tại hoặc đã nghỉ việc' });
  const [[ex]] = await db.query('SELECT ma_tk FROM TaiKhoan WHERE ma_nv=? OR ten_dang_nhap=?', [ma_nv, ten_dang_nhap]);
  if (ex) return res.status(409).json({ error: 'Nhân viên đã có tài khoản hoặc tên đăng nhập đã tồn tại' });
  await db.query('INSERT INTO TaiKhoan (ten_dang_nhap, mat_khau_hash, ma_nv, ma_vai_tro) VALUES (?,?,?,?)', [ten_dang_nhap, await bcrypt.hash(mat_khau, 10), ma_nv, ma_vai_tro]);
  res.status(201).json({ ok: true });
});

// Đổi vai trò / khóa / mở khóa (không áp dụng cho chính mình)
r.patch('/:id', async (req, res) => {
  const [[t]] = await db.query('SELECT ma_nv FROM TaiKhoan WHERE ma_tk=?', [req.params.id]);
  if (!t) return res.status(404).json({ error: 'Không tìm thấy tài khoản' });
  if (t.ma_nv === req.user.id) return res.status(400).json({ error: 'Không thể tự đổi vai trò hoặc khóa tài khoản của chính mình' });
  const { ma_vai_tro, trang_thai } = req.body || {};
  if (ma_vai_tro !== undefined) await db.query('UPDATE TaiKhoan SET ma_vai_tro=? WHERE ma_tk=?', [ma_vai_tro, req.params.id]);
  if (trang_thai !== undefined) {
    if (!['hoat_dong', 'khoa'].includes(trang_thai)) return res.status(400).json({ error: 'Trạng thái không hợp lệ' });
    await db.query('UPDATE TaiKhoan SET trang_thai=? WHERE ma_tk=?', [trang_thai, req.params.id]);
  }
  res.json({ ok: true });
});

r.post('/:id/reset-password', async (req, res) => {
  const mk = (req.body || {}).mat_khau;
  if (!mk || mk.length < 6) return res.status(400).json({ error: 'Mật khẩu mới tối thiểu 6 ký tự' });
  await db.query('UPDATE TaiKhoan SET mat_khau_hash=? WHERE ma_tk=?', [await bcrypt.hash(mk, 10), req.params.id]);
  res.json({ ok: true });
});
module.exports = r;
