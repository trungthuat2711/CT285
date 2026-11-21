import { useEffect, useState } from 'react';
import { Utensils } from 'lucide-react';
import { api } from '@/lib/api';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { PageHeader } from '@/components/ui/field';
import { useRun } from '@/components/ui/feedback';
import MenuItemImage from '@/components/MenuItemImage';

const COLS = [['da_gui', 'Mới gửi', 'border-t-blue-500', ['dang_che_bien', 'Bắt đầu làm']], ['dang_che_bien', 'Đang chế biến', 'border-t-amber-500', ['san_sang', 'Xong món']], ['san_sang', 'Sẵn sàng phục vụ', 'border-t-emerald-500', null]];
const phut = (s) => (s ? Math.max(0, Math.round((Date.now() - new Date(s.replace(' ', 'T')).getTime()) / 60000)) : 0);

export default function Kitchen() {
  const run = useRun(); const [items, setItems] = useState([]); const [menu, setMenu] = useState([]);
  const load = async () => { try { setItems(await api('/orders/kitchen')); setMenu(await api('/menu')); } catch { /* bỏ qua lỗi tạm thời khi tự làm mới */ } };
  useEffect(() => { load(); const t = setInterval(load, 5000); return () => clearInterval(t); }, []);
  const go = async (fn) => { await run(fn); load(); };
  return (<>
    <PageHeader title="Màn hình bếp" desc="Tự làm mới mỗi 5 giây" />
    <div className="mb-6 grid gap-4 md:grid-cols-3">
      {COLS.map(([st, title, bd, next]) => { const list = items.filter((i) => i.trang_thai_mon === st); return (
        <div key={st} className={cn('rounded-xl border border-t-4 bg-card p-3 shadow-sm', bd)}>
          <p className="mb-3 flex justify-between text-sm font-semibold">{title}<span className="text-muted-foreground">{list.length}</span></p>
          <div className="space-y-2">
            {list.map((i) => (
              <div key={i.ma_ctdh} className="rounded-lg border bg-background p-3">
                <div className="flex justify-between text-xs text-muted-foreground"><b className="text-foreground">{i.ten_ban}</b><span>{phut(i.thoi_gian_gui_bep)} phút</span></div>
                <p className="mt-1 font-medium">{i.ten_mon} <span className="text-primary">× {i.so_luong}</span></p>
                {i.ghi_chu && <p className="text-xs text-amber-700">Ghi chú: {i.ghi_chu}</p>}
                {next && <Button size="sm" className="mt-2 w-full" onClick={() => go(() => api('/orders/items/' + i.ma_ctdh, { method: 'PATCH', body: { trang_thai: next[0] } }))}>{next[1]}</Button>}
              </div>))}
            {!list.length && <p className="py-6 text-center text-xs text-muted-foreground">Trống</p>}
          </div>
        </div>); })}
    </div>
    <Card><CardHeader><CardTitle>Đánh dấu hết món</CardTitle></CardHeader><CardContent className="flex flex-wrap gap-2">
      {menu.filter((m) => m.trang_thai !== 'ngung').map((m) => (
        <Button key={m.ma_mon} size="sm" variant={m.trang_thai === 'het' ? 'destructive' : 'outline'}
          onClick={() => go(() => api('/menu/' + m.ma_mon, { method: 'PATCH', body: { trang_thai: m.trang_thai === 'het' ? 'dang_ban' : 'het' } }))}>
          <MenuItemImage item={m} Icon={Utensils} className="h-7 w-7 rounded" />
          <span>{m.ten_mon}: {m.trang_thai === 'het' ? 'Hết' : 'Đang bán'}</span>
        </Button>))}
    </CardContent></Card>
  </>);
}
