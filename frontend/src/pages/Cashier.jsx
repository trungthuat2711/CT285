import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { money, cn, TRANG_THAI_MON } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/field';
import { useRun } from '@/components/ui/feedback';
import BillDialog from '@/components/Bill';

export default function Cashier() {
  const run = useRun();
  const [tables, setTables] = useState([]); const [sel, setSel] = useState(null); const [order, setOrder] = useState(null);
  const [code, setCode] = useState(''); const [giam, setGiam] = useState(0); const [pt, setPt] = useState('tien_mat'); const [bill, setBill] = useState(null);
  const load = async () => setTables((await api('/tables')).filter((t) => t.trang_thai === 'co_khach'));
  useEffect(() => { run(load); }, []);
  const pick = async (id) => { setSel(id); setCode(''); setGiam(0); setOrder(await run(() => api('/orders/by-table/' + id)) || null); };
  const apply = async () => {
    if (!code.trim()) { setGiam(0); return; }
    const r = await run(() => api(`/promotions/check?code=${encodeURIComponent(code.trim())}&tong=${order.tam_tinh}`));
    if (r) setGiam(r.giam); else setGiam(0);
  };
  const pay = async () => {
    const r = await run(() => api(`/orders/${order.ma_dh}/pay`, { method: 'POST', body: { ma_code: code.trim() || undefined, phuong_thuc: pt } }), 'Thanh toán thành công');
    if (r) { setBill(r.ma_hd); setOrder(null); setSel(null); load(); }
  };
  return (<>
    <PageHeader title="Thanh toán" desc="Chọn bàn đang phục vụ để lập hóa đơn" />
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div className="grid grid-cols-2 content-start gap-3">
        {tables.map((t) => <button key={t.ma_ban} onClick={() => pick(t.ma_ban)} className={cn('rounded-lg border border-t-4 border-t-rose-500 bg-card p-3 text-left shadow-sm hover:shadow-md', sel === t.ma_ban && 'ring-2 ring-primary')}>
          <p className="font-semibold">{t.ten_ban}</p><p className="text-xs text-muted-foreground">{t.ten_khu_vuc}</p></button>)}
        {!tables.length && <p className="col-span-2 text-sm text-muted-foreground">Không có bàn nào đang phục vụ.</p>}
      </div>
      <Card className="p-5">
        {!order && <p className="py-16 text-center text-sm text-muted-foreground">Chọn một bàn để thanh toán.</p>}
        {order && <div className="space-y-4">
          <h2 className="text-lg font-semibold">Hóa đơn – đơn #{order.ma_dh}</h2>
          <div className="divide-y rounded-lg border">{order.items.filter((i) => i.trang_thai_mon !== 'huy').map((i) => { const [l, v] = TRANG_THAI_MON[i.trang_thai_mon]; return (
            <div key={i.ma_ctdh} className="flex items-center gap-3 px-3 py-2 text-sm"><span className="flex-1">{i.ten_mon} × {i.so_luong}</span><Badge variant={v}>{l}</Badge><span className="w-24 text-right">{money(i.so_luong * i.don_gia)}</span></div>); })}</div>
          <div className="flex gap-2"><Input placeholder="Mã khuyến mãi (GIAM10, GIAM20K)" value={code} onChange={(e) => setCode(e.target.value)} /><Button variant="outline" onClick={apply}>Áp dụng</Button></div>
          <div className="space-y-1 rounded-lg bg-secondary p-4 text-sm">
            <p className="flex justify-between"><span>Tạm tính</span><span>{money(order.tam_tinh)}</span></p>
            <p className="flex justify-between"><span>Giảm giá</span><span>-{money(giam)}</span></p>
            <p className="flex justify-between border-t pt-2 text-lg font-semibold"><span>Thanh toán</span><span>{money(order.tam_tinh - giam)}</span></p>
          </div>
          <div className="flex gap-2"><Select className="flex-1" value={pt} onChange={(e) => setPt(e.target.value)}><option value="tien_mat">Tiền mặt</option><option value="chuyen_khoan">Chuyển khoản (đã nhận tiền)</option></Select><Button size="lg" onClick={pay}>Thanh toán</Button></div>
        </div>}
      </Card>
    </div>
    <BillDialog id={bill} onClose={() => setBill(null)} />
  </>);
}
