import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { TRANG_THAI_BAN } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { Field, PageHeader, Empty } from '@/components/ui/field';
import { useFeedback, useRun } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/components/ui/usePagination';

export default function Areas() {
  const run = useRun(); const { confirm, toast } = useFeedback();
  const [zones, setZones] = useState([]); const [tables, setTables] = useState([]); const [z, setZ] = useState(null); const [b, setB] = useState(null);
  const zonesPg = usePagination(zones);
  const tablesPg = usePagination(tables);
  const load = async () => { setZones(await api('/tables/zones')); setTables(await api('/tables')); };
  useEffect(() => { run(load); }, []);
  const saveZ = async () => {
    if (!z.ten_khu_vuc.trim()) return toast.error('Tên khu vực là bắt buộc');
    if (await run(() => api(z.ma_khu_vuc ? '/tables/zones/' + z.ma_khu_vuc : '/tables/zones', { method: z.ma_khu_vuc ? 'PATCH' : 'POST', body: z }), 'Đã lưu khu vực')) { setZ(null); load(); }
  };
  const delZ = async (x) => { if (await confirm(`Xóa khu vực "${x.ten_khu_vuc}"?`, { danger: true, confirmText: 'Xóa' })) { await run(() => api('/tables/zones/' + x.ma_khu_vuc, { method: 'DELETE' }), 'Đã xóa khu vực'); load(); } };
  const saveB = async () => {
    const n = Number(b.so_cho);
    if (!b.ten_ban.trim() || !b.ma_khu_vuc || !Number.isInteger(n) || n < 1) return toast.error('Nhập tên bàn, khu vực và số chỗ hợp lệ');
    if (await run(() => api(b.ma_ban ? '/tables/' + b.ma_ban : '/tables', { method: b.ma_ban ? 'PATCH' : 'POST', body: { ten_ban: b.ten_ban, so_cho: n, ma_khu_vuc: b.ma_khu_vuc } }), 'Đã lưu bàn')) { setB(null); load(); }
  };
  const delB = async (x) => { if (await confirm(`Xóa "${x.ten_ban}"?`, { danger: true, confirmText: 'Xóa' })) { await run(() => api('/tables/' + x.ma_ban, { method: 'DELETE' }), 'Đã xóa bàn'); load(); } };
  return (<>
    <PageHeader title="Bàn & khu vực" desc="Thêm, sửa, xóa khu vực và bàn của nhà hàng" />
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <Card><CardHeader className="flex-row items-center justify-between space-y-0"><CardTitle>Khu vực</CardTitle><Button size="sm" onClick={() => setZ({ ten_khu_vuc: '' })}><Plus className="h-4 w-4" /> Thêm</Button></CardHeader><CardContent>
        <Table><TBody>{zonesPg.items.map((x) => <TR key={x.ma_khu_vuc}><TD>{x.ten_khu_vuc}<div className="text-xs text-muted-foreground">{x.so_ban} bàn</div></TD>
          <TD className="space-x-1 text-right"><Button size="sm" variant="outline" onClick={() => setZ({ ...x })}>Sửa</Button><Button size="sm" variant="outline" onClick={() => delZ(x)}>Xóa</Button></TD></TR>)}</TBody></Table>
        {!zones.length && <Empty>Chưa có khu vực</Empty>}<Pagination {...zonesPg} onPageChange={zonesPg.setPage} onPageSizeChange={zonesPg.setPageSize} /></CardContent></Card>
      <Card><CardHeader className="flex-row items-center justify-between space-y-0"><CardTitle>Danh sách bàn</CardTitle><Button size="sm" onClick={() => setB({ ten_ban: '', so_cho: 4, ma_khu_vuc: zones[0]?.ma_khu_vuc || '' })}><Plus className="h-4 w-4" /> Thêm bàn</Button></CardHeader><CardContent>
        <Table><THead><TR><TH>Bàn</TH><TH>Khu vực</TH><TH>Số chỗ</TH><TH>Trạng thái</TH><TH /></TR></THead><TBody>
          {tablesPg.items.map((t) => <TR key={t.ma_ban}><TD className="font-medium">{t.ten_ban}</TD><TD>{t.ten_khu_vuc}</TD><TD>{t.so_cho}</TD><TD>{TRANG_THAI_BAN[t.trang_thai]}</TD>
            <TD className="space-x-1 text-right"><Button size="sm" variant="outline" onClick={() => setB({ ...t })}>Sửa</Button><Button size="sm" variant="outline" onClick={() => delB(t)}>Xóa</Button></TD></TR>)}</TBody></Table>
        {!tables.length && <Empty>Chưa có bàn</Empty>}<Pagination {...tablesPg} onPageChange={tablesPg.setPage} onPageSizeChange={tablesPg.setPageSize} /></CardContent></Card>
    </div>
    <Dialog open={!!z} title={z?.ma_khu_vuc ? 'Sửa khu vực' : 'Thêm khu vực'} onClose={() => setZ(null)} footer={<><Button variant="outline" onClick={() => setZ(null)}>Hủy</Button><Button onClick={saveZ}>Lưu</Button></>}>
      {z && <Field label="Tên khu vực"><Input value={z.ten_khu_vuc} onChange={(e) => setZ({ ...z, ten_khu_vuc: e.target.value })} /></Field>}</Dialog>
    <Dialog open={!!b} title={b?.ma_ban ? 'Sửa bàn' : 'Thêm bàn'} onClose={() => setB(null)} footer={<><Button variant="outline" onClick={() => setB(null)}>Hủy</Button><Button onClick={saveB}>Lưu</Button></>}>
      {b && <><Field label="Tên bàn"><Input value={b.ten_ban} onChange={(e) => setB({ ...b, ten_ban: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-2"><Field label="Khu vực"><Select className="w-full" value={b.ma_khu_vuc} onChange={(e) => setB({ ...b, ma_khu_vuc: e.target.value })}>{zones.map((x) => <option key={x.ma_khu_vuc} value={x.ma_khu_vuc}>{x.ten_khu_vuc}</option>)}</Select></Field>
          <Field label="Số chỗ"><Input type="number" min="1" value={b.so_cho} onChange={(e) => setB({ ...b, so_cho: e.target.value })} /></Field></div></>}</Dialog>
  </>);
}
