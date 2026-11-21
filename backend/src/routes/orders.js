const r = require('express').Router();
const db = require('../db');
const { role } = require('../middleware/auth');
const { tinhGiam } = require('./promotions');

// Quy tắc chuyển trạng thái món theo vai trò
const RULES = {
  bep: { da_gui: ['dang_che_bien'], dang_che_bien: ['san_sang'] },
  pv: { san_sang: ['da_phuc_vu'], cho_gui: ['huy'], da_gui: ['huy'] }
};
RULES.ql = RULES.pv;

// Mở đơn cho bàn (nếu đã có đơn đang phục vụ thì trả lại đơn đó)
r.post('/', role('ql', 'pv'), async (req, res) => {
  const { ma_ban } = req.body || {};
  const [[b]] = await db.query('SELECT trang_thai FROM Ban WHERE ma_ban=?', [ma_ban]);
  if (!b) return res.status(404).json({ error: 'Bàn không tồn tại' });
  const [[ex]] = await db.query("SELECT ma_dh FROM DonHang WHERE ma_ban=? AND trang_thai='dang_phuc_vu'", [ma_ban]);
  if (ex) return res.json({ ma_dh: ex.ma_dh });
  const [o] = await db.query('INSERT INTO DonHang (ma_ban, ma_nv) VALUES (?,?)', [ma_ban, req.user.id]);
  await db.query("UPDATE Ban SET trang_thai='co_khach' WHERE ma_ban=?", [ma_ban]);
  res.status(201).json({ ma_dh: o.insertId });
});

// Màn hình bếp: các món đã gửi / đang làm / sẵn sàng
r.get('/kitchen', role('bep', 'ql'), async (req, res) => {
  const [rows] = await db.query(
    `SELECT c.ma_ctdh, c.so_luong, c.ghi_chu, c.trang_thai_mon, c.thoi_gian_gui_bep, m.ten_mon, b.ten_ban
     FROM ChiTietDonHang c JOIN DonHang d ON d.ma_dh=c.ma_dh JOIN MonAn m ON m.ma_mon=c.ma_mon JOIN Ban b ON b.ma_ban=d.ma_ban
     WHERE d.trang_thai='dang_phuc_vu' AND c.trang_thai_mon IN ('da_gui','dang_che_bien','san_sang')
     ORDER BY c.thoi_gian_gui_bep`);
  res.json(rows);
});

r.get('/by-table/:maBan', role('ql', 'pv', 'tn'), async (req, res) => {
  const [[o]] = await db.query("SELECT * FROM DonHang WHERE ma_ban=? AND trang_thai='dang_phuc_vu'", [req.params.maBan]);
  if (!o) return res.json(null);
  const [items] = await db.query(
    'SELECT c.*, m.ten_mon FROM ChiTietDonHang c JOIN MonAn m ON m.ma_mon=c.ma_mon WHERE c.ma_dh=? ORDER BY c.ma_ctdh', [o.ma_dh]);
  const tam_tinh = items.filter(i => i.trang_thai_mon !== 'huy').reduce((s, i) => s + i.so_luong * i.don_gia, 0);
  res.json({ ...o, items, tam_tinh });
});

r.post('/:id/items', role('ql', 'pv'), async (req, res) => {
  const { ma_mon, so_luong = 1, ghi_chu = '' } = req.body || {};
  if (!Number.isInteger(so_luong) || so_luong < 1 || so_luong > 99) return res.status(400).json({ error: 'Số lượng phải là số nguyên từ 1 đến 99' });
  const [[o]] = await db.query("SELECT ma_dh FROM DonHang WHERE ma_dh=? AND trang_thai='dang_phuc_vu'", [req.params.id]);
  if (!o) return res.status(404).json({ error: 'Đơn hàng không tồn tại hoặc đã đóng' });
  const [[m]] = await db.query('SELECT don_gia, trang_thai FROM MonAn WHERE ma_mon=?', [ma_mon]);
  if (!m) return res.status(404).json({ error: 'Món không tồn tại' });
  if (m.trang_thai !== 'dang_ban') return res.status(409).json({ error: 'Món đã hết hoặc ngừng bán' });
  const [[ex]] = await db.query("SELECT ma_ctdh FROM ChiTietDonHang WHERE ma_dh=? AND ma_mon=? AND ghi_chu=? AND trang_thai_mon='cho_gui'", [o.ma_dh, ma_mon, ghi_chu]);
  if (ex) {
    const [[cur]] = await db.query('SELECT so_luong FROM ChiTietDonHang WHERE ma_ctdh=?', [ex.ma_ctdh]);
    if (cur.so_luong + so_luong > 99) return res.status(400).json({ error: 'Tổng số lượng một món không vượt quá 99' });
    await db.query('UPDATE ChiTietDonHang SET so_luong=so_luong+? WHERE ma_ctdh=?', [so_luong, ex.ma_ctdh]);
  }
  else await db.query('INSERT INTO ChiTietDonHang (ma_dh, ma_mon, so_luong, don_gia, ghi_chu) VALUES (?,?,?,?,?)', [o.ma_dh, ma_mon, so_luong, m.don_gia, ghi_chu]);
  res.status(201).json({ ok: true });
});

r.post('/:id/send', role('ql', 'pv'), async (req, res) => {
  const [x] = await db.query("UPDATE ChiTietDonHang SET trang_thai_mon='da_gui', thoi_gian_gui_bep=NOW() WHERE ma_dh=? AND trang_thai_mon='cho_gui'", [req.params.id]);
  if (!x.affectedRows) return res.status(400).json({ error: 'Không có món mới để gửi bếp' });
  res.json({ so_mon: x.affectedRows });
});

// Đổi trạng thái một món (bếp: nấu; phục vụ: xác nhận / hủy)
r.patch('/items/:id', role('ql', 'pv', 'bep'), async (req, res) => {
  const { trang_thai } = req.body || {};
  const [[c]] = await db.query(
    `SELECT c.trang_thai_mon FROM ChiTietDonHang c JOIN DonHang d ON d.ma_dh=c.ma_dh WHERE c.ma_ctdh=? AND d.trang_thai='dang_phuc_vu'`, [req.params.id]);
  if (!c) return res.status(404).json({ error: 'Không tìm thấy món trong đơn đang phục vụ' });
  if (!(RULES[req.user.role][c.trang_thai_mon] || []).includes(trang_thai)) return res.status(403).json({ error: 'Không thể chuyển trạng thái này' });
  await db.query('UPDATE ChiTietDonHang SET trang_thai_mon=?, thoi_gian_xong=IF(?="san_sang", NOW(), thoi_gian_xong) WHERE ma_ctdh=?', [trang_thai, trang_thai, req.params.id]);
  res.json({ ok: true });
});

// Sửa số lượng món (chỉ khi món chưa gửi bếp)
r.patch('/items/:id/quantity', role('ql', 'pv'), async (req, res) => {
  const n = (req.body || {}).so_luong;
  if (!Number.isInteger(n) || n < 1 || n > 99) return res.status(400).json({ error: 'Số lượng phải là số nguyên từ 1 đến 99' });
  const [[c]] = await db.query(
    `SELECT c.ma_ctdh FROM ChiTietDonHang c JOIN DonHang d ON d.ma_dh=c.ma_dh WHERE c.ma_ctdh=? AND c.trang_thai_mon='cho_gui' AND d.trang_thai='dang_phuc_vu'`, [req.params.id]);
  if (!c) return res.status(409).json({ error: 'Chỉ sửa được số lượng món chưa gửi bếp' });
  await db.query('UPDATE ChiTietDonHang SET so_luong=? WHERE ma_ctdh=?', [n, req.params.id]);
  res.json({ ok: true });
});

// Thanh toán: lập hóa đơn, đóng đơn, trả bàn về trống (trong một transaction)
r.post('/:id/pay', role('tn'), async (req, res) => {
  const { ma_code, phuong_thuc } = req.body || {};
  if (!['tien_mat', 'chuyen_khoan'].includes(phuong_thuc)) return res.status(400).json({ error: 'Vui lòng chọn phương thức thanh toán' });
  const c = await db.getConnection();
  try {
    await c.beginTransaction();
    const [[o]] = await c.query("SELECT ma_dh, ma_ban FROM DonHang WHERE ma_dh=? AND trang_thai='dang_phuc_vu' FOR UPDATE", [req.params.id]);
    if (!o) { await c.rollback(); return res.status(404).json({ error: 'Đơn hàng không tồn tại hoặc đã thanh toán' }); }
    const [[chua]] = await c.query("SELECT COUNT(*) n FROM ChiTietDonHang WHERE ma_dh=? AND trang_thai_mon IN ('cho_gui','da_gui','dang_che_bien','san_sang')", [o.ma_dh]);
    if (chua.n) { await c.rollback(); return res.status(409).json({ error: 'Còn món chưa được phục vụ, chưa thể thanh toán' }); }
    const [[t]] = await c.query("SELECT COALESCE(SUM(so_luong*don_gia),0) tong FROM ChiTietDonHang WHERE ma_dh=? AND trang_thai_mon<>'huy'", [o.ma_dh]);
    if (!t.tong) { await c.rollback(); return res.status(400).json({ error: 'Đơn chưa có món nào' }); }
    let giam = 0, ma_km = null;
    if (ma_code) {
      const x = await tinhGiam(String(ma_code).toUpperCase(), Number(t.tong), c);
      if (x.error) { await c.rollback(); return res.status(400).json({ error: x.error }); }
      giam = x.giam; ma_km = x.km.ma_km;
    }
    const [hd] = await c.query('INSERT INTO HoaDon (ma_dh, ma_nv, ma_km, tong_tien, tien_giam, thanh_tien, phuong_thuc) VALUES (?,?,?,?,?,?,?)',
      [o.ma_dh, req.user.id, ma_km, t.tong, giam, t.tong - giam, phuong_thuc]);
    await c.query("UPDATE DonHang SET trang_thai='da_thanh_toan' WHERE ma_dh=?", [o.ma_dh]);
    await c.query("UPDATE Ban SET trang_thai='trong' WHERE ma_ban=?", [o.ma_ban]);
    await c.commit();
    res.json({ ma_hd: hd.insertId, tong_tien: t.tong, tien_giam: giam, thanh_tien: t.tong - giam });
  } catch (e) { await c.rollback(); throw e; } finally { c.release(); }
});
module.exports = r;
