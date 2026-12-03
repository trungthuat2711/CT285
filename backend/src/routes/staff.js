const r = require('express').Router();
const db = require('../db');
const SDT = /^0\d{9,10}$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const loi = (v) => {
  if (!v.ho_ten) return 'Họ tên là bắt buộc';
  if (v.sdt && !SDT.test(v.sdt)) return 'Số điện thoại không hợp lệ';
  if (v.email && (v.email.length > 254 || !EMAIL.test(v.email))) return 'Email không hợp lệ';
  if (v.ngay_sinh && v.ngay_sinh > new Date().toISOString().slice(0, 10)) return 'Ngày sinh không hợp lệ';
  return null;
};
const lam = (b) => ({ ho_ten: String(b.ho_ten || '').trim(), sdt: String(b.sdt || '').trim() || null, email: String(b.email || '').trim().toLowerCase() || null, ngay_sinh: b.ngay_sinh || null, dia_chi: String(b.dia_chi || '').trim() || null, ngay_vao_lam: b.ngay_vao_lam || null });
async function emailDaDung(email, ma_nv = 0) {
  if (!email) return false;
  const [[row]] = await db.query('SELECT ma_nv FROM NhanVien WHERE email=? AND ma_nv<>?', [email, ma_nv]);
  return Boolean(row);
}

// Nhân viên kèm tài khoản (UC04)
r.get('/', async (req, res) => {
  const [rows] = await db.query(
    `SELECT n.*, t.ma_tk, t.ten_dang_nhap, t.trang_thai AS tk_trang_thai, v.ten_vai_tro
     FROM NhanVien n LEFT JOIN TaiKhoan t ON t.ma_nv=n.ma_nv LEFT JOIN VaiTro v ON v.ma_vai_tro=t.ma_vai_tro ORDER BY n.ma_nv`);
  res.json(rows);
});
r.post('/', async (req, res) => {
  const v = lam(req.body || {}), err = loi(v); if (err) return res.status(400).json({ error: err });
  if (await emailDaDung(v.email)) return res.status(409).json({ error: 'Email này đã được dùng cho nhân viên khác' });
  const [x] = await db.query('INSERT INTO NhanVien (ho_ten, sdt, email, ngay_sinh, dia_chi, ngay_vao_lam) VALUES (?,?,?,?,?,?)', [v.ho_ten, v.sdt, v.email, v.ngay_sinh, v.dia_chi, v.ngay_vao_lam || new Date().toISOString().slice(0, 10)]);
  res.status(201).json({ ma_nv: x.insertId });
});
r.patch('/:id', async (req, res) => {
  const b = req.body || {};
  if (b.trang_thai !== undefined) {
    if (!['dang_lam', 'nghi_viec'].includes(b.trang_thai)) return res.status(400).json({ error: 'Trạng thái không hợp lệ' });
    if (b.trang_thai === 'nghi_viec' && Number(req.params.id) === req.user.id) return res.status(400).json({ error: 'Không thể cho chính mình nghỉ việc' });
    await db.query('UPDATE NhanVien SET trang_thai=? WHERE ma_nv=?', [b.trang_thai, req.params.id]);
    if (b.trang_thai === 'nghi_viec') await db.query("UPDATE TaiKhoan SET trang_thai='khoa' WHERE ma_nv=?", [req.params.id]);
    return res.json({ ok: true });
  }
  const v = lam(b), err = loi(v); if (err) return res.status(400).json({ error: err });
  if (await emailDaDung(v.email, Number(req.params.id))) return res.status(409).json({ error: 'Email này đã được dùng cho nhân viên khác' });
  await db.query('UPDATE NhanVien SET ho_ten=?, sdt=?, email=?, ngay_sinh=?, dia_chi=?, ngay_vao_lam=COALESCE(?, ngay_vao_lam) WHERE ma_nv=?', [v.ho_ten, v.sdt, v.email, v.ngay_sinh, v.dia_chi, v.ngay_vao_lam, req.params.id]);
  res.json({ ok: true });
});
module.exports = r;
