import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { Field, PageHeader, Empty } from '@/components/ui/field';
import { useFeedback, useRun } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/components/ui/usePagination';

export default function Accounts() {
  const { user } = useAuth(); const run = useRun(); const { confirm, toast } = useFeedback();
  const [staff, setStaff] = useState([]); const [roles, setRoles] = useState([]); const [nw, setNw] = useState(null); const [rp, setRp] = useState(null);
  const load = async () => { setStaff(await api('/staff')); setRoles(await api('/accounts/roles')); };
  useEffect(() => { run(load); }, []);
  const accs = staff.filter((s) => s.ma_tk); const free = staff.filter((s) => !s.ma_tk && s.trang_thai === 'dang_lam');
  const pg = usePagination(accs);
  const roleOf = (s) => roles.find((r) => r.ten_vai_tro === s.ten_vai_tro)?.ma_vai_tro || '';

  const create = async () => {
    if (!nw.ma_nv || !nw.ma_vai_tro) return toast.error('Vui lòng chọn nhân viên và vai trò');
    if (!/^[a-zA-Z0-9_]{4,30}$/.test(nw.ten_dang_nhap)) return toast.error('Tên đăng nhập 4–30 ký tự, chỉ gồm chữ không dấu, số, dấu gạch dưới');
    if (nw.mat_khau.length < 6) return toast.error('Mật khẩu tối thiểu 6 ký tự');
    if (await run(() => api('/accounts', { method: 'POST', body: { ...nw, ma_nv: Number(nw.ma_nv), ma_vai_tro: Number(nw.ma_vai_tro) } }), 'Đã tạo tài khoản')) { setNw(null); load(); }
  };
  const changeRole = async (s, id) => {
    const r = roles.find((x) => String(x.ma_vai_tro) === id);
    if (await confirm(`Đổi vai trò của "${s.ho_ten}" thành ${r.ten_vai_tro}? Có hiệu lực ở lần đăng nhập sau.`)) await run(() => api('/accounts/' + s.ma_tk, { method: 'PATCH', body: { ma_vai_tro: Number(id) } }), 'Đã đổi vai trò');
    load();
  };
  const lock = async (s) => { await run(() => api('/accounts/' + s.ma_tk, { method: 'PATCH', body: { trang_thai: s.tk_trang_thai === 'hoat_dong' ? 'khoa' : 'hoat_dong' } }), 'Đã cập nhật tài khoản'); load(); };
  const reset = async () => {
    if (rp.mk.length < 6) return toast.error('Mật khẩu mới tối thiểu 6 ký tự');
    if (await run(() => api(`/accounts/${rp.ma_tk}/reset-password`, { method: 'POST', body: { mat_khau: rp.mk } }), 'Đã đặt lại mật khẩu')) setRp(null);
  };
  return (<>
    <PageHeader title="Tài khoản & phân quyền" desc="Cấp tài khoản và vai trò cho nhân viên"><Button onClick={() => setNw({ ma_nv: '', ten_dang_nhap: '', mat_khau: '', ma_vai_tro: '' })}><Plus className="h-4 w-4" /> Tạo tài khoản</Button></PageHeader>
    <Card><CardContent className="pt-5">
      <Table><THead><TR><TH>Nhân viên</TH><TH>Tên đăng nhập</TH><TH>Vai trò</TH><TH>Trạng thái</TH><TH /></TR></THead><TBody>
        {pg.items.map((s) => { const me = s.ma_nv === user.id; return (
          <TR key={s.ma_tk}><TD className="font-medium">{s.ho_ten}{me && <span className="ml-1 text-xs text-muted-foreground">(bạn)</span>}</TD><TD>{s.ten_dang_nhap}</TD>
            <TD><Select className="h-8 text-xs" disabled={me} value={roleOf(s)} onChange={(e) => changeRole(s, e.target.value)}>{roles.map((r) => <option key={r.ma_vai_tro} value={r.ma_vai_tro}>{r.ten_vai_tro}</option>)}</Select></TD>
            <TD><Badge variant={s.tk_trang_thai === 'hoat_dong' ? 'green' : 'destructive'}>{s.tk_trang_thai === 'hoat_dong' ? 'Hoạt động' : 'Đã khóa'}</Badge></TD>
            <TD className="space-x-1 text-right"><Button size="sm" variant="outline" onClick={() => setRp({ ma_tk: s.ma_tk, ho_ten: s.ho_ten, mk: '' })}>Đặt lại MK</Button>
              <Button size="sm" variant="outline" disabled={me} onClick={() => lock(s)}>{s.tk_trang_thai === 'hoat_dong' ? 'Khóa' : 'Mở khóa'}</Button></TD></TR>); })}</TBody></Table>
      {!accs.length && <Empty>Chưa có tài khoản</Empty>}
      <Pagination {...pg} onPageChange={pg.setPage} onPageSizeChange={pg.setPageSize} />
    </CardContent></Card>
    <Dialog open={!!nw} title="Tạo tài khoản" onClose={() => setNw(null)} footer={<><Button variant="outline" onClick={() => setNw(null)}>Hủy</Button><Button onClick={create}>Tạo</Button></>}>
      {nw && <><Field label="Nhân viên (chưa có tài khoản)"><Select className="w-full" value={nw.ma_nv} onChange={(e) => setNw({ ...nw, ma_nv: e.target.value })}><option value="">-- Chọn nhân viên --</option>{free.map((s) => <option key={s.ma_nv} value={s.ma_nv}>{s.ho_ten}</option>)}</Select></Field>
        <Field label="Vai trò"><Select className="w-full" value={nw.ma_vai_tro} onChange={(e) => setNw({ ...nw, ma_vai_tro: e.target.value })}><option value="">-- Chọn vai trò --</option>{roles.map((r) => <option key={r.ma_vai_tro} value={r.ma_vai_tro}>{r.ten_vai_tro}</option>)}</Select></Field>
        <div className="grid grid-cols-2 gap-2"><Field label="Tên đăng nhập"><Input value={nw.ten_dang_nhap} onChange={(e) => setNw({ ...nw, ten_dang_nhap: e.target.value })} /></Field>
          <Field label="Mật khẩu"><Input type="password" value={nw.mat_khau} onChange={(e) => setNw({ ...nw, mat_khau: e.target.value })} /></Field></div>
        {!free.length && <p className="text-xs text-muted-foreground">Mọi nhân viên đều đã có tài khoản. Hãy thêm nhân viên mới ở trang Nhân viên.</p>}</>}
    </Dialog>
    <Dialog open={!!rp} title={`Đặt lại mật khẩu – ${rp?.ho_ten}`} onClose={() => setRp(null)} footer={<><Button variant="outline" onClick={() => setRp(null)}>Hủy</Button><Button onClick={reset}>Đặt lại</Button></>}>
      {rp && <Field label="Mật khẩu mới"><Input type="password" value={rp.mk} onChange={(e) => setRp({ ...rp, mk: e.target.value })} /></Field>}</Dialog>
  </>);
}
