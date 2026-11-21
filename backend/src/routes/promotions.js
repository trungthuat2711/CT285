const r = require('express').Router();
const db = require('../db');
const { role } = require('../middleware/auth');

// Tính tiền giảm; trả về null nếu mã không hợp lệ
async function tinhGiam(code, tong, conn = db) {
  const [[km]] = await conn.query(
    "SELECT * FROM KhuyenMai WHERE ma_code=? AND trang_thai='hoat_dong' AND CURDATE() BETWEEN ngay_bat_dau AND ngay_ket_thuc", [code]);
  if (!km) return { error: 'Mã khuyến mãi không hợp lệ hoặc đã hết hạn' };
  if (tong < km.don_toi_thieu) return { error: `Đơn tối thiểu ${km.don_toi_thieu.toLocaleString('vi-VN')}đ để áp dụng mã này` };
  const giam = km.loai === 'phan_tram' ? Math.round(tong * km.gia_tri / 100) : km.gia_tri;
  return { km, giam: Math.min(giam, tong) };
}
r.tinhGiam = tinhGiam;

r.get('/', role('ql', 'tn'), async (req, res) => res.json((await db.query('SELECT * FROM KhuyenMai ORDER BY ma_km DESC'))[0]));
r.get('/check', role('tn'), async (req, res) => {
  const x = await tinhGiam(String(req.query.code || '').toUpperCase(), Number(req.query.tong) || 0);
  x.error ? res.status(400).json({ error: x.error }) : res.json({ giam: x.giam, ten_km: x.km.ten_km });
});
r.post('/', role('ql'), async (req, res) => {
  const { ma_code, ten_km, loai, gia_tri, don_toi_thieu = 0, ngay_bat_dau, ngay_ket_thuc } = req.body || {};
  if (!ma_code || !ten_km || !['phan_tram', 'so_tien'].includes(loai) || !(gia_tri > 0) || !ngay_bat_dau || !ngay_ket_thuc) return res.status(400).json({ error: 'Thiếu hoặc sai thông tin khuyến mãi' });
  if (loai === 'phan_tram' && gia_tri > 100) return res.status(400).json({ error: 'Phần trăm giảm tối đa 100' });
  if (ngay_ket_thuc < ngay_bat_dau) return res.status(400).json({ error: 'Ngày kết thúc phải sau ngày bắt đầu' });
  await db.query('INSERT INTO KhuyenMai (ma_code, ten_km, loai, gia_tri, don_toi_thieu, ngay_bat_dau, ngay_ket_thuc) VALUES (?,?,?,?,?,?,?)',
    [ma_code.toUpperCase(), ten_km, loai, gia_tri, don_toi_thieu, ngay_bat_dau, ngay_ket_thuc]);
  res.status(201).json({ ok: true });
});

r.patch('/:id', role('ql'), async (req, res) => {
  const [[cur]] = await db.query('SELECT * FROM KhuyenMai WHERE ma_km=?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Không tìm thấy khuyến mãi' });
  const m = { ...cur };
  ['ten_km', 'loai', 'gia_tri', 'don_toi_thieu', 'ngay_bat_dau', 'ngay_ket_thuc', 'trang_thai'].forEach(k => { if ((req.body || {})[k] !== undefined) m[k] = req.body[k]; });
  if (!m.ten_km || !['phan_tram', 'so_tien'].includes(m.loai) || !(Number(m.gia_tri) > 0) || !['hoat_dong', 'ngung'].includes(m.trang_thai)) return res.status(400).json({ error: 'Thông tin khuyến mãi không hợp lệ' });
  if (m.loai === 'phan_tram' && m.gia_tri > 100) return res.status(400).json({ error: 'Phần trăm giảm tối đa 100' });
  if (m.ngay_ket_thuc < m.ngay_bat_dau) return res.status(400).json({ error: 'Ngày kết thúc phải sau ngày bắt đầu' });
  await db.query('UPDATE KhuyenMai SET ten_km=?, loai=?, gia_tri=?, don_toi_thieu=?, ngay_bat_dau=?, ngay_ket_thuc=?, trang_thai=? WHERE ma_km=?',
    [m.ten_km, m.loai, m.gia_tri, m.don_toi_thieu || 0, m.ngay_bat_dau, m.ngay_ket_thuc, m.trang_thai, req.params.id]);
  res.json({ ok: true });
});
module.exports = r;
