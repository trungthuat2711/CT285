import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { api } from '@/lib/api';
import { money, fmtDT } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { PageHeader, Empty } from '@/components/ui/field';
import { useRun } from '@/components/ui/feedback';
import BillDialog from '@/components/Bill';
import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/components/ui/usePagination';

export default function Invoices() {
  const run = useRun(); const [f, setF] = useState({ q: '', method: '', from: '', to: '' }); const [rows, setRows] = useState([]); const [bill, setBill] = useState(null);
  const pg = usePagination(rows, `${f.q}|${f.method}|${f.from}|${f.to}`);
  useEffect(() => { run(async () => setRows(await api(`/invoices?q=${encodeURIComponent(f.q)}&method=${f.method}&from=${f.from}&to=${f.to}`))); }, [f]);
  return (<>
    <PageHeader title="Hóa đơn" desc="Tra cứu, lọc và in lại hóa đơn" />
    <Card><CardContent className="space-y-4 pt-5">
      <div className="flex flex-wrap gap-2">
        <Input className="w-56" placeholder="Tìm theo mã hoặc tên bàn" value={f.q} onChange={(e) => setF({ ...f, q: e.target.value })} />
        <Select value={f.method} onChange={(e) => setF({ ...f, method: e.target.value })}><option value="">Mọi phương thức</option><option value="tien_mat">Tiền mặt</option><option value="chuyen_khoan">Chuyển khoản</option></Select>
        <Input className="w-40" type="date" value={f.from} onChange={(e) => setF({ ...f, from: e.target.value })} /><Input className="w-40" type="date" value={f.to} onChange={(e) => setF({ ...f, to: e.target.value })} />
      </div>
      <Table><THead><TR><TH>Mã</TH><TH>Bàn</TH><TH>Thời gian</TH><TH>Thu ngân</TH><TH>Phương thức</TH><TH className="text-right">Thành tiền</TH><TH /></TR></THead><TBody>
        {pg.items.map((r) => <TR key={r.ma_hd}><TD>HD{r.ma_hd}</TD><TD>{r.ten_ban}</TD><TD>{fmtDT(r.thoi_gian_tt)}</TD><TD>{r.thu_ngan}</TD><TD>{r.phuong_thuc === 'tien_mat' ? 'Tiền mặt' : 'Chuyển khoản'}</TD>
          <TD className="text-right font-medium">{money(r.thanh_tien)}</TD><TD className="text-right"><Button size="sm" variant="outline" onClick={() => setBill(r.ma_hd)}><Printer className="h-3 w-3" /> In</Button></TD></TR>)}</TBody></Table>
      {!rows.length && <Empty>Không có hóa đơn</Empty>}
      <Pagination {...pg} onPageChange={pg.setPage} onPageSizeChange={pg.setPageSize} />
      {rows.length > 0 && <p className="text-right text-sm text-muted-foreground">{rows.length} hóa đơn · Tổng: <b className="text-foreground">{money(rows.reduce((s, r) => s + r.thanh_tien, 0))}</b></p>}
    </CardContent></Card>
    <BillDialog id={bill} onClose={() => setBill(null)} />
  </>);
}
