const r = require('express').Router();
const db = require('../db');
const range = (q) => {
  const w = ['1=1'], p = [];
  if (q.from) { w.push('DATE(h.thoi_gian_tt)>=?'); p.push(q.from); }
  if (q.to) { w.push('DATE(h.thoi_gian_tt)<=?'); p.push(q.to); }
  return [w.join(' AND '), p];
};
r.get('/summary', async (req, res) => {
  const [w, p] = range(req.query);
  const [[s]] = await db.query(`SELECT COUNT(*) so_hoa_don, COALESCE(SUM(thanh_tien),0) doanh_thu, COALESCE(SUM(tien_giam),0) tong_giam FROM HoaDon h WHERE ${w}`, p);
  const [pt] = await db.query(`SELECT phuong_thuc, COUNT(*) so_hd, SUM(thanh_tien) tong FROM HoaDon h WHERE ${w} GROUP BY phuong_thuc`, p);
  res.json({ ...s, theo_phuong_thuc: pt });
});
r.get('/daily', async (req, res) => {
  const [w, p] = range(req.query);
  res.json((await db.query(`SELECT DATE(thoi_gian_tt) ngay, COUNT(*) so_hd, SUM(thanh_tien) doanh_thu FROM HoaDon h WHERE ${w} GROUP BY DATE(thoi_gian_tt) ORDER BY ngay`, p))[0]);
});
r.get('/top-items', async (req, res) => {
  const [w, p] = range(req.query);
  res.json((await db.query(
    `SELECT m.ten_mon, SUM(c.so_luong) so_luong, SUM(c.so_luong*c.don_gia) doanh_thu FROM ChiTietDonHang c
     JOIN HoaDon h ON h.ma_dh=c.ma_dh JOIN MonAn m ON m.ma_mon=c.ma_mon WHERE c.trang_thai_mon<>'huy' AND ${w}
     GROUP BY m.ma_mon, m.ten_mon ORDER BY so_luong DESC LIMIT 10`, p))[0]);
});
r.get('/by-staff', async (req, res) => {
  const [w, p] = range(req.query);
  res.json((await db.query(`SELECT n.ho_ten, COUNT(*) so_hd, SUM(h.thanh_tien) doanh_thu FROM HoaDon h JOIN NhanVien n ON n.ma_nv=h.ma_nv WHERE ${w} GROUP BY n.ma_nv, n.ho_ten ORDER BY doanh_thu DESC`, p))[0]);
});
module.exports = r;
