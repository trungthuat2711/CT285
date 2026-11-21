const r = require('express').Router();
const db = require('../db');
const { role } = require('../middleware/auth');

// Danh sách bàn kèm đơn đang phục vụ / đặt bàn đang chờ
r.get('/', async (req, res) => {
  const [rows] = await db.query(
    `SELECT b.*, k.ten_khu_vuc,
      (SELECT MIN(d.ma_dh) FROM DonHang d WHERE d.ma_ban=b.ma_ban AND d.trang_thai='dang_phuc_vu') AS ma_dh,
      (SELECT MIN(x.ma_dat_ban) FROM DatBan x WHERE x.ma_ban=b.ma_ban AND x.trang_thai='cho') AS ma_dat_ban,
      (SELECT CONCAT(kh.ho_ten,' – ',TIME_FORMAT(x.thoi_gian_den,'%H:%i')) FROM DatBan x JOIN KhachHang kh ON kh.ma_kh=x.ma_kh
        WHERE x.ma_ban=b.ma_ban AND x.trang_thai='cho' ORDER BY x.thoi_gian_den LIMIT 1) AS thong_tin_dat
     FROM Ban b JOIN KhuVuc k ON k.ma_khu_vuc=b.ma_khu_vuc ORDER BY b.ma_ban`);
  res.json(rows);
});

// ----- Khu vực (UC05) -----
r.get('/zones', async (req, res) => res.json((await db.query(
  'SELECT z.*, (SELECT COUNT(*) FROM Ban b WHERE b.ma_khu_vuc=z.ma_khu_vuc) AS so_ban FROM KhuVuc z ORDER BY z.ma_khu_vuc'))[0]));
r.post('/zones', role('ql'), async (req, res) => {
  const ten = String((req.body || {}).ten_khu_vuc || '').trim();
  if (!ten) return res.status(400).json({ error: 'Tên khu vực là bắt buộc' });
  const [x] = await db.query('INSERT INTO KhuVuc (ten_khu_vuc) VALUES (?)', [ten]);
  res.status(201).json({ ma_khu_vuc: x.insertId });
});
r.patch('/zones/:id', role('ql'), async (req, res) => {
  const ten = String((req.body || {}).ten_khu_vuc || '').trim();
  if (!ten) return res.status(400).json({ error: 'Tên khu vực là bắt buộc' });
  await db.query('UPDATE KhuVuc SET ten_khu_vuc=? WHERE ma_khu_vuc=?', [ten, req.params.id]);
  res.json({ ok: true });
});
r.delete('/zones/:id', role('ql'), async (req, res) => {
  const [[c]] = await db.query('SELECT COUNT(*) n FROM Ban WHERE ma_khu_vuc=?', [req.params.id]);
  if (c.n) return res.status(409).json({ error: 'Khu vực còn bàn, không thể xóa' });
  await db.query('DELETE FROM KhuVuc WHERE ma_khu_vuc=?', [req.params.id]);
  res.json({ ok: true });
});

// ----- Bàn (UC05) -----
function checkBan({ ten_ban, so_cho, ma_khu_vuc }) {
  if (!String(ten_ban || '').trim() || !ma_khu_vuc) return 'Thiếu tên bàn hoặc khu vực';
  if (!Number.isInteger(Number(so_cho)) || Number(so_cho) < 1 || Number(so_cho) > 50) return 'Số chỗ phải là số nguyên từ 1 đến 50';
  return null;
}
r.post('/', role('ql'), async (req, res) => {
  const err = checkBan(req.body || {}); if (err) return res.status(400).json({ error: err });
  const { ten_ban, so_cho, ma_khu_vuc } = req.body;
  const [x] = await db.query('INSERT INTO Ban (ten_ban, so_cho, ma_khu_vuc) VALUES (?,?,?)', [ten_ban.trim(), so_cho, ma_khu_vuc]);
  res.status(201).json({ ma_ban: x.insertId });
});
r.patch('/:id', role('ql'), async (req, res) => {
  const err = checkBan(req.body || {}); if (err) return res.status(400).json({ error: err });
  const { ten_ban, so_cho, ma_khu_vuc } = req.body;
  await db.query('UPDATE Ban SET ten_ban=?, so_cho=?, ma_khu_vuc=? WHERE ma_ban=?', [ten_ban.trim(), so_cho, ma_khu_vuc, req.params.id]);
  res.json({ ok: true });
});
r.delete('/:id', role('ql'), async (req, res) => {
  const [[c]] = await db.query('SELECT (SELECT COUNT(*) FROM DonHang WHERE ma_ban=?) + (SELECT COUNT(*) FROM DatBan WHERE ma_ban=?) AS n', [req.params.id, req.params.id]);
  if (c.n) return res.status(409).json({ error: 'Bàn đã phát sinh đơn hàng hoặc đặt bàn nên không thể xóa' });
  await db.query('DELETE FROM Ban WHERE ma_ban=?', [req.params.id]);
  res.json({ ok: true });
});

// ----- Chuyển bàn, gộp bàn (UC09) -----
r.post('/:id/move', role('ql', 'pv'), async (req, res) => {
  const from = Number(req.params.id), to = Number((req.body || {}).to);
  if (!to || to === from) return res.status(400).json({ error: 'Vui lòng chọn bàn đích' });
  const c = await db.getConnection();
  try {
    await c.beginTransaction();
    const [[o]] = await c.query("SELECT ma_dh FROM DonHang WHERE ma_ban=? AND trang_thai='dang_phuc_vu' FOR UPDATE", [from]);
    if (!o) { await c.rollback(); return res.status(400).json({ error: 'Bàn nguồn không có đơn đang phục vụ' }); }
    const [[b]] = await c.query('SELECT trang_thai FROM Ban WHERE ma_ban=? FOR UPDATE', [to]);
    if (!b || b.trang_thai !== 'trong') { await c.rollback(); return res.status(409).json({ error: 'Bàn đích phải đang trống' }); }
    await c.query('UPDATE DonHang SET ma_ban=? WHERE ma_dh=?', [to, o.ma_dh]);
    await c.query("UPDATE Ban SET trang_thai='co_khach' WHERE ma_ban=?", [to]);
    await c.query("UPDATE Ban SET trang_thai='trong' WHERE ma_ban=?", [from]);
    await c.commit();
    res.json({ ok: true });
  } catch (e) { await c.rollback(); throw e; } finally { c.release(); }
});
r.post('/:id/merge', role('ql', 'pv'), async (req, res) => {
  const from = Number(req.params.id), to = Number((req.body || {}).to);
  if (!to || to === from) return res.status(400).json({ error: 'Vui lòng chọn bàn đích' });
  const c = await db.getConnection();
  try {
    await c.beginTransaction();
    const [[a]] = await c.query("SELECT ma_dh FROM DonHang WHERE ma_ban=? AND trang_thai='dang_phuc_vu' FOR UPDATE", [from]);
    const [[b]] = await c.query("SELECT ma_dh FROM DonHang WHERE ma_ban=? AND trang_thai='dang_phuc_vu' FOR UPDATE", [to]);
    if (!a || !b) { await c.rollback(); return res.status(400).json({ error: 'Cả hai bàn phải đang có đơn phục vụ' }); }
    await c.query('UPDATE ChiTietDonHang SET ma_dh=? WHERE ma_dh=?', [b.ma_dh, a.ma_dh]);
    await c.query("UPDATE DonHang SET trang_thai='da_huy', ghi_chu=CONCAT('Gộp vào đơn ', ?) WHERE ma_dh=?", [b.ma_dh, a.ma_dh]);
    await c.query("UPDATE Ban SET trang_thai='trong' WHERE ma_ban=?", [from]);
    await c.commit();
    res.json({ ok: true });
  } catch (e) { await c.rollback(); throw e; } finally { c.release(); }
});
module.exports = r;
