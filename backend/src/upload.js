// Lưu / xóa ảnh món ăn (nhận ảnh dạng data URL base64, không cần thư viện ngoài)
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const DIR = path.join(__dirname, '..', 'uploads', 'mon');
const PREFIX = '/api/uploads/mon/';
const MAX = 2 * 1024 * 1024; // 2MB
const loi = (msg) => Object.assign(new Error(msg), { userError: true, status: 400 });
const MAGIC = {
  jpg: (b) => b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff,
  png: (b) => b.subarray(0, 4).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47])),
  webp: (b) => b.subarray(0, 4).toString() === 'RIFF' && b.subarray(8, 12).toString() === 'WEBP'
};

function luuAnh(dataUrl) {
  const m = /^data:image\/(jpeg|png|webp);base64,([A-Za-z0-9+/=]+)$/.exec(dataUrl || '');
  if (!m) throw loi('Ảnh không hợp lệ (chỉ nhận JPG, PNG, WEBP)');
  const buf = Buffer.from(m[2], 'base64');
  if (buf.length > MAX) throw loi('Ảnh vượt quá 2MB');
  const ext = m[1] === 'jpeg' ? 'jpg' : m[1];
  if (!MAGIC[ext](buf)) throw loi('Nội dung file không phải ảnh hợp lệ');
  fs.mkdirSync(DIR, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(4).toString('hex')}.${ext}`;
  fs.writeFileSync(path.join(DIR, name), buf);
  return PREFIX + name;
}
function xoaAnh(url) {
  if (url && url.startsWith(PREFIX)) fs.unlink(path.join(DIR, path.basename(url)), () => {});
}
module.exports = { luuAnh, xoaAnh, DIR };
