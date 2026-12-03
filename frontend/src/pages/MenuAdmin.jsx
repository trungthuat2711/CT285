import { useEffect, useState } from 'react';
import { Search, Plus, ImagePlus, X } from 'lucide-react';
import { api } from '@/lib/api';
import { money, norm, cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input, Select } from '@/components/ui/input';
import { Card, CardContent } from '@/components/ui/card';
import { Dialog } from '@/components/ui/dialog';
import { Table, THead, TBody, TR, TH, TD } from '@/components/ui/table';
import { Field, PageHeader, Empty } from '@/components/ui/field';
import { useFeedback, useRun } from '@/components/ui/feedback';
import { Pagination } from '@/components/ui/pagination';
import { usePagination } from '@/components/ui/usePagination';

const MAX_IMAGE_SIZE = 2 * 1024 * 1024;
const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

function readImage(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => typeof reader.result === 'string' ? resolve(reader.result) : reject(new Error('Không thể đọc ảnh'));
    reader.onerror = () => reject(new Error('Không thể đọc file ảnh'));
    reader.readAsDataURL(file);
  });
}

export default function MenuAdmin() {
  const run = useRun(); const { confirm, toast } = useFeedback();
  const [tab, setTab] = useState('mon'); const [menu, setMenu] = useState([]); const [cats, setCats] = useState([]);
  const [q, setQ] = useState(''); const [fc, setFc] = useState(''); const [mon, setMon] = useState(null); const [dm, setDm] = useState(null);
  const load = async () => {
    const [menuRows, categoryRows] = await Promise.all([api('/menu'), api('/menu/categories')]);
    setMenu(menuRows); setCats(categoryRows);
  };
  useEffect(() => { run(load); }, []);
  const rows = menu.filter((m) => norm(m.ten_mon).includes(norm(q)) && (!fc || String(m.ma_dm) === fc));
  const menuPg = usePagination(rows, `${q}|${fc}`);
  const catsPg = usePagination(cats);

  const setMonImage = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) return toast.error('Chỉ nhận ảnh JPG, PNG hoặc WEBP');
    if (file.size > MAX_IMAGE_SIZE) return toast.error('Ảnh không được vượt quá 2MB');
    try {
      const hinh_anh_data = await readImage(file);
      setMon((current) => current && { ...current, hinh_anh_data, xoa_anh: false });
    } catch (error) {
      toast.error(error.message);
    }
  };
  const removeMonImage = () => setMon((current) => current && ({
    ...current,
    hinh_anh_data: '',
    xoa_anh: Boolean(current.hinh_anh)
  }));
  const monImagePreview = mon?.hinh_anh_data || (!mon?.xoa_anh ? mon?.hinh_anh : null);

  const saveMon = async () => {
    const gia = Number(mon.don_gia);
    if (!mon.ten_mon.trim() || !mon.ma_dm || !(gia > 0)) return toast.error('Tên món, danh mục và đơn giá (lớn hơn 0) là bắt buộc');
    const body = {
      ten_mon: mon.ten_mon.trim(), ma_dm: mon.ma_dm, don_gia: gia, mo_ta: mon.mo_ta || null,
      ...(mon.hinh_anh_data ? { hinh_anh_data: mon.hinh_anh_data } : {}),
      ...(mon.xoa_anh ? { xoa_anh: true } : {})
    };
    const ok = await run(() => (mon.ma_mon ? api('/menu/' + mon.ma_mon, { method: 'PATCH', body }) : api('/menu', { method: 'POST', body })), 'Đã lưu món ăn');
    if (ok) { setMon(null); await run(load); }
  };
  const setSt = async (m, trang_thai) => {
    if (await run(() => api('/menu/' + m.ma_mon, { method: 'PATCH', body: { trang_thai } }))) await run(load);
  };
  const saveDm = async () => {
    if (!dm.ten_dm.trim()) return toast.error('Tên danh mục là bắt buộc');
    const ok = await run(() => (dm.ma_dm ? api('/menu/categories/' + dm.ma_dm, { method: 'PATCH', body: dm }) : api('/menu/categories', { method: 'POST', body: dm })), 'Đã lưu danh mục');
    if (ok) { setDm(null); await run(load); }
  };
  const delDm = async (c) => {
    if (await confirm(`Xóa danh mục "${c.ten_dm}"?`, { danger: true, confirmText: 'Xóa' })) {
      if (await run(() => api('/menu/categories/' + c.ma_dm, { method: 'DELETE' }), 'Đã xóa danh mục')) await run(load);
    }
  };

  return (<>
    <PageHeader title="Thực đơn" desc="Quản lý món ăn và danh mục">
      {tab === 'mon' ? <Button onClick={() => setMon({ ten_mon: '', ma_dm: cats[0]?.ma_dm || '', don_gia: '', mo_ta: '' })}><Plus className="h-4 w-4" /> Thêm món</Button>
        : <Button onClick={() => setDm({ ten_dm: '', mo_ta: '' })}><Plus className="h-4 w-4" /> Thêm danh mục</Button>}
    </PageHeader>
    <div className="mb-4 inline-flex rounded-lg bg-muted p-1">{[['mon', 'Món ăn'], ['dm', 'Danh mục']].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={cn('rounded-md px-4 py-1.5 text-sm font-medium text-muted-foreground', tab === k && 'bg-card text-foreground shadow-sm')}>{l}</button>)}</div>
    <Card><CardContent className="space-y-4 pt-5">
      {tab === 'mon' && <>
        <div className="flex flex-wrap gap-2"><div className="relative"><Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" /><Input className="w-64 pl-8" placeholder="Tìm món..." value={q} onChange={(e) => setQ(e.target.value)} /></div>
          <Select value={fc} onChange={(e) => setFc(e.target.value)}><option value="">Tất cả danh mục</option>{cats.map((c) => <option key={c.ma_dm} value={c.ma_dm}>{c.ten_dm}</option>)}</Select></div>
        <Table><THead><TR><TH>Ảnh</TH><TH>Món</TH><TH>Danh mục</TH><TH className="text-right">Đơn giá</TH><TH>Trạng thái</TH><TH /></TR></THead><TBody>
          {menuPg.items.map((m) => <TR key={m.ma_mon}><TD>{m.hinh_anh
            ? <img src={m.hinh_anh} alt={m.ten_mon} className="h-10 w-10 rounded-md object-cover" />
            : <span className="flex h-10 w-10 items-center justify-center rounded-md bg-muted text-muted-foreground"><ImagePlus className="h-4 w-4" /></span>}</TD>
            <TD className="font-medium">{m.ten_mon}</TD><TD>{m.ten_dm}</TD><TD className="text-right">{money(m.don_gia)}</TD>
            <TD><Select className="h-8 text-xs" value={m.trang_thai} onChange={(e) => setSt(m, e.target.value)}><option value="dang_ban">Đang bán</option><option value="het">Hết món</option><option value="ngung">Ngừng bán</option></Select></TD>
            <TD className="text-right"><Button size="sm" variant="outline" onClick={() => setMon({ ...m, mo_ta: m.mo_ta || '', hinh_anh_data: '', xoa_anh: false })}>Sửa</Button></TD></TR>)}</TBody></Table>
        {!rows.length && <Empty>Không có món nào</Empty>}</>}
        {tab === 'mon' && <Pagination {...menuPg} onPageChange={menuPg.setPage} onPageSizeChange={menuPg.setPageSize} />}
      {tab === 'dm' && <><Table><THead><TR><TH>Danh mục</TH><TH>Mô tả</TH><TH>Số món</TH><TH /></TR></THead><TBody>
        {catsPg.items.map((c) => <TR key={c.ma_dm}><TD className="font-medium">{c.ten_dm}</TD><TD>{c.mo_ta}</TD><TD>{menu.filter((m) => m.ma_dm === c.ma_dm).length}</TD>
          <TD className="space-x-1 text-right"><Button size="sm" variant="outline" onClick={() => setDm({ ...c, mo_ta: c.mo_ta || '' })}>Sửa</Button><Button size="sm" variant="outline" onClick={() => delDm(c)}>Xóa</Button></TD></TR>)}</TBody></Table>
        {!cats.length && <Empty>Chưa có danh mục</Empty>}<Pagination {...catsPg} onPageChange={catsPg.setPage} onPageSizeChange={catsPg.setPageSize} /></>}
    </CardContent></Card>

    <Dialog open={!!mon} title={mon?.ma_mon ? 'Sửa món ăn' : 'Thêm món ăn'} onClose={() => setMon(null)} footer={<><Button variant="outline" onClick={() => setMon(null)}>Hủy</Button><Button onClick={saveMon}>Lưu</Button></>}>
      {mon && <><Field label="Tên món"><Input value={mon.ten_mon} onChange={(e) => setMon({ ...mon, ten_mon: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-2"><Field label="Danh mục"><Select className="w-full" value={mon.ma_dm} onChange={(e) => setMon({ ...mon, ma_dm: e.target.value })}>{cats.map((c) => <option key={c.ma_dm} value={c.ma_dm}>{c.ten_dm}</option>)}</Select></Field>
          <Field label="Đơn giá (đ)"><Input type="number" min="0" value={mon.don_gia} onChange={(e) => setMon({ ...mon, don_gia: e.target.value })} /></Field></div>
        <Field label="Mô tả"><Input value={mon.mo_ta} onChange={(e) => setMon({ ...mon, mo_ta: e.target.value })} /></Field>
        <Field label="Ảnh món ăn (JPG, PNG, WEBP; tối đa 2MB)">
          <Input type="file" accept="image/jpeg,image/png,image/webp" onChange={setMonImage} className="h-auto cursor-pointer py-2 file:mr-3 file:rounded file:border-0 file:bg-muted file:px-2 file:py-1" />
        </Field>
        {monImagePreview && <div className="flex items-start gap-3">
          <img src={monImagePreview} alt={`Ảnh ${mon.ten_mon || 'món ăn'}`} className="h-24 w-24 rounded-md border object-cover" />
          <button type="button" onClick={removeMonImage} className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-sm text-destructive hover:bg-muted" aria-label="Xóa ảnh món ăn">
            <X className="h-4 w-4" /> Xóa ảnh
          </button>
        </div>}</>}
    </Dialog>
    <Dialog open={!!dm} title={dm?.ma_dm ? 'Sửa danh mục' : 'Thêm danh mục'} onClose={() => setDm(null)} footer={<><Button variant="outline" onClick={() => setDm(null)}>Hủy</Button><Button onClick={saveDm}>Lưu</Button></>}>
      {dm && <><Field label="Tên danh mục"><Input value={dm.ten_dm} onChange={(e) => setDm({ ...dm, ten_dm: e.target.value })} /></Field>
        <Field label="Mô tả"><Input value={dm.mo_ta} onChange={(e) => setDm({ ...dm, mo_ta: e.target.value })} /></Field></>}
    </Dialog>
  </>);
}
