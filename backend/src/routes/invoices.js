const r = require('express').Router();
const db = require('../db');

// Tra cứu hóa đơn: ?q=bàn hoặc mã &method=tien_mat|chuyen_khoan &from=YYYY-MM-DD &to=YYYY-MM-DD
r.get('/', async (req, res) => {
  const { q = '', method, from, to } = req.query;
  const w = ['(CAST(h.ma_hd AS CHAR) LIKE ? OR b.ten_ban LIKE ?)'], p = [`%${q}%`, `%${q}%`];
  if (method) { w.push('h.phuong_thuc=?'); p.push(method); }
  if (from) { w.push('DATE(h.thoi_gian_tt)>=?'); p.push(from); }
  if (to) { w.push('DATE(h.thoi_gian_tt)<=?'); p.push(to); }
  const [rows] = await db.query(
    `SELECT h.*, b.ten_ban, n.ho_ten AS thu_ngan FROM HoaDon h JOIN DonHang d ON d.ma_dh=h.ma_dh JOIN Ban b ON b.ma_ban=d.ma_ban
     JOIN NhanVien n ON n.ma_nv=h.ma_nv WHERE ${w.join(' AND ')} ORDER BY h.thoi_gian_tt DESC LIMIT 200`, p);
  res.json(rows);
});

r.get('/:id', async (req, res) => {
  const [[h]] = await db.query(
    `SELECT h.*, b.ten_ban, n.ho_ten AS thu_ngan, k.ma_code AS km_code, k.ten_km FROM HoaDon h JOIN DonHang d ON d.ma_dh=h.ma_dh
     JOIN Ban b ON b.ma_ban=d.ma_ban JOIN NhanVien n ON n.ma_nv=h.ma_nv LEFT JOIN KhuyenMai k ON k.ma_km=h.ma_km WHERE h.ma_hd=?`, [req.params.id]);
  if (!h) return res.status(404).json({ error: 'Không tìm thấy hóa đơn' });
  const [items] = await db.query(
    `SELECT m.ten_mon, c.so_luong, c.don_gia, c.ghi_chu FROM ChiTietDonHang c JOIN MonAn m ON m.ma_mon=c.ma_mon WHERE c.ma_dh=? AND c.trang_thai_mon<>'huy'`, [h.ma_dh]);
  res.json({ ...h, items });
});
module.exports = r;
