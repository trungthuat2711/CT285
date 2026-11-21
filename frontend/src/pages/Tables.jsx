import { useEffect, useState } from 'react';
import { Plus, Minus, Search, ArrowRightLeft, Layers, Soup, Coffee, Salad, Cookie, Utensils } from 'lucide-react';
import { api } from '@/lib/api';
import { money, norm, cn, TRANG_THAI_MON, TRANG_THAI_BAN } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Field, PageHeader } from '@/components/ui/field';
import { useFeedback, useRun } from '@/components/ui/feedback';
import MenuItemImage from '@/components/MenuItemImage';
import { useAuth } from '@/lib/auth';

const BORDER = { trong: 'border-t-emerald-500', da_dat: 'border-t-amber-500', co_khach: 'border-t-rose-500' };
const ICON = { 'Khai vị': Salad, 'Món chính': Soup, 'Đồ uống': Coffee, 'Tráng miệng': Cookie };

export default function Tables() {
  const run = useRun(); const { confirm } = useFeedback();
  const { user } = useAuth(); const ro = user.role === 'tn'; // Thu ngân chỉ được xem sơ đồ bàn
  const [tables, setTables] = useState([]); const [menu, setMenu] = useState([]); const [sel, setSel] = useState(null); const [order, setOrder] = useState(null);
  const [zone, setZone] = useState('all'); const [q, setQ] = useState(''); const [cat, setCat] = useState('all'); const [note, setNote] = useState('');
  const [dlg, setDlg] = useState(null); const [target, setTarget] = useState('');
  const cur = tables.find((t) => t.ma_ban === sel);

  const loadTables = async () => setTables(await api('/tables'));
  const loadOrder = async (id) => { try { setOrder(id ? await api('/orders/by-table/' + id) : null); } catch { setOrder(null); } };
  useEffect(() => { run(async () => { await loadTables(); setMenu(await api('/menu')); }); }, []);
  useEffect(() => { loadOrder(sel); }, [sel]);
  const act = async (fn, ok) => { const r = await run(fn, ok); await loadTables(); await loadOrder(sel); return r; };

  const zones = [...new Set(tables.map((t) => t.ten_khu_vuc))];
  const cats = [...new Set(menu.map((m) => m.ten_dm))];
  const shown = menu.filter((m) => m.trang_thai !== 'ngung' && (cat === 'all' || m.ten_dm === cat) && norm(m.ten_mon).includes(norm(q)));
  const chuaGui = order?.items.some((i) => i.trang_thai_mon === 'cho_gui');
  const patchItem = (id, trang_thai) => act(() => api('/orders/items/' + id, { method: 'PATCH', body: { trang_thai } }));
  const setQty = (id, n) => act(() => api(`/orders/items/${id}/quantity`, { method: 'PATCH', body: { so_luong: n } }));
  const addItem = async (m) => { if (await act(() => api(`/orders/${order.ma_dh}/items`, { method: 'POST', body: { ma_mon: m.ma_mon, so_luong: 1, ghi_chu: note.trim() } }))) setNote(''); };
  const huyMon = async (i) => { if (await confirm(`Hủy món "${i.ten_mon}"?`, { danger: true, confirmText: 'Hủy món' })) patchItem(i.ma_ctdh, 'huy'); };
  const submitDlg = async () => {
    if (!target) return;
    const ok = await act(() => api(`/tables/${sel}/${dlg}`, { method: 'POST', body: { to: Number(target) } }), dlg === 'move' ? 'Đã chuyển bàn' : 'Đã gộp bàn');
    if (ok) { setSel(Number(target)); setDlg(null); setTarget(''); }
  };
  const opts = tables.filter((t) => t.ma_ban !== sel && (dlg === 'move' ? t.trang_thai === 'trong' : t.trang_thai === 'co_khach'));

  return (<>
    <PageHeader title="Sơ đồ bàn" desc="Chọn bàn để mở bàn, gọi món, chuyển hoặc gộp bàn" />
    <div className="grid gap-6 lg:grid-cols-[320px_1fr]">
      <div>
        <div className="mb-3 flex flex-wrap gap-1">
          {['all', ...zones].map((z) => <button key={z} onClick={() => setZone(z)} className={cn('rounded-full border px-3 py-1 text-xs font-medium', zone === z ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-muted-foreground')}>{z === 'all' ? 'Tất cả' : z}</button>)}
        </div>
        <div className="grid grid-cols-2 gap-3">
          {tables.filter((t) => zone === 'all' || t.ten_khu_vuc === zone).map((t) => (
            <button key={t.ma_ban} onClick={() => setSel(t.ma_ban)} className={cn('rounded-lg border border-t-4 bg-card p-3 text-left shadow-sm transition hover:shadow-md', BORDER[t.trang_thai], sel === t.ma_ban && 'ring-2 ring-primary')}>
              <p className="font-semibold">{t.ten_ban}</p>
              <p className="text-xs text-muted-foreground">{t.so_cho} chỗ · {t.ten_khu_vuc}</p>
              <p className="mt-1 text-xs font-medium">{TRANG_THAI_BAN[t.trang_thai]}</p>
            </button>))}
        </div>
        <p className="mt-3 flex gap-3 text-xs text-muted-foreground"><span>🟢 Trống</span><span>🟠 Đã đặt</span><span>🔴 Có khách</span></p>
      </div>

      <Card className="p-5">
        {!cur && <p className="py-16 text-center text-sm text-muted-foreground">Chọn một bàn ở bên trái.</p>}
        {cur && <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div><h2 className="text-lg font-semibold">{cur.ten_ban}</h2><p className="text-xs text-muted-foreground">{TRANG_THAI_BAN[cur.trang_thai]} · {cur.so_cho} chỗ{order ? ` · Đơn #${order.ma_dh}` : ''}</p></div>
          {cur.trang_thai === 'co_khach' && !ro && <div className="flex gap-2">
            <Button size="sm" variant="outline" onClick={() => setDlg('move')}><ArrowRightLeft className="h-4 w-4" /> Chuyển bàn</Button>
            <Button size="sm" variant="outline" onClick={() => setDlg('merge')}><Layers className="h-4 w-4" /> Gộp bàn</Button></div>}
        </div>}

        {!ro && cur?.trang_thai === 'trong' && <Button onClick={() => act(() => api('/orders', { method: 'POST', body: { ma_ban: sel } }), 'Đã mở bàn')}>Mở bàn / Gọi món</Button>}
        {cur?.trang_thai === 'da_dat' && <div className="space-y-3"><p className="rounded-md bg-amber-50 px-3 py-2 text-sm text-amber-800">Đặt trước: {cur.thong_tin_dat}</p>
          {!ro && <div className="flex gap-2"><Button onClick={() => act(() => api(`/reservations/${cur.ma_dat_ban}/seat`, { method: 'POST' }), 'Đã nhận bàn')}>Nhận bàn</Button>
            <Button variant="outline" onClick={() => act(() => api(`/reservations/${cur.ma_dat_ban}/cancel`, { method: 'POST' }), 'Đã hủy đặt bàn')}>Hủy đặt</Button></div>}</div>}

        {ro && cur?.trang_thai === 'co_khach' && order && <div className="space-y-3">
          <div className="divide-y rounded-lg border">
            {order.items.filter((i) => i.trang_thai_mon !== 'huy').map((i) => { const [label, v] = TRANG_THAI_MON[i.trang_thai_mon]; return (
              <div key={i.ma_ctdh} className="flex items-center gap-3 px-3 py-2 text-sm"><span className="flex-1">{i.ten_mon} × {i.so_luong}</span><Badge variant={v}>{label}</Badge><span className="w-24 text-right">{money(i.so_luong * i.don_gia)}</span></div>); })}
            {!order.items.length && <p className="px-3 py-6 text-center text-sm text-muted-foreground">Chưa có món nào</p>}
          </div>
          <p className="text-lg font-semibold">Tạm tính: {money(order.tam_tinh)}</p>
          <p className="text-xs text-muted-foreground">Thu ngân chỉ xem sơ đồ bàn. Thanh toán thực hiện ở mục "Thanh toán".</p>
        </div>}
        {!ro && cur?.trang_thai === 'co_khach' && order && <div className="space-y-5">
          <div className="divide-y rounded-lg border">
            {order.items.map((i) => { const [label, v] = TRANG_THAI_MON[i.trang_thai_mon]; const huy = i.trang_thai_mon === 'huy'; return (
              <div key={i.ma_ctdh} className={cn('flex flex-wrap items-center gap-3 px-3 py-2.5', huy && 'opacity-50')}>
                <div className="min-w-0 flex-1"><p className={cn('text-sm font-medium', huy && 'line-through')}>{i.ten_mon}</p>{i.ghi_chu && <p className="text-xs text-muted-foreground">{i.ghi_chu}</p>}</div>
                {i.trang_thai_mon === 'cho_gui'
                  ? <div className="flex items-center gap-1"><Button size="sm" variant="outline" className="h-7 w-7 p-0" disabled={i.so_luong <= 1} onClick={() => setQty(i.ma_ctdh, i.so_luong - 1)}><Minus className="h-3 w-3" /></Button>
                      <span className="w-6 text-center text-sm">{i.so_luong}</span>
                      <Button size="sm" variant="outline" className="h-7 w-7 p-0" onClick={() => setQty(i.ma_ctdh, i.so_luong + 1)}><Plus className="h-3 w-3" /></Button></div>
                  : <span className="text-sm">× {i.so_luong}</span>}
                <span className="w-24 text-right text-sm">{money(i.so_luong * i.don_gia)}</span>
                <Badge variant={v}>{label}</Badge>
                <div className="flex gap-1">
                  {i.trang_thai_mon === 'san_sang' && <Button size="sm" onClick={() => patchItem(i.ma_ctdh, 'da_phuc_vu')}>Đã phục vụ</Button>}
                  {['cho_gui', 'da_gui'].includes(i.trang_thai_mon) && <Button size="sm" variant="outline" onClick={() => huyMon(i)}>Hủy</Button>}
                </div>
              </div>); })}
            {!order.items.length && <p className="px-3 py-6 text-center text-sm text-muted-foreground">Chưa có món nào</p>}
          </div>
          <div className="flex items-center justify-between"><p className="text-lg font-semibold">Tạm tính: {money(order.tam_tinh)}</p>
            <Button disabled={!chuaGui} onClick={() => act(() => api(`/orders/${order.ma_dh}/send`, { method: 'POST' }), 'Đã gửi bếp')}>Gửi bếp</Button></div>

          <div className="border-t pt-4"><p className="mb-2 text-sm font-semibold">Thêm món</p>
            <div className="mb-3 flex flex-wrap gap-2">
              <div className="relative min-w-[180px] flex-1"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="pl-8" placeholder="Tìm món..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
              <Input className="min-w-[180px] flex-1" placeholder="Ghi chú (ít cay, không hành...)" value={note} onChange={(e) => setNote(e.target.value)} />
            </div>
            <div className="mb-3 flex flex-wrap gap-1">{['all', ...cats].map((c) => <button key={c} onClick={() => setCat(c)} className={cn('rounded-full border px-3 py-1 text-xs font-medium', cat === c ? 'border-primary bg-primary text-primary-foreground' : 'text-muted-foreground')}>{c === 'all' ? 'Tất cả' : c}</button>)}</div>
            <div className="grid gap-2 sm:grid-cols-2">{shown.map((m) => { const Icon = ICON[m.ten_dm] || Utensils; const ok = m.trang_thai === 'dang_ban'; return (
              <button key={m.ma_mon} disabled={!ok} onClick={() => addItem(m)} className="flex items-center gap-3 rounded-lg border bg-card p-2.5 text-left transition hover:border-primary disabled:cursor-not-allowed disabled:opacity-50">
                <MenuItemImage item={m} Icon={Icon} />
                <span className="min-w-0 flex-1"><span className="block truncate text-sm font-medium">{m.ten_mon}</span><span className="text-xs text-muted-foreground">{ok ? money(m.don_gia) : 'Hết món'}</span></span>
              </button>); })}
              {!shown.length && <p className="col-span-2 py-4 text-center text-sm text-muted-foreground">Không tìm thấy món</p>}</div>
          </div>
        </div>}
      </Card>
    </div>

    <Dialog open={!!dlg} title={dlg === 'move' ? 'Chuyển sang bàn trống' : 'Gộp vào bàn đang có khách'} onClose={() => { setDlg(null); setTarget(''); }}
      footer={<><Button variant="outline" onClick={() => { setDlg(null); setTarget(''); }}>Hủy</Button><Button onClick={submitDlg} disabled={!target}>Xác nhận</Button></>}>
      <Field label="Bàn đích"><Select className="w-full" value={target} onChange={(e) => setTarget(e.target.value)}>
        <option value="">-- Chọn bàn --</option>{opts.map((t) => <option key={t.ma_ban} value={t.ma_ban}>{t.ten_ban} ({t.ten_khu_vuc})</option>)}</Select></Field>
      {!opts.length && <p className="text-sm text-muted-foreground">Không có bàn phù hợp.</p>}
    </Dialog>
  </>);
}
