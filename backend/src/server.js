require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { auth, role } = require('./middleware/auth');
const path = require('path');
const app = express();
app.use(cors());
app.use(express.json({ limit: '4mb' })); // ảnh món ăn gửi dạng base64
// Ảnh món ăn đã tải lên (đi qua /api nên dùng được proxy của Vite)
app.use('/api/uploads', express.static(path.join(__dirname, '..', 'uploads'), { index: false }));

app.use('/api/auth', require('./routes/auth'));
app.use('/api/tables', auth, require('./routes/tables'));
app.use('/api/reservations', auth, role('ql', 'pv', 'tn'), require('./routes/reservations'));
app.use('/api/menu', auth, require('./routes/menu'));
app.use('/api/orders', auth, require('./routes/orders'));
app.use('/api/promotions', auth, require('./routes/promotions'));
app.use('/api/invoices', auth, role('ql', 'tn'), require('./routes/invoices'));
app.use('/api/staff', auth, role('ql'), require('./routes/staff'));
app.use('/api/accounts', auth, role('ql'), require('./routes/accounts'));
app.use('/api/reports', auth, role('ql'), require('./routes/reports'));

app.use((req, res) => res.status(404).json({ error: 'Không tìm thấy' }));
app.use((err, req, res, next) => {
  if (err.type === 'entity.too.large') return res.status(413).json({ error: 'Dữ liệu gửi lên quá lớn (ảnh tối đa 2MB)' });
  if (err.userError) return res.status(err.status || 400).json({ error: err.message });
  console.error(err); res.status(500).json({ error: 'Lỗi hệ thống' });
});
app.listen(process.env.PORT || 5000, () => console.log('API chạy tại cổng ' + (process.env.PORT || 5000)));
