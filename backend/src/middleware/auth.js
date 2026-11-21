const jwt = require('jsonwebtoken');
// Xác thực: đọc JWT từ header Authorization: Bearer <token>
exports.auth = (req, res, next) => {
  const h = req.headers.authorization || '';
  if (!h.startsWith('Bearer ')) return res.status(401).json({ error: 'Chưa đăng nhập' });
  try { req.user = jwt.verify(h.slice(7), process.env.JWT_SECRET); next(); }
  catch { res.status(401).json({ error: 'Phiên đăng nhập không hợp lệ hoặc đã hết hạn' }); }
};
// Phân quyền: chỉ cho phép các vai trò được liệt kê (ql, pv, bep, tn)
exports.role = (...roles) => (req, res, next) =>
  roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Bạn không có quyền thực hiện chức năng này' });
