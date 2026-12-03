import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { fmtD } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { Field, PageHeader, Empty } from '@/components/ui/field';
import { useFeedback, useRun } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/components/ui/usePagination';

const blank = { ho_ten: '', sdt: '', email: '', ngay_sinh: '', dia_chi: '', ngay_vao_lam: '' };
export default function Staff() {
  const run = useRun(); const { confirm, toast } = useFeedback(); const [rows, setRows] = useState([]); const [f, setF] = useState(null);
  const pg = usePagination(rows);
  const load = async () => setRows(await api('/staff'));
  useEffect(() => { run(load); }, []);
  const save = async () => {
    if (!f.ho_ten.trim()) return toast.error('Họ tên là bắt buộc');
    if (f.sdt && !/^0\d{9,10}$/.test(f.sdt)) return toast.error('Số điện thoại không hợp lệ (bắt đầu bằng 0, 10–11 số)');
    const body = { ho_ten: f.ho_ten, sdt: f.sdt, email: f.email, ngay_sinh: f.ngay_sinh, dia_chi: f.dia_chi, ngay_vao_lam: f.ngay_vao_lam };
    if (await run(() => api(f.ma_nv ? '/staff/' + f.ma_nv : '/staff', { method: f.ma_nv ? 'PATCH' : 'POST', body }), 'Đã lưu nhân viên')) { setF(null); load(); }
  };
  const setTT = async (n, trang_thai) => {
    if (trang_thai === 'nghi_viec' && !(await confirm(`Cho "${n.ho_ten}" nghỉ việc? Tài khoản của nhân viên sẽ bị khóa.`, { danger: true, confirmText: 'Nghỉ việc' }))) return;
    await run(() => api('/staff/' + n.ma_nv, { method: 'PATCH', body: { trang_thai } }), 'Đã cập nhật'); load();
  };
  return (<>
    <PageHeader title="Nhân viên" desc="Hồ sơ nhân viên của nhà hàng"><Button onClick={() => setF({ ...blank })}><Plus className="h-4 w-4" /> Thêm nhân viên</Button></PageHeader>
    <Card><CardContent className="pt-5">
      <Table><THead><TR><TH>Họ tên</TH><TH>Số điện thoại</TH><TH>Email khôi phục</TH><TH>Ngày vào làm</TH><TH>Tài khoản</TH><TH>Trạng thái</TH><TH /></TR></THead><TBody>
        {pg.items.map((n) => <TR key={n.ma_nv}><TD className="font-medium">{n.ho_ten}</TD><TD>{n.sdt}</TD><TD>{n.email || <span className="text-muted-foreground">Chưa nhập</span>}</TD><TD>{fmtD(n.ngay_vao_lam)}</TD>
          <TD>{n.ten_dang_nhap ? <>{n.ten_dang_nhap}<div className="text-xs text-muted-foreground">{n.ten_vai_tro}</div></> : <span className="text-muted-foreground">Chưa có</span>}</TD>
          <TD><Badge variant={n.trang_thai === 'dang_lam' ? 'green' : 'secondary'}>{n.trang_thai === 'dang_lam' ? 'Đang làm' : 'Đã nghỉ'}</Badge></TD>
          <TD className="space-x-1 text-right"><Button size="sm" variant="outline" onClick={() => setF({ ...n, sdt: n.sdt || '', email: n.email || '', ngay_sinh: n.ngay_sinh || '', dia_chi: n.dia_chi || '', ngay_vao_lam: n.ngay_vao_lam || '' })}>Sửa</Button>
            {n.trang_thai === 'dang_lam' ? <Button size="sm" variant="outline" onClick={() => setTT(n, 'nghi_viec')}>Nghỉ việc</Button> : <Button size="sm" variant="outline" onClick={() => setTT(n, 'dang_lam')}>Đi làm lại</Button>}</TD></TR>)}</TBody></Table>
      {!rows.length && <Empty>Chưa có nhân viên</Empty>}
      <Pagination {...pg} onPageChange={pg.setPage} onPageSizeChange={pg.setPageSize} />
    </CardContent></Card>
    <Dialog open={!!f} title={f?.ma_nv ? 'Sửa nhân viên' : 'Thêm nhân viên'} className="max-w-[520px]" onClose={() => setF(null)} footer={<><Button variant="outline" onClick={() => setF(null)}>Hủy</Button><Button onClick={save}>Lưu</Button></>}>
      {f && <><Field label="Họ tên"><Input value={f.ho_ten} onChange={(e) => setF({ ...f, ho_ten: e.target.value })} /></Field>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Số điện thoại"><Input value={f.sdt} onChange={(e) => setF({ ...f, sdt: e.target.value })} /></Field>
          <Field label="Ngày sinh"><Input type="date" value={f.ngay_sinh} onChange={(e) => setF({ ...f, ngay_sinh: e.target.value })} /></Field></div>
        <Field label="Email khôi phục"><Input type="email" autoComplete="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} /><span className="block text-xs text-muted-foreground">Dùng để nhận liên kết khi quên mật khẩu.</span></Field>
        <Field label="Địa chỉ"><Input value={f.dia_chi} onChange={(e) => setF({ ...f, dia_chi: e.target.value })} /></Field>
        <Field label="Ngày vào làm"><Input type="date" value={f.ngay_vao_lam} onChange={(e) => setF({ ...f, ngay_vao_lam: e.target.value })} /></Field></>}
    </Dialog>
  </>);
}
