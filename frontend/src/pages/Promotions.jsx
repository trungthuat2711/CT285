import { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { api } from '@/lib/api';
import { money, fmtD } from '@/lib/utils';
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

const blank = { ma_code: '', ten_km: '', loai: 'phan_tram', gia_tri: '', don_toi_thieu: 0, ngay_bat_dau: '', ngay_ket_thuc: '', trang_thai: 'hoat_dong' };
export default function Promotions() {
  const run = useRun(); const { toast } = useFeedback(); const [rows, setRows] = useState([]); const [f, setF] = useState(null);
  const pg = usePagination(rows);
  const load = async () => setRows(await api('/promotions'));
  useEffect(() => { run(load); }, []);
  const save = async () => {
    const g = Number(f.gia_tri);
    if (!f.ten_km.trim() || (!f.ma_km && !f.ma_code.trim()) || !(g > 0) || !f.ngay_bat_dau || !f.ngay_ket_thuc) return toast.error('Vui lòng nhập đủ mã, tên, giá trị và thời gian áp dụng');
    if (f.loai === 'phan_tram' && g > 100) return toast.error('Phần trăm giảm tối đa 100');
    if (f.ngay_ket_thuc < f.ngay_bat_dau) return toast.error('Ngày kết thúc phải sau ngày bắt đầu');
    const body = { ...f, gia_tri: g, don_toi_thieu: Number(f.don_toi_thieu) || 0 };
    if (await run(() => api(f.ma_km ? '/promotions/' + f.ma_km : '/promotions', { method: f.ma_km ? 'PATCH' : 'POST', body }), 'Đã lưu khuyến mãi')) { setF(null); load(); }
  };
  const toggle = async (k) => { await run(() => api('/promotions/' + k.ma_km, { method: 'PATCH', body: { trang_thai: k.trang_thai === 'hoat_dong' ? 'ngung' : 'hoat_dong' } })); load(); };
  return (<>
    <PageHeader title="Khuyến mãi" desc="Mã giảm giá áp dụng khi thanh toán"><Button onClick={() => setF({ ...blank })}><Plus className="h-4 w-4" /> Thêm khuyến mãi</Button></PageHeader>
    <Card><CardContent className="pt-5">
      <Table><THead><TR><TH>Mã</TH><TH>Tên</TH><TH>Mức giảm</TH><TH>Đơn tối thiểu</TH><TH>Thời gian</TH><TH>Trạng thái</TH><TH /></TR></THead><TBody>
        {pg.items.map((k) => <TR key={k.ma_km}><TD className="font-mono font-medium">{k.ma_code}</TD><TD>{k.ten_km}</TD><TD>{k.loai === 'phan_tram' ? k.gia_tri + '%' : money(k.gia_tri)}</TD><TD>{money(k.don_toi_thieu)}</TD>
          <TD className="text-xs">{fmtD(k.ngay_bat_dau)} – {fmtD(k.ngay_ket_thuc)}</TD><TD><Badge variant={k.trang_thai === 'hoat_dong' ? 'green' : 'secondary'}>{k.trang_thai === 'hoat_dong' ? 'Đang áp dụng' : 'Ngừng'}</Badge></TD>
          <TD className="space-x-1 text-right"><Button size="sm" variant="outline" onClick={() => setF({ ...k })}>Sửa</Button><Button size="sm" variant="outline" onClick={() => toggle(k)}>{k.trang_thai === 'hoat_dong' ? 'Ngừng' : 'Bật'}</Button></TD></TR>)}</TBody></Table>
      {!rows.length && <Empty>Chưa có khuyến mãi</Empty>}
      <Pagination {...pg} onPageChange={pg.setPage} onPageSizeChange={pg.setPageSize} />
    </CardContent></Card>
    <Dialog open={!!f} title={f?.ma_km ? 'Sửa khuyến mãi' : 'Thêm khuyến mãi'} className="max-w-[520px]" onClose={() => setF(null)} footer={<><Button variant="outline" onClick={() => setF(null)}>Hủy</Button><Button onClick={save}>Lưu</Button></>}>
      {f && <><div className="grid gap-3 sm:grid-cols-2"><Field label="Mã"><Input disabled={!!f.ma_km} value={f.ma_code} onChange={(e) => setF({ ...f, ma_code: e.target.value.toUpperCase() })} /></Field>
        <Field label="Tên chương trình"><Input value={f.ten_km} onChange={(e) => setF({ ...f, ten_km: e.target.value })} /></Field></div>
        <div className="grid gap-3 sm:grid-cols-3"><Field label="Loại"><Select className="w-full" value={f.loai} onChange={(e) => setF({ ...f, loai: e.target.value })}><option value="phan_tram">Phần trăm</option><option value="so_tien">Số tiền</option></Select></Field>
          <Field label={f.loai === 'phan_tram' ? 'Giảm (%)' : 'Giảm (đ)'}><Input type="number" min="1" value={f.gia_tri} onChange={(e) => setF({ ...f, gia_tri: e.target.value })} /></Field>
          <Field label="Đơn tối thiểu"><Input type="number" min="0" value={f.don_toi_thieu} onChange={(e) => setF({ ...f, don_toi_thieu: e.target.value })} /></Field></div>
        <div className="grid gap-3 sm:grid-cols-2"><Field label="Từ ngày"><Input type="date" value={f.ngay_bat_dau} onChange={(e) => setF({ ...f, ngay_bat_dau: e.target.value })} /></Field>
          <Field label="Đến ngày"><Input type="date" value={f.ngay_ket_thuc} onChange={(e) => setF({ ...f, ngay_ket_thuc: e.target.value })} /></Field></div></>}
    </Dialog>
  </>);
}
