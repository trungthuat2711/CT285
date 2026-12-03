const r = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const nodemailer = require('nodemailer');
const db = require('../db');
const { auth } = require('../middleware/auth');

const RESET_RESPONSE = 'Nếu thông tin hợp lệ và email đã đăng ký, hướng dẫn khôi phục sẽ được gửi.';
const ipRequests = new Map();
const mailConfigured = () => Boolean(process.env.SMTP_HOST && process.env.SMTP_PORT && process.env.SMTP_USER && process.env.SMTP_PASS && process.env.SMTP_FROM);
const makeTransport = () => nodemailer.createTransport({
  host: process.env.SMTP_HOST,
  port: Number(process.env.SMTP_PORT),
  secure: process.env.SMTP_SECURE === 'true',
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 15000,
  auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS }
});
const tokenHash = (token) => crypto.createHash('sha256').update(token).digest('hex');
const resetUrl = (token) => `${(process.env.APP_URL || 'http://localhost:5173').replace(/\/+$/, '')}/login?token=${encodeURIComponent(token)}`;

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

r.post('/forgot-password', async (req, res) => {
  const identifier = String((req.body || {}).identifier || '').trim().toLowerCase();
  if (!identifier) return res.status(400).json({ error: 'Vui lòng nhập tên đăng nhập hoặc email' });
  if (!mailConfigured()) return res.status(503).json({ error: 'Chức năng khôi phục chưa được cấu hình email. Vui lòng liên hệ quản lý.' });

  const now = Date.now();
  for (const [ip, timestamps] of ipRequests) {
    const recent = timestamps.filter((time) => now - time < 15 * 60 * 1000);
    if (recent.length) ipRequests.set(ip, recent);
    else ipRequests.delete(ip);
  }
  const ip = req.ip;
  const recent = ipRequests.get(ip) || [];
  if (recent.length >= 10) return res.json({ message: RESET_RESPONSE });
  ipRequests.set(ip, [...recent, now]);

  const [[account]] = await db.query(
    `SELECT t.ma_tk, n.email FROM TaiKhoan t
     JOIN NhanVien n ON n.ma_nv=t.ma_nv
     WHERE (LOWER(t.ten_dang_nhap)=? OR LOWER(n.email)=?)
       AND t.trang_thai='hoat_dong' AND n.trang_thai='dang_lam'`,
    [identifier, identifier]
  );
  if (!account || !account.email) return res.json({ message: RESET_RESPONSE });

  await db.query('DELETE FROM PasswordResetToken WHERE expires_at < NOW() OR used_at < DATE_SUB(NOW(), INTERVAL 1 DAY)');
  const [[limit]] = await db.query(
    'SELECT COUNT(*) AS n FROM PasswordResetToken WHERE ma_tk=? AND created_at > DATE_SUB(NOW(), INTERVAL 1 HOUR)',
    [account.ma_tk]
  );
  if (limit.n >= 3) return res.json({ message: RESET_RESPONSE });

  const token = crypto.randomBytes(32).toString('hex');
  await db.query('UPDATE PasswordResetToken SET used_at=NOW() WHERE ma_tk=? AND used_at IS NULL', [account.ma_tk]);
  await db.query(
    'INSERT INTO PasswordResetToken (ma_tk, token_hash, expires_at) VALUES (?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE))',
    [account.ma_tk, tokenHash(token)]
  );

  try {
    await makeTransport().sendMail({
      from: process.env.SMTP_FROM,
      to: account.email,
      subject: 'Đặt lại mật khẩu – Nhà hàng Nhóm 6',
      text: `Mở liên kết sau để đặt mật khẩu mới (có hiệu lực trong 15 phút):\n${resetUrl(token)}\n\nNếu bạn không yêu cầu, hãy bỏ qua email này.`,
      html: `<p>Bạn vừa yêu cầu đặt lại mật khẩu.</p><p><a href="${resetUrl(token)}">Đặt mật khẩu mới</a></p><p>Liên kết có hiệu lực trong 15 phút và chỉ dùng một lần.</p><p>Nếu bạn không yêu cầu, hãy bỏ qua email này.</p>`
    });
  } catch (error) {
    await db.query('UPDATE PasswordResetToken SET used_at=NOW() WHERE token_hash=?', [tokenHash(token)]);
    console.error('Không gửi được email khôi phục mật khẩu:', error.message);
  }
  res.json({ message: RESET_RESPONSE });
});

r.post('/reset-password', async (req, res) => {
  const { token, newPassword } = req.body || {};
  if (typeof token !== 'string' || !/^[a-f0-9]{64}$/.test(token) || typeof newPassword !== 'string' || newPassword.length < 6) {
    return res.status(400).json({ error: 'Liên kết không hợp lệ hoặc mật khẩu mới dưới 6 ký tự' });
  }
  const hash = await bcrypt.hash(newPassword, 10);
  const connection = await db.getConnection();
  try {
    await connection.beginTransaction();
    const [[reset]] = await connection.query(
      'SELECT ma_reset, ma_tk FROM PasswordResetToken WHERE token_hash=? AND used_at IS NULL AND expires_at > NOW() FOR UPDATE',
      [tokenHash(token)]
    );
    if (!reset) {
      await connection.rollback();
      return res.status(400).json({ error: 'Liên kết khôi phục không hợp lệ, đã hết hạn hoặc đã được sử dụng' });
    }
    await connection.query('UPDATE TaiKhoan SET mat_khau_hash=? WHERE ma_tk=?', [hash, reset.ma_tk]);
    await connection.query('UPDATE PasswordResetToken SET used_at=NOW() WHERE ma_tk=? AND used_at IS NULL', [reset.ma_tk]);
    await connection.commit();
    res.json({ ok: true });
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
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
