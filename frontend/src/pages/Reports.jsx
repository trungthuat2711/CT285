import { useEffect, useState } from 'react';
import { Printer, Wallet, Receipt, TrendingUp, Percent } from 'lucide-react';
import { api } from '@/lib/api';
import { money, fmtD } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { PageHeader, Empty } from '@/components/ui/field';
import { useRun } from '@/components/ui/feedback';
import PrintPortal from '@/components/PrintPortal';

export default function Reports() {
  const run = useRun(); const [from, setFrom] = useState(''); const [to, setTo] = useState('');
  const [d, setD] = useState({ sum: null, top: [], staff: [], daily: [] });
  useEffect(() => {
    const q = `?from=${from}&to=${to}`;
    run(async () => { const [sum, top, staff, daily] = await Promise.all(['summary', 'top-items', 'by-staff', 'daily'].map((p) => api('/reports/' + p + q))); setD({ sum, top, staff, daily }); });
  }, [from, to]);
  const { sum, top, staff, daily } = d;
  const mx = Math.max(1, ...top.map((t) => Number(t.so_luong))), mxd = Math.max(1, ...daily.map((x) => Number(x.doanh_thu)));
  const tb = sum && sum.so_hoa_don ? sum.doanh_thu / sum.so_hoa_don : 0;
  const kpi = sum ? [[Wallet, 'Doanh thu', money(sum.doanh_thu)], [Receipt, 'Số hóa đơn', sum.so_hoa_don], [TrendingUp, 'Trung bình / hóa đơn', money(Math.round(tb))], [Percent, 'Tổng giảm giá', money(sum.tong_giam)]] : [];
  const ky = from || to ? `${from ? fmtD(from) : '...'} – ${to ? fmtD(to) : '...'}` : 'Toàn bộ thời gian';
  const bd = { border: '1px solid #444', padding: '4px 8px', textAlign: 'left' };
  const PT = ({ rows, cols }) => <table style={{ width: '100%', borderCollapse: 'collapse', marginBottom: 16, fontSize: 13 }}><thead><tr>{cols.map((c) => <th key={c} style={bd}>{c}</th>)}</tr></thead><tbody>{rows.map((r, i) => <tr key={i}>{r.map((c, j) => <td key={j} style={bd}>{c}</td>)}</tr>)}</tbody></table>;
  return (<>
    <PageHeader title="Báo cáo thống kê" desc={ky}>
      <Input className="w-40" type="date" value={from} onChange={(e) => setFrom(e.target.value)} /><Input className="w-40" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
      <Button onClick={() => window.print()}><Printer className="h-4 w-4" /> In báo cáo</Button>
    </PageHeader>
    <div className="mb-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">{kpi.map(([Icon, l, v]) => (
      <Card key={l}><CardContent className="flex items-center gap-4 pt-5"><span className="grid h-11 w-11 place-items-center rounded-xl bg-secondary text-primary"><Icon className="h-5 w-5" /></span>
        <div><p className="text-xs text-muted-foreground">{l}</p><p className="text-xl font-semibold tracking-tight">{v}</p></div></CardContent></Card>))}</div>
    <Card className="mb-6"><CardHeader><CardTitle>Doanh thu theo ngày</CardTitle></CardHeader><CardContent>
      {daily.length ? <div className="flex h-44 items-end gap-2 overflow-x-auto pt-4">{daily.map((x) => (
        <div key={x.ngay} className="flex min-w-[44px] flex-1 flex-col items-center justify-end gap-1" title={`${fmtD(x.ngay)}: ${money(x.doanh_thu)}`}>
          <span className="text-[10px] text-muted-foreground">{Math.round(x.doanh_thu / 1000)}k</span>
          <div className="w-full rounded-t-md bg-primary" style={{ height: Math.max(4, (x.doanh_thu / mxd) * 110) }} /><span className="text-[10px]">{x.ngay.slice(8, 10)}/{x.ngay.slice(5, 7)}</span></div>))}</div> : <Empty>Chưa có dữ liệu</Empty>}
    </CardContent></Card>
    <div className="grid gap-6 md:grid-cols-2">
      <Card><CardHeader><CardTitle>Món bán chạy</CardTitle></CardHeader><CardContent className="space-y-3">
        {top.map((t) => <div key={t.ten_mon} className="text-sm"><div className="mb-1 flex justify-between"><span>{t.ten_mon}</span><b>{t.so_luong}</b></div><div className="h-2 rounded-full bg-secondary"><div className="h-2 rounded-full bg-primary" style={{ width: (t.so_luong / mx) * 100 + '%' }} /></div></div>)}
        {!top.length && <Empty>Chưa có dữ liệu</Empty>}</CardContent></Card>
      <Card><CardHeader><CardTitle>Doanh thu theo nhân viên</CardTitle></CardHeader><CardContent>
        <Table><THead><TR><TH>Nhân viên</TH><TH>Số HĐ</TH><TH className="text-right">Doanh thu</TH></TR></THead><TBody>{staff.map((s) => <TR key={s.ho_ten}><TD>{s.ho_ten}</TD><TD>{s.so_hd}</TD><TD className="text-right">{money(s.doanh_thu)}</TD></TR>)}</TBody></Table>
        {!staff.length && <Empty>Chưa có dữ liệu</Empty>}</CardContent></Card>
    </div>
    <PrintPortal><div style={{ fontFamily: 'serif', color: '#000' }}>
      <h1 style={{ textAlign: 'center', fontSize: 20 }}>BÁO CÁO THỐNG KÊ DOANH THU – NHÀ HÀNG NHÓM 6</h1>
      <p style={{ textAlign: 'center', marginBottom: 16 }}>Kỳ báo cáo: {ky} · In lúc {new Date().toLocaleString('vi-VN')}</p>
      {sum && <PT cols={['Chỉ tiêu', 'Giá trị']} rows={[['Doanh thu', money(sum.doanh_thu)], ['Số hóa đơn', sum.so_hoa_don], ['Trung bình / hóa đơn', money(Math.round(tb))], ['Tổng giảm giá', money(sum.tong_giam)]]} />}
      <h3>Doanh thu theo ngày</h3><PT cols={['Ngày', 'Số HĐ', 'Doanh thu']} rows={daily.map((x) => [fmtD(x.ngay), x.so_hd, money(x.doanh_thu)])} />
      <h3>Món bán chạy</h3><PT cols={['Món', 'Số lượng', 'Doanh thu']} rows={top.map((t) => [t.ten_mon, t.so_luong, money(t.doanh_thu)])} />
      <h3>Doanh thu theo nhân viên</h3><PT cols={['Nhân viên', 'Số HĐ', 'Doanh thu']} rows={staff.map((s) => [s.ho_ten, s.so_hd, money(s.doanh_thu)])} />
    </div></PrintPortal>
  </>);
}
