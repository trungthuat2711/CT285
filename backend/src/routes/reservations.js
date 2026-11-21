const r = require('express').Router();
const db = require('../db');
const { role } = require('../middleware/auth');

// Kiểm tra giờ đến không ở quá khứ và không trùng bàn trong ±2 giờ
async function kiemTra(ma_ban, gio, boQua = 0) {
  const [[q]] = await db.query('SELECT (? < NOW() - INTERVAL 5 MINUTE) AS qua_khu', [gio]);
  if (q.qua_khu) return { s: 400, m: 'Giờ đến không được ở quá khứ' };
  const [[dup]] = await db.query(
    `SELECT ma_dat_ban FROM DatBan WHERE ma_ban=? AND trang_thai='cho' AND ma_dat_ban<>? AND ABS(TIMESTAMPDIFF(MINUTE, thoi_gian_den, ?)) < 120`, [ma_ban, boQua, gio]);
  return dup ? { s: 409, m: 'Bàn đã được đặt trong khung giờ này' } : null;
}

r.get('/', async (req, res) => {
  const [rows] = await db.query(
    `SELECT d.ma_dat_ban, d.ma_ban, b.ten_ban, b.so_cho, d.thoi_gian_den, d.so_nguoi, d.ghi_chu, k.ho_ten AS ten_khach, k.sdt
     FROM DatBan d JOIN Ban b ON b.ma_ban=d.ma_ban JOIN KhachHang k ON k.ma_kh=d.ma_kh WHERE d.trang_thai='cho' ORDER BY d.thoi_gian_den`);
  res.json(rows);
});

r.post('/', async (req, res) => {
  const { ma_ban, ten_khach, sdt, thoi_gian_den, so_nguoi, ghi_chu } = req.body || {};
  if (!ma_ban || !String(ten_khach || '').trim() || !thoi_gian_den || !(so_nguoi > 0)) return res.status(400).json({ error: 'Vui lòng nhập bàn, tên khách, giờ đến và số người' });
  if (sdt && !/^0\d{9,10}$/.test(sdt)) return res.status(400).json({ error: 'Số điện thoại không hợp lệ' });
  const [[ban]] = await db.query('SELECT so_cho, trang_thai FROM Ban WHERE ma_ban=?', [ma_ban]);
  if (!ban) return res.status(404).json({ error: 'Bàn không tồn tại' });
  if (so_nguoi > ban.so_cho) return res.status(400).json({ error: `Bàn chỉ có ${ban.so_cho} chỗ` });
  if (ban.trang_thai === 'co_khach') return res.status(409).json({ error: 'Bàn đang có khách' });
  const err = await kiemTra(ma_ban, thoi_gian_den); if (err) return res.status(err.s).json({ error: err.m });
  const [kh] = await db.query('INSERT INTO KhachHang (ho_ten, sdt) VALUES (?,?)', [ten_khach.trim(), sdt || null]);
  const [d] = await db.query('INSERT INTO DatBan (ma_ban, ma_kh, ma_nv, thoi_gian_den, so_nguoi, ghi_chu) VALUES (?,?,?,?,?,?)', [ma_ban, kh.insertId, req.user.id, thoi_gian_den, so_nguoi, ghi_chu || null]);
  await db.query("UPDATE Ban SET trang_thai='da_dat' WHERE ma_ban=? AND trang_thai='trong'", [ma_ban]);
  res.status(201).json({ ma_dat_ban: d.insertId });
});

// Sửa thông tin đặt bàn (UC08)
r.patch('/:id', async (req, res) => {
  const { thoi_gian_den, so_nguoi, ghi_chu, ten_khach, sdt } = req.body || {};
  const [[d]] = await db.query("SELECT d.*, b.so_cho FROM DatBan d JOIN Ban b ON b.ma_ban=d.ma_ban WHERE d.ma_dat_ban=? AND d.trang_thai='cho'", [req.params.id]);
  if (!d) return res.status(404).json({ error: 'Không tìm thấy đặt bàn đang chờ' });
  const gio = thoi_gian_den || d.thoi_gian_den, n = so_nguoi ?? d.so_nguoi;
  if (!(n > 0)) return res.status(400).json({ error: 'Số người phải lớn hơn 0' });
  if (n > d.so_cho) return res.status(400).json({ error: `Bàn chỉ có ${d.so_cho} chỗ` });
  if (sdt && !/^0\d{9,10}$/.test(sdt)) return res.status(400).json({ error: 'Số điện thoại không hợp lệ' });
  if (thoi_gian_den && thoi_gian_den !== d.thoi_gian_den) { const err = await kiemTra(d.ma_ban, gio, d.ma_dat_ban); if (err) return res.status(err.s).json({ error: err.m }); }
  await db.query('UPDATE DatBan SET thoi_gian_den=?, so_nguoi=?, ghi_chu=? WHERE ma_dat_ban=?', [gio, n, ghi_chu ?? d.ghi_chu, d.ma_dat_ban]);
  if (ten_khach !== undefined) {
    if (!String(ten_khach).trim()) return res.status(400).json({ error: 'Tên khách là bắt buộc' });
    await db.query('UPDATE KhachHang SET ho_ten=?, sdt=? WHERE ma_kh=?', [ten_khach.trim(), sdt || null, d.ma_kh]);
  }
  res.json({ ok: true });
});

// Khách đến: nhận bàn và mở đơn (chỉ quản lý, phục vụ)
r.post('/:id/seat', role('ql', 'pv'), async (req, res) => {
  const c = await db.getConnection();
  try {
    await c.beginTransaction();
    const [[d]] = await c.query("SELECT ma_ban FROM DatBan WHERE ma_dat_ban=? AND trang_thai='cho' FOR UPDATE", [req.params.id]);
    if (!d) { await c.rollback(); return res.status(404).json({ error: 'Không tìm thấy đặt bàn đang chờ' }); }
    const [[bn]] = await c.query('SELECT trang_thai FROM Ban WHERE ma_ban=? FOR UPDATE', [d.ma_ban]);
    if (bn.trang_thai === 'co_khach') { await c.rollback(); return res.status(409).json({ error: 'Bàn đang có khách' }); }
    await c.query("UPDATE DatBan SET trang_thai='da_nhan' WHERE ma_dat_ban=?", [req.params.id]);
    await c.query("UPDATE Ban SET trang_thai='co_khach' WHERE ma_ban=?", [d.ma_ban]);
    const [o] = await c.query('INSERT INTO DonHang (ma_ban, ma_nv) VALUES (?,?)', [d.ma_ban, req.user.id]);
    await c.commit();
    res.json({ ma_dh: o.insertId });
  } catch (e) { await c.rollback(); throw e; } finally { c.release(); }
});

r.post('/:id/cancel', async (req, res) => {
  const [[d]] = await db.query("SELECT ma_ban FROM DatBan WHERE ma_dat_ban=? AND trang_thai='cho'", [req.params.id]);
  if (!d) return res.status(404).json({ error: 'Không tìm thấy đặt bàn đang chờ' });
  await db.query("UPDATE DatBan SET trang_thai='huy' WHERE ma_dat_ban=?", [req.params.id]);
  await db.query(`UPDATE Ban SET trang_thai='trong' WHERE ma_ban=? AND trang_thai='da_dat'
    AND NOT EXISTS (SELECT 1 FROM DatBan WHERE ma_ban=? AND trang_thai='cho')`, [d.ma_ban, d.ma_ban]);
  res.json({ ok: true });
});
module.exports = r;
