const r = require('express').Router();
const db = require('../db');
const { role } = require('../middleware/auth');
const { luuAnh, xoaAnh } = require('../upload');

r.get('/', async (req, res) => {
  const [rows] = await db.query('SELECT m.*, d.ten_dm FROM MonAn m JOIN DanhMuc d ON d.ma_dm=m.ma_dm ORDER BY d.ma_dm, m.ma_mon');
  res.json(rows);
});
r.get('/categories', async (req, res) => res.json((await db.query('SELECT * FROM DanhMuc'))[0]));

r.post('/', role('ql'), async (req, res) => {
  const { ten_mon, ma_dm, don_gia, mo_ta, hinh_anh_data } = req.body || {};
  const ten = String(ten_mon || '').trim();
  if (!ten || !ma_dm || !(Number(don_gia) > 0)) return res.status(400).json({ error: 'Tên món, danh mục và đơn giá (lớn hơn 0) là bắt buộc' });
  const anh = hinh_anh_data ? luuAnh(hinh_anh_data) : null;
  try {
    const [x] = await db.query('INSERT INTO MonAn (ten_mon, ma_dm, don_gia, mo_ta, hinh_anh) VALUES (?,?,?,?,?)', [ten, ma_dm, don_gia, mo_ta || null, anh]);
    res.status(201).json({ ma_mon: x.insertId });
  } catch (e) {
    xoaAnh(anh);
    throw e;
  }
});

// Quản lý sửa mọi trường; đầu bếp chỉ được đổi trạng thái đang bán / hết
r.patch('/:id', role('ql', 'bep'), async (req, res) => {
  const b = req.body || {};
  if (req.user.role === 'bep') {
    if (!['dang_ban', 'het'].includes(b.trang_thai)) return res.status(403).json({ error: 'Đầu bếp chỉ được đánh dấu món đang bán hoặc hết' });
    await db.query('UPDATE MonAn SET trang_thai=? WHERE ma_mon=?', [b.trang_thai, req.params.id]);
    return res.json({ ok: true });
  }
  if (b.don_gia !== undefined && !(Number(b.don_gia) > 0)) return res.status(400).json({ error: 'Đơn giá phải lớn hơn 0' });
  const [[cur]] = await db.query('SELECT hinh_anh FROM MonAn WHERE ma_mon=?', [req.params.id]);
  if (!cur) return res.status(404).json({ error: 'Không tìm thấy món ăn' });
  const f = ['ten_mon', 'ma_dm', 'don_gia', 'trang_thai', 'mo_ta'].filter(k => b[k] !== undefined);
  const v = f.map(k => b[k]);
  const anhMoi = b.hinh_anh_data ? luuAnh(b.hinh_anh_data) : null;
  if (anhMoi) { f.push('hinh_anh'); v.push(anhMoi); }
  else if (b.xoa_anh) { f.push('hinh_anh'); v.push(null); }
  if (!f.length) return res.status(400).json({ error: 'Không có dữ liệu cập nhật' });
  try {
    await db.query(`UPDATE MonAn SET ${f.map(k => k + '=?').join(',')} WHERE ma_mon=?`, [...v, req.params.id]);
  } catch (e) {
    xoaAnh(anhMoi);
    throw e;
  }
  if (anhMoi || b.xoa_anh) xoaAnh(cur.hinh_anh);
  res.json({ ok: true });
});

r.post('/categories', role('ql'), async (req, res) => {
  const ten = String((req.body || {}).ten_dm || '').trim();
  if (!ten) return res.status(400).json({ error: 'Tên danh mục là bắt buộc' });
  const [x] = await db.query('INSERT INTO DanhMuc (ten_dm, mo_ta) VALUES (?,?)', [ten, req.body.mo_ta || null]);
  res.status(201).json({ ma_dm: x.insertId });
});
r.patch('/categories/:id', role('ql'), async (req, res) => {
  const ten = String((req.body || {}).ten_dm || '').trim();
  if (!ten) return res.status(400).json({ error: 'Tên danh mục là bắt buộc' });
  await db.query('UPDATE DanhMuc SET ten_dm=?, mo_ta=? WHERE ma_dm=?', [ten, req.body.mo_ta || null, req.params.id]);
  res.json({ ok: true });
});
r.delete('/categories/:id', role('ql'), async (req, res) => {
  const [[c]] = await db.query('SELECT COUNT(*) n FROM MonAn WHERE ma_dm=?', [req.params.id]);
  if (c.n) return res.status(409).json({ error: 'Danh mục còn món ăn, không thể xóa' });
  await db.query('DELETE FROM DanhMuc WHERE ma_dm=?', [req.params.id]);
  res.json({ ok: true });
});
module.exports = r;
