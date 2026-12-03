import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { toSql, toInput, fmtDT } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { Field, PageHeader, Empty } from '@/components/ui/field';
import { useFeedback, useRun } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/components/ui/usePagination';

const blank = { ma_ban: '', ten_khach: '', sdt: '', gio: '', so_nguoi: 2, ghi_chu: '' };
export default function Reservations() {
  const { user } = useAuth(); const run = useRun(); const { confirm, toast } = useFeedback();
  const [tables, setTables] = useState([]); const [list, setList] = useState([]); const [f, setF] = useState(blank); const [ed, setEd] = useState(null);
  const listPg = usePagination(list);
  const load = async () => { setTables(await api('/tables')); setList(await api('/reservations')); };
  useEffect(() => { run(load); }, []);
  const submit = async () => {
    if (!f.ma_ban || !f.ten_khach.trim() || !f.gio) return toast.error('Vui lòng chọn bàn, nhập tên khách và giờ đến');
    if (await run(() => api('/reservations', { method: 'POST', body: { ma_ban: Number(f.ma_ban), ten_khach: f.ten_khach, sdt: f.sdt, so_nguoi: Number(f.so_nguoi), thoi_gian_den: toSql(f.gio), ghi_chu: f.ghi_chu } }), 'Đã đặt bàn')) { setF(blank); load(); }
  };
  const save = async () => {
    if (await run(() => api('/reservations/' + ed.ma_dat_ban, { method: 'PATCH', body: { ten_khach: ed.ten_khach, sdt: ed.sdt, so_nguoi: Number(ed.so_nguoi), ghi_chu: ed.ghi_chu, thoi_gian_den: toSql(ed.gio) } }), 'Đã cập nhật')) { setEd(null); load(); }
  };
  const huy = async (d) => { if (await confirm(`Hủy đặt bàn của ${d.ten_khach}?`, { danger: true, confirmText: 'Hủy đặt' })) { await run(() => api(`/reservations/${d.ma_dat_ban}/cancel`, { method: 'POST' }), 'Đã hủy đặt bàn'); load(); } };
  const seat = async (d) => { await run(() => api(`/reservations/${d.ma_dat_ban}/seat`, { method: 'POST' }), 'Đã nhận bàn'); load(); };
  return (<>
    <PageHeader title="Đặt bàn" desc="Nhập thông tin khi khách đặt qua hotline hoặc đến trực tiếp" />
    <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
      <Card><CardHeader><CardTitle>Đặt bàn mới</CardTitle></CardHeader><CardContent className="space-y-3">
        <Field label="Bàn"><Select className="w-full" value={f.ma_ban} onChange={(e) => setF({ ...f, ma_ban: e.target.value })}><option value="">-- Chọn bàn --</option>
          {tables.filter((t) => t.trang_thai !== 'co_khach').map((t) => <option key={t.ma_ban} value={t.ma_ban}>{t.ten_ban} – {t.so_cho} chỗ ({t.ten_khu_vuc})</option>)}</Select></Field>
        <Field label="Tên khách"><Input value={f.ten_khach} onChange={(e) => setF({ ...f, ten_khach: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-2"><Field label="Số điện thoại"><Input value={f.sdt} onChange={(e) => setF({ ...f, sdt: e.target.value })} /></Field>
          <Field label="Số người"><Input type="number" min="1" value={f.so_nguoi} onChange={(e) => setF({ ...f, so_nguoi: e.target.value })} /></Field></div>
        <Field label="Giờ đến"><Input type="datetime-local" value={f.gio} onChange={(e) => setF({ ...f, gio: e.target.value })} /></Field>
        <Field label="Ghi chú"><Input value={f.ghi_chu} onChange={(e) => setF({ ...f, ghi_chu: e.target.value })} /></Field>
        <Button className="w-full" onClick={submit}>Đặt bàn</Button>
      </CardContent></Card>
      <Card><CardHeader><CardTitle>Đặt bàn đang chờ ({list.length})</CardTitle></CardHeader><CardContent>
        <Table><THead><TR><TH>Giờ đến</TH><TH>Bàn</TH><TH>Khách</TH><TH>Người</TH><TH /></TR></THead><TBody>
          {listPg.items.map((d) => <TR key={d.ma_dat_ban}><TD>{fmtDT(d.thoi_gian_den)}</TD><TD>{d.ten_ban}</TD>
            <TD>{d.ten_khach}<div className="text-xs text-muted-foreground">{d.sdt}{d.ghi_chu ? ` · ${d.ghi_chu}` : ''}</div></TD><TD>{d.so_nguoi}</TD>
            <TD className="space-x-1 text-right">{user.role !== 'tn' && <Button size="sm" onClick={() => seat(d)}>Nhận bàn</Button>}
              <Button size="sm" variant="outline" onClick={() => setEd({ ...d, gio: toInput(d.thoi_gian_den), ghi_chu: d.ghi_chu || '', sdt: d.sdt || '' })}>Sửa</Button>
              <Button size="sm" variant="outline" onClick={() => huy(d)}>Hủy</Button></TD></TR>)}</TBody></Table>
        {!list.length && <Empty>Chưa có đặt bàn nào</Empty>}
        <Pagination {...listPg} onPageChange={listPg.setPage} onPageSizeChange={listPg.setPageSize} />
      </CardContent></Card>
    </div>
    <Dialog open={!!ed} title={`Sửa đặt bàn – ${ed?.ten_ban}`} onClose={() => setEd(null)} footer={<><Button variant="outline" onClick={() => setEd(null)}>Đóng</Button><Button onClick={save}>Lưu</Button></>}>
      {ed && <><Field label="Tên khách"><Input value={ed.ten_khach} onChange={(e) => setEd({ ...ed, ten_khach: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-2"><Field label="Số điện thoại"><Input value={ed.sdt} onChange={(e) => setEd({ ...ed, sdt: e.target.value })} /></Field>
          <Field label="Số người"><Input type="number" min="1" value={ed.so_nguoi} onChange={(e) => setEd({ ...ed, so_nguoi: e.target.value })} /></Field></div>
        <Field label="Giờ đến"><Input type="datetime-local" value={ed.gio} onChange={(e) => setEd({ ...ed, gio: e.target.value })} /></Field>
        <Field label="Ghi chú"><Input value={ed.ghi_chu} onChange={(e) => setEd({ ...ed, ghi_chu: e.target.value })} /></Field></>}
    </Dialog>
  </>);
}
