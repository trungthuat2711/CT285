// Kiểm thử API tự động cho hệ thống quản lý nhà hàng (Node.js 18+, không cần cài thêm thư viện)
// Cách chạy: bật backend (npm run dev) rồi mở terminal khác trong thư mục backend:  node tests/api-test.js
// Tùy chọn: API=http://localhost:5000/api  TEST_PASSWORD=123456 (mật khẩu 4 tài khoản mẫu)
// Lưu ý: script TẠO dữ liệu thử (bàn TEST-..., món TEST..., nhân viên TEST...) và 1 hóa đơn thử. Nên chạy trên CSDL thử.
const BASE = process.env.API || 'http://localhost:5000/api';
const HOST = BASE.replace(/\/api\/?$/, '');
const PASS = process.env.TEST_PASSWORD || '123456';
const results = [];
const ok = (id, name, cond, info = '') => results.push({ id, name, ok: !!cond, info: cond ? '' : String(info).slice(0, 110) });
const pad = (n) => String(n).padStart(2, '0');
const sqlTime = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:00`;
const day = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==';

async function call(method, path, token, body) {
  const res = await fetch(BASE + path, { method, headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) }, body: body ? JSON.stringify(body) : undefined });
  let d = null; try { d = await res.json(); } catch { /* không phải JSON */ }
  return { s: res.status, d };
}
const is2 = (s) => s >= 200 && s < 300;
const blocked = (s) => s === 401 || s === 403;

(async () => {
  const stamp = Date.now(); const tk = {}; const role = { ql: 'quanly', pv: 'phucvu', bep: 'bep', tn: 'thungan' };
  const step = async (name, fn) => { try { await fn(); } catch (e) { ok('LỖI', name + ': ' + e.message, false, e.message); } };
  let zone, menu, tA, tC, tD, tE, ma_dh, mon1, mon2, testMon, it, invId, tongA;

  await step('Đăng nhập', async () => {
    let all = true;
    for (const [k, u] of Object.entries(role)) { const r = await call('POST', '/auth/login', null, { username: u, password: PASS }); tk[k] = r.d && r.d.token; if (!(r.s === 200 && r.d.user && r.d.user.role === k)) all = false; }
    ok('CN01', 'Đăng nhập đúng cho 4 vai trò, nhận token và đúng vai trò', all, 'kiểm tra tài khoản mẫu/mật khẩu');
    const bad = await call('POST', '/auth/login', null, { username: 'quanly', password: 'sai-mat-khau' });
    ok('CN02', 'Đăng nhập sai mật khẩu bị từ chối (401)', bad.s === 401, bad.s);
    const empty = await call('POST', '/auth/login', null, { username: '', password: '' });
    ok('DL01', 'Đăng nhập bỏ trống bị từ chối (400)', empty.s === 400, empty.s);
  });
  if (!tk.ql) { console.log('Không đăng nhập được – kiểm tra backend đang chạy và mật khẩu tài khoản mẫu.'); }

  await step('Nhân viên và tài khoản', async () => {
    const nv = await call('POST', '/staff', tk.ql, { ho_ten: 'TEST NV ' + stamp, sdt: '0912345678' });
    const list = await call('GET', '/staff', tk.ql); const found = list.d && list.d.find && list.d.find((x) => x.ho_ten === 'TEST NV ' + stamp);
    ok('CN04', 'Thêm nhân viên hợp lệ và thấy trong danh sách', nv.s === 201 && found, nv.s);
    const roles = (await call('GET', '/accounts/roles', tk.ql)).d || []; const rPv = (roles.find((r) => r.ma_code === 'pv') || {}).ma_vai_tro;
    const uname = 'test_' + stamp.toString().slice(-8);
    const bad = await call('POST', '/accounts', tk.ql, { ma_nv: nv.d && nv.d.ma_nv, ten_dang_nhap: 'ab cd', mat_khau: '123456', ma_vai_tro: rPv });
    ok('DL03', 'Tên đăng nhập có dấu cách bị từ chối (400)', bad.s === 400, bad.s);
    const acc = await call('POST', '/accounts', tk.ql, { ma_nv: nv.d && nv.d.ma_nv, ten_dang_nhap: uname, mat_khau: 'abc123', ma_vai_tro: rPv });
    const lg = await call('POST', '/auth/login', null, { username: uname, password: 'abc123' });
    ok('CN05', 'Tạo tài khoản và đăng nhập được với vai trò đã chọn', acc.s === 201 && lg.s === 200 && lg.d.user.role === 'pv', acc.s + '/' + lg.s);
    const dup = await call('POST', '/accounts', tk.ql, { ma_nv: nv.d && nv.d.ma_nv, ten_dang_nhap: uname, mat_khau: 'abc123', ma_vai_tro: rPv });
    ok('DL04', 'Tạo tài khoản trùng tên đăng nhập/nhân viên bị từ chối (409)', dup.s === 409, dup.s);
    const short = await call('POST', '/auth/change-password', lg.d.token, { oldPassword: 'abc123', newPassword: 'abc' });
    ok('DL02', 'Đổi mật khẩu mới 3 ký tự bị từ chối (400)', short.s === 400, short.s);
    const wrongOld = await call('POST', '/auth/change-password', lg.d.token, { oldPassword: 'saisai', newPassword: 'xyz789' });
    const good = await call('POST', '/auth/change-password', lg.d.token, { oldPassword: 'abc123', newPassword: 'xyz789' });
    const lg2 = await call('POST', '/auth/login', null, { username: uname, password: 'xyz789' });
    ok('CN03', 'Đổi mật khẩu đúng mật khẩu cũ; mật khẩu cũ sai bị từ chối; đăng nhập được bằng mật khẩu mới', wrongOld.s === 400 && good.s === 200 && lg2.s === 200, `${wrongOld.s}/${good.s}/${lg2.s}`);
    const l2 = (await call('GET', '/staff', tk.ql)).d; const ma_tk = (l2.find((x) => x.ten_dang_nhap === uname) || {}).ma_tk;
    const lock = await call('PATCH', '/accounts/' + ma_tk, tk.ql, { trang_thai: 'khoa' });
    const lg3 = await call('POST', '/auth/login', null, { username: uname, password: 'xyz789' });
    ok('CN06', 'Khóa tài khoản: đăng nhập sau đó bị từ chối (403)', lock.s === 200 && lg3.s === 403, `${lock.s}/${lg3.s}`);
    const me = l2.find((x) => x.ten_dang_nhap === 'quanly'); const self = await call('PATCH', '/accounts/' + (me && me.ma_tk), tk.ql, { trang_thai: 'khoa' });
    ok('EX01', 'Quản lý không thể tự khóa tài khoản của mình (400)', self.s === 400, self.s);
    const p1 = await call('POST', '/staff', tk.ql, { ho_ten: 'TEST SDT', sdt: '123abc' });
    ok('DL05', 'Nhân viên có số điện thoại sai bị từ chối (400)', p1.s === 400, p1.s);
    const p2 = await call('POST', '/staff', tk.ql, { ho_ten: 'TEST NS', ngay_sinh: '2999-01-01' });
    ok('DL06', 'Nhân viên có ngày sinh ở tương lai bị từ chối (400)', p2.s === 400, p2.s);
  });

  await step('Bàn mới', async () => {
    zone = ((await call('GET', '/tables/zones', tk.ql)).d || [])[0];
    const mk = async (n) => (await call('POST', '/tables', tk.ql, { ten_ban: `TEST-${n}-${stamp.toString().slice(-6)}`, so_cho: 4, ma_khu_vuc: zone.ma_khu_vuc })).d.ma_ban;
    tA = await mk('A'); tC = await mk('C'); tD = await mk('D'); tE = await mk('E');
    const ts = (await call('GET', '/tables', tk.pv)).d; const a = ts.find((x) => x.ma_ban === tA);
    ok('CN07', 'Thêm bàn mới: hiện trong sơ đồ với trạng thái Trống', a && a.trang_thai === 'trong', JSON.stringify(a));
    for (const [n, v] of [['DL07a', 0], ['DL07b', 100]]) { const r = await call('POST', '/tables', tk.ql, { ten_ban: 'TEST-X', so_cho: v, ma_khu_vuc: zone.ma_khu_vuc }); ok(n, `Số chỗ ${v} bị từ chối (400)`, r.s === 400, r.s); }
  });

  await step('Thực đơn', async () => {
    menu = (await call('GET', '/menu', tk.ql)).d; const cats = (await call('GET', '/menu/categories', tk.ql)).d;
    const sel = menu.filter((m) => m.trang_thai === 'dang_ban'); mon1 = sel[0]; mon2 = sel[1] || sel[0];
    const bad0 = await call('POST', '/menu', tk.ql, { ten_mon: 'TEST giá 0', ma_dm: cats[0].ma_dm, don_gia: 0 });
    const bad1 = await call('POST', '/menu', tk.ql, { ten_mon: '', ma_dm: cats[0].ma_dm, don_gia: 1000 });
    ok('DL11', 'Món có đơn giá 0 hoặc tên trống bị từ chối (400)', bad0.s === 400 && bad1.s === 400, `${bad0.s}/${bad1.s}`);
    const gif = await call('POST', '/menu', tk.ql, { ten_mon: 'TEST gif', ma_dm: cats[0].ma_dm, don_gia: 1000, hinh_anh_data: 'data:image/gif;base64,R0lGODlhAQABAAAAACw=' });
    const fake = await call('POST', '/menu', tk.ql, { ten_mon: 'TEST giả', ma_dm: cats[0].ma_dm, don_gia: 1000, hinh_anh_data: 'data:image/png;base64,' + Buffer.from('<?php echo 1; ?>').toString('base64') });
    const big = await call('POST', '/menu', tk.ql, { ten_mon: 'TEST lớn', ma_dm: cats[0].ma_dm, don_gia: 1000, hinh_anh_data: 'data:image/png;base64,' + Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47]), Buffer.alloc(2.2 * 1024 * 1024)]).toString('base64') });
    ok('DL12', 'Ảnh GIF, ảnh giả (nội dung không phải ảnh) và ảnh lớn hơn 2MB đều bị từ chối', [gif.s, fake.s, big.s].every((s) => s === 400 || s === 413), `${gif.s}/${fake.s}/${big.s}`);
    const add = await call('POST', '/menu', tk.ql, { ten_mon: 'TEST món ' + stamp, ma_dm: cats[0].ma_dm, don_gia: 50000, hinh_anh_data: PNG });
    testMon = add.d && add.d.ma_mon; const m2 = ((await call('GET', '/menu', tk.ql)).d || []).find((m) => m.ma_mon === testMon);
    let img = { status: 0 }; if (m2 && m2.hinh_anh) img = await fetch(HOST + m2.hinh_anh);
    ok('CN13', 'Thêm món kèm ảnh: lưu đường dẫn ảnh và tải được ảnh', add.s === 201 && m2 && m2.hinh_anh && img.status === 200, `${add.s} ${m2 && m2.hinh_anh} ${img.status}`);
  });

  await step('Đặt bàn và nhận bàn', async () => {
    const t1 = new Date(); t1.setDate(t1.getDate() + 1); t1.setHours(19, 0, 0, 0); const t2 = new Date(t1.getTime() + 60 * 60000); const past = new Date(Date.now() - 86400000);
    const body = (o) => ({ ma_ban: tA, ten_khach: 'Khách TEST', sdt: '0901234567', so_nguoi: 2, thoi_gian_den: sqlTime(t1), ...o });
    const big = await call('POST', '/reservations', tk.pv, body({ so_nguoi: 10 })); ok('DL08', 'Số người lớn hơn số chỗ bị từ chối (400)', big.s === 400, big.s);
    const pst = await call('POST', '/reservations', tk.pv, body({ thoi_gian_den: sqlTime(past) })); ok('DL09', 'Giờ đến ở quá khứ bị từ chối (400)', pst.s === 400, pst.s);
    const r1 = await call('POST', '/reservations', tk.pv, body({})); const ts = (await call('GET', '/tables', tk.pv)).d.find((x) => x.ma_ban === tA);
    ok('CN09', 'Đặt bàn hợp lệ: phiếu được tạo, bàn chuyển Đã đặt', r1.s === 201 && ts.trang_thai === 'da_dat', `${r1.s} ${ts.trang_thai}`);
    const r2 = await call('POST', '/reservations', tk.pv, body({ thoi_gian_den: sqlTime(t2) })); ok('DL10', 'Đặt cùng bàn trong vòng 2 giờ bị từ chối (409)', r2.s === 409, r2.s);
    const sBep = await call('POST', `/reservations/${r1.d.ma_dat_ban}/seat`, tk.bep); const sTn = await call('POST', `/reservations/${r1.d.ma_dat_ban}/seat`, tk.tn);
    const seat = await call('POST', `/reservations/${r1.d.ma_dat_ban}/seat`, tk.pv); ma_dh = seat.d && seat.d.ma_dh;
    const ts2 = (await call('GET', '/tables', tk.pv)).d.find((x) => x.ma_ban === tA);
    ok('CN10', 'Nhận bàn: bàn Có khách và có đơn đang phục vụ', seat.s === 200 && ma_dh && ts2.trang_thai === 'co_khach', `${seat.s} ${ts2.trang_thai}`);
    ok('PQ12', 'Nhận bàn: Quản lý/Phục vụ được phép; Bếp, Thu ngân bị 403', sBep.s === 403 && sTn.s === 403, `${sBep.s}/${sTn.s}`);
    const del = await call('DELETE', '/tables/' + tA, tk.ql); ok('CN08', 'Xóa bàn đã phát sinh đơn bị từ chối (409)', del.s === 409, del.s);
  });

  const byTable = async (t, tok = 'pv') => (await call('GET', '/orders/by-table/' + t, tk[tok])).d;
  await step('Gọi món, gửi bếp, chế biến, phục vụ', async () => {
    const add = (mon, n, note, t = tk.pv) => call('POST', `/orders/${ma_dh}/items`, t, { ma_mon: mon, so_luong: n, ghi_chu: note });
    for (const [id, v] of [['DL13a', 0], ['DL13b', 100], ['DL13c', 1.5]]) { const r = await add(mon1.ma_mon, v, ''); ok(id, `Số lượng ${v} bị từ chối (400)`, r.s === 400, r.s); }
    const a1 = await add(mon1.ma_mon, 2, 'ít cay'); let o = await byTable(tA); it = {}; it.i1 = o.items.find((x) => x.ghi_chu === 'ít cay');
    ok('CN16', 'Thêm món kèm ghi chú: dòng món ở trạng thái Chờ gửi', a1.s === 201 && it.i1 && it.i1.trang_thai_mon === 'cho_gui', a1.s);
    const q1 = await call('PATCH', `/orders/items/${it.i1.ma_ctdh}/quantity`, tk.pv, { so_luong: 3 }); const gui = await call('POST', `/orders/${ma_dh}/send`, tk.pv); const gui2 = await call('POST', `/orders/${ma_dh}/send`, tk.pv);
    const q2 = await call('PATCH', `/orders/items/${it.i1.ma_ctdh}/quantity`, tk.pv, { so_luong: 5 });
    ok('CN17', 'Sửa số lượng món Chờ gửi được; sửa món đã gửi bếp bị từ chối (409)', q1.s === 200 && q2.s === 409, `${q1.s}/${q2.s}`);
    const kit = (await call('GET', '/orders/kitchen', tk.bep)).d || [];
    ok('CN18', 'Gửi bếp: bếp thấy món; gửi lại khi không còn món mới bị từ chối (400)', gui.s === 200 && gui2.s === 400 && kit.some((x) => x.ma_ctdh === it.i1.ma_ctdh), `${gui.s}/${gui2.s}`);
    const start = await call('PATCH', `/orders/items/${it.i1.ma_ctdh}`, tk.bep, { trang_thai: 'dang_che_bien' }); const done = await call('PATCH', `/orders/items/${it.i1.ma_ctdh}`, tk.bep, { trang_thai: 'san_sang' });
    const serve = await call('PATCH', `/orders/items/${it.i1.ma_ctdh}`, tk.pv, { trang_thai: 'da_phuc_vu' });
    o = await byTable(tA); const f1 = o.items.find((x) => x.ma_ctdh === it.i1.ma_ctdh);
    ok('CN19', 'Chuỗi trạng thái: Đang chế biến → Sẵn sàng → Đã phục vụ', start.s === 200 && done.s === 200 && serve.s === 200 && f1.trang_thai_mon === 'da_phuc_vu', `${start.s}/${done.s}/${serve.s}`);

    // món 2: hủy khi đã gửi bếp chưa chế biến; món 3: đang chế biến thì không hủy được; kiểm tra quyền bếp nấu
    await add(mon2.ma_mon, 1, 'mon2'); await call('POST', `/orders/${ma_dh}/send`, tk.pv); o = await byTable(tA); it.i2 = o.items.find((x) => x.ghi_chu === 'mon2');
    const c2 = await call('PATCH', `/orders/items/${it.i2.ma_ctdh}`, tk.pv, { trang_thai: 'huy' });
    await add(mon2.ma_mon, 1, 'mon3'); await call('POST', `/orders/${ma_dh}/send`, tk.pv); o = await byTable(tA); it.i3 = o.items.find((x) => x.ghi_chu === 'mon3');
    const cook = { ql: await call('PATCH', `/orders/items/${it.i3.ma_ctdh}`, tk.ql, { trang_thai: 'dang_che_bien' }), pv: await call('PATCH', `/orders/items/${it.i3.ma_ctdh}`, tk.pv, { trang_thai: 'dang_che_bien' }), tn: await call('PATCH', `/orders/items/${it.i3.ma_ctdh}`, tk.tn, { trang_thai: 'dang_che_bien' }) };
    const cookBep = await call('PATCH', `/orders/items/${it.i3.ma_ctdh}`, tk.bep, { trang_thai: 'dang_che_bien' });
    ok('PQ09', 'Bếp nấu món: chỉ Đầu bếp được (Quản lý, Phục vụ, Thu ngân bị 403)', [cook.ql.s, cook.pv.s, cook.tn.s].every((s) => s === 403) && cookBep.s === 200, `${cook.ql.s}/${cook.pv.s}/${cook.tn.s}/${cookBep.s}`);
    const c3 = await call('PATCH', `/orders/items/${it.i3.ma_ctdh}`, tk.pv, { trang_thai: 'huy' });
    ok('CN20', 'Hủy món Đã gửi bếp được; hủy món Đang chế biến bị từ chối', c2.s === 200 && c3.s === 403, `${c2.s}/${c3.s}`);
    const payEarly = await call('POST', `/orders/${ma_dh}/pay`, tk.tn, { phuong_thuc: 'tien_mat' });
    ok('CN21', 'Thanh toán khi còn món chưa phục vụ bị từ chối (409)', payEarly.s === 409, payEarly.s);
    await call('PATCH', `/orders/items/${it.i3.ma_ctdh}`, tk.bep, { trang_thai: 'san_sang' }); await call('PATCH', `/orders/items/${it.i3.ma_ctdh}`, tk.pv, { trang_thai: 'da_phuc_vu' });
  });

  await step('Món hết', async () => {
    const het = await call('PATCH', '/menu/' + testMon, tk.bep, { trang_thai: 'het' }); const add = await call('POST', `/orders/${ma_dh}/items`, tk.pv, { ma_mon: testMon, so_luong: 1 });
    const other = await call('PATCH', '/menu/' + testMon, tk.bep, { ten_mon: 'đổi tên' });
    ok('CN15', 'Đầu bếp đánh dấu Hết: món không thể thêm vào đơn (409); bếp không được sửa trường khác (403)', het.s === 200 && add.s === 409 && other.s === 403, `${het.s}/${add.s}/${other.s}`);
    ok('PQ03', 'Đổi trạng thái món: Quản lý, Đầu bếp được; Phục vụ, Thu ngân bị 403', (await call('PATCH', '/menu/' + testMon, tk.ql, { trang_thai: 'dang_ban' })).s === 200 && (await call('PATCH', '/menu/' + testMon, tk.bep, { trang_thai: 'dang_ban' })).s === 200 && (await call('PATCH', '/menu/' + testMon, tk.pv, { trang_thai: 'het' })).s === 403 && (await call('PATCH', '/menu/' + testMon, tk.tn, { trang_thai: 'het' })).s === 403);
  });

  await step('Chuyển bàn, gộp bàn', async () => {
    const oC = await call('POST', '/orders', tk.ql, { ma_ban: tC }); const oD = await call('POST', '/orders', tk.ql, { ma_ban: tD });
    ok('PQ06', 'Mở đơn: Quản lý/Phục vụ được phép; Bếp, Thu ngân bị 403', is2(oC.s) && is2((await call('POST', '/orders', tk.pv, { ma_ban: tC })).s) && (await call('POST', '/orders', tk.bep, { ma_ban: tC })).s === 403 && (await call('POST', '/orders', tk.tn, { ma_ban: tC })).s === 403);
    const mv = await call('POST', `/tables/${tD}/move`, tk.pv, { to: tE }); const ts = (await call('GET', '/tables', tk.pv)).d; const d = ts.find((x) => x.ma_ban === tD), e = ts.find((x) => x.ma_ban === tE);
    ok('CN11', 'Chuyển bàn: bàn đích Có khách, bàn nguồn Trống', mv.s === 200 && e.trang_thai === 'co_khach' && d.trang_thai === 'trong', `${mv.s} ${d.trang_thai}/${e.trang_thai}`);
    await call('POST', `/orders/${oC.d.ma_dh}/items`, tk.pv, { ma_mon: mon1.ma_mon, so_luong: 1, ghi_chu: 'từ bàn C' });
    const before = (await byTable(tA)).items.length; const mg = await call('POST', `/tables/${tC}/merge`, tk.pv, { to: tA }); const mg2 = await call('POST', `/tables/${tE}/merge`, tk.pv, { to: tA });
    const after = await byTable(tA); const ts2 = (await call('GET', '/tables', tk.pv)).d;
    ok('CN12', 'Gộp bàn: món của bàn nguồn sang bàn đích; bàn nguồn Trống', mg.s === 200 && mg2.s === 200 && after.items.length === before + 1 && ts2.find((x) => x.ma_ban === tC).trang_thai === 'trong', `${mg.s}/${mg2.s} ${before}→${after.items.length}`);
    const added = after.items.find((x) => x.ghi_chu === 'từ bàn C');
    await call('POST', `/orders/${ma_dh}/send`, tk.pv); await call('PATCH', `/orders/items/${added.ma_ctdh}`, tk.bep, { trang_thai: 'dang_che_bien' }); await call('PATCH', `/orders/items/${added.ma_ctdh}`, tk.bep, { trang_thai: 'san_sang' }); await call('PATCH', `/orders/items/${added.ma_ctdh}`, tk.pv, { trang_thai: 'da_phuc_vu' });
  });

  await step('Khuyến mãi và thanh toán', async () => {
    const c10 = await call('GET', '/promotions/check?code=GIAM10&tong=100000', tk.tn); ok('CN22', 'Mã GIAM10 giảm 10% (100.000đ → 10.000đ)', c10.s === 200 && c10.d.giam === 10000, `${c10.s} ${JSON.stringify(c10.d)}`);
    const lo = await call('GET', '/promotions/check?code=GIAM20K&tong=50000', tk.tn); const hi = await call('GET', '/promotions/check?code=GIAM20K&tong=100000', tk.tn);
    ok('CN23', 'Mã GIAM20K: dưới 100.000đ bị từ chối; từ 100.000đ giảm 20.000đ', lo.s === 400 && hi.s === 200 && hi.d.giam === 20000, `${lo.s}/${hi.s}`);
    const bad = await call('POST', `/promotions`, tk.ql, { ma_code: 'TESTBAD', ten_km: 'x', loai: 'phan_tram', gia_tri: 150, don_toi_thieu: 0, ngay_bat_dau: '2026-01-01', ngay_ket_thuc: '2026-12-31' });
    const bad2 = await call('POST', `/promotions`, tk.ql, { ma_code: 'TESTBAD2', ten_km: 'x', loai: 'so_tien', gia_tri: 1000, don_toi_thieu: 0, ngay_bat_dau: '2026-12-31', ngay_ket_thuc: '2026-01-01' });
    ok('DL14', 'Phần trăm giảm 150 hoặc ngày kết thúc trước ngày bắt đầu bị từ chối (400)', bad.s === 400 && bad2.s === 400, `${bad.s}/${bad2.s}`);
    const o = await byTable(tA); tongA = o.tam_tinh;
    const noCode = await call('POST', `/orders/${ma_dh}/pay`, tk.tn, { ma_code: 'KHONGCO', phuong_thuc: 'tien_mat' }); const still = await byTable(tA);
    ok('DL15', 'Thanh toán với mã không tồn tại bị từ chối và không tạo hóa đơn', noCode.s === 400 && still && still.ma_dh === ma_dh, `${noCode.s}`);
    const perm = [await call('POST', `/orders/${ma_dh}/pay`, tk.ql, { phuong_thuc: 'tien_mat' }), await call('POST', `/orders/${ma_dh}/pay`, tk.pv, { phuong_thuc: 'tien_mat' }), await call('POST', `/orders/${ma_dh}/pay`, tk.bep, { phuong_thuc: 'tien_mat' })];
    ok('PQ10', 'Thanh toán: chỉ Thu ngân được (Quản lý, Phục vụ, Bếp bị 403)', perm.every((r) => r.s === 403), perm.map((r) => r.s).join('/'));
    const pay = await call('POST', `/orders/${ma_dh}/pay`, tk.tn, { ma_code: 'GIAM10', phuong_thuc: 'tien_mat' }); invId = pay.d && pay.d.ma_hd;
    const giam = Math.round(tongA * 0.1); const ts = (await call('GET', '/tables', tk.tn)).d.find((x) => x.ma_ban === tA); const inv = await call('GET', '/invoices/' + invId, tk.tn);
    ok('CN24', 'Thanh toán tiền mặt + GIAM10: tính đúng tiền, tạo hóa đơn, bàn về Trống, xem được hóa đơn để in', pay.s === 200 && pay.d.tien_giam === giam && pay.d.thanh_tien === tongA - giam && ts.trang_thai === 'trong' && inv.s === 200 && inv.d.items.length > 0, `${pay.s} ${JSON.stringify(pay.d)} tong=${tongA}`);
    const again = await call('POST', `/orders/${ma_dh}/pay`, tk.tn, { phuong_thuc: 'tien_mat' }); ok('CN25', 'Thanh toán lại đơn đã thanh toán bị từ chối', again.s === 404 || again.s === 409, again.s);
  });

  await step('Báo cáo và tra cứu', async () => {
    const today = day(new Date()); const sum = await call('GET', `/reports/summary?from=${today}&to=${today}`, tk.ql); const inv = await call('GET', `/invoices?from=${today}&to=${today}`, tk.ql);
    const tong = (inv.d || []).reduce((s, x) => s + x.thanh_tien, 0);
    ok('CN26', 'Doanh thu trong ngày bằng tổng thành tiền các hóa đơn trong ngày', sum.s === 200 && (inv.d || []).length < 200 && Number(sum.d.doanh_thu) === tong && sum.d.so_hoa_don === inv.d.length, `${sum.d && sum.d.doanh_thu} vs ${tong}`);
    const far = await call('GET', '/reports/summary?from=2099-01-01&to=2099-12-31', tk.ql); ok('CN27', 'Lọc theo khoảng ngày chỉ tính hóa đơn trong khoảng', far.s === 200 && far.d.so_hoa_don === 0, JSON.stringify(far.d));
    const top = (await call('GET', '/reports/top-items', tk.ql)).d || []; ok('CN28', 'Món bán chạy sắp theo số lượng giảm dần', top.length > 0 && top.every((x, i) => i === 0 || Number(top[i - 1].so_luong) >= Number(x.so_luong)), JSON.stringify(top.slice(0, 2)));
    const tenA = ((await call('GET', '/tables', tk.ql)).d.find((x) => x.ma_ban === tA) || {}).ten_ban;
    const byName = await call('GET', `/invoices?q=${encodeURIComponent(tenA)}`, tk.tn); const byMethod = await call('GET', `/invoices?q=${encodeURIComponent(tenA)}&method=chuyen_khoan`, tk.tn);
    ok('CN30', 'Tra cứu hóa đơn theo tên bàn; lọc phương thức chuyển khoản không còn hóa đơn tiền mặt', byName.s === 200 && byName.d.some((x) => x.ma_hd === invId) && byMethod.d.length === 0, `${byName.s}`);
  });

  await step('Phân quyền', async () => {
    const roles4 = ['ql', 'pv', 'bep', 'tn'];
    const matrix = async (id, name, fn, allowed) => {
      const st = {}; for (const r of roles4) st[r] = (await fn(tk[r])).s;
      const pass = roles4.every((r) => (allowed.includes(r) ? !blocked(st[r]) : st[r] === 403));
      ok(id, name, pass, roles4.map((r) => r + ':' + st[r]).join(' '));
    };
    await matrix('PQ01', 'GET /reports/summary: chỉ Quản lý', (t) => call('GET', '/reports/summary', t), ['ql']);
    await matrix('PQ02', 'POST /menu: chỉ Quản lý', (t) => call('POST', '/menu', t, {}), ['ql']);
    await matrix('PQ04', 'GET /staff: chỉ Quản lý', (t) => call('GET', '/staff', t), ['ql']);
    await matrix('PQ05', 'POST /promotions: chỉ Quản lý', (t) => call('POST', '/promotions', t, {}), ['ql']);
    await matrix('PQ07', 'POST /orders/:id/send: Quản lý, Phục vụ', (t) => call('POST', '/orders/999999/send', t), ['ql', 'pv']);
    await matrix('PQ08', 'GET /orders/kitchen: Quản lý, Đầu bếp', (t) => call('GET', '/orders/kitchen', t), ['ql', 'bep']);
    await matrix('PQ11', 'GET /invoices: Quản lý, Thu ngân', (t) => call('GET', '/invoices', t), ['ql', 'tn']);
    const noTok = [await call('GET', '/tables'), await call('POST', '/orders', null, { ma_ban: 1 }), await call('GET', '/reports/summary')];
    ok('PQ14', 'Gọi API không kèm token bị từ chối (401)', noTok.every((r) => r.s === 401), noTok.map((r) => r.s).join('/'));
  });

  await step('Dọn dẹp', async () => { if (testMon) await call('PATCH', '/menu/' + testMon, tk.ql, { trang_thai: 'ngung' }); });

  const order = (a, b) => a.id.localeCompare(b.id, 'en', { numeric: true });
  results.sort(order);
  const w = Math.max(...results.map((r) => r.name.length), 10);
  console.log('\nMã     Kết quả     Kịch bản'); console.log('-'.repeat(w + 22));
  for (const r of results) console.log(`${r.id.padEnd(6)} ${(r.ok ? 'ĐẠT' : 'KHÔNG ĐẠT').padEnd(10)}  ${r.name}${r.ok ? '' : '   <-- ' + r.info}`);
  const pass = results.filter((r) => r.ok).length;
  console.log(`\nTổng kết: ${pass}/${results.length} kiểm tra đạt (${new Date().toLocaleString('vi-VN')})`);
  console.log('Các mã CN14, CN29, PQ13 và phần in ấn (CN24, CN29) cần kiểm tra thủ công trên giao diện.');
  console.log('Dữ liệu thử đã tạo: bàn TEST-..., món "TEST món ...", nhân viên/tài khoản TEST..., 1 hóa đơn. Có thể xóa khỏi CSDL sau khi kiểm thử.');
  process.exit(pass === results.length ? 0 : 1);
})();
