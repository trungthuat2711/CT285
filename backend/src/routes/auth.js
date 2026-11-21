const r = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../db');
const { auth } = require('../middleware/auth');

r.post('/login', async (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password) return res.status(400).json({ error: 'Vui lòng nhập tên đăng nhập và mật khẩu' });
  const [[u]] = await db.query(
    `SELECT t.ma_tk, t.ma_nv, t.mat_khau_hash, t.trang_thai, n.ho_ten, v.ma_code AS role
     FROM TaiKhoan t JOIN NhanVien n ON n.ma_nv=t.ma_nv JOIN VaiTro v ON v.ma_vai_tro=t.ma_vai_tro
     WHERE t.ten_dang_nhap=?`, [username]);
  if (!u || !(await bcrypt.compare(password, u.mat_khau_hash))) return res.status(401).json({ error: 'Sai tên đăng nhập hoặc mật khẩu' });
  if (u.trang_thai !== 'hoat_dong') return res.status(403).json({ error: 'Tài khoản đã bị khóa' });
  const user = { id: u.ma_nv, name: u.ho_ten, role: u.role };
  res.json({ token: jwt.sign(user, process.env.JWT_SECRET, { expiresIn: '12h' }), user });
});

r.post('/change-password', auth, async (req, res) => {
  const { oldPassword, newPassword } = req.body || {};
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ error: 'Mật khẩu mới tối thiểu 6 ký tự' });
  const [[t]] = await db.query('SELECT mat_khau_hash FROM TaiKhoan WHERE ma_nv=?', [req.user.id]);
  if (!(await bcrypt.compare(oldPassword || '', t.mat_khau_hash))) return res.status(400).json({ error: 'Mật khẩu cũ không đúng' });
  await db.query('UPDATE TaiKhoan SET mat_khau_hash=? WHERE ma_nv=?', [await bcrypt.hash(newPassword, 10), req.user.id]);
  res.json({ ok: true });
});
module.exports = r;
