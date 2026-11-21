import { useEffect, useState } from 'react';
import { Printer } from 'lucide-react';
import { api } from '@/lib/api';
import { money, fmtDT } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Dialog } from '@/components/ui/dialog';
import PrintPortal from '@/components/PrintPortal';

function BillView({ h }) {
  const row = 'flex justify-between gap-2';
  return (
    <div className="mx-auto w-full max-w-[300px] font-mono text-xs text-black">
      <div className="text-center"><b className="text-sm">NHÀ HÀNG NHÓM 6</b><br />Địa chỉ: {'30/4 Ninh Kiều, Cần Thơ'}<br />Hotline: {'0912345678'}</div>
      <p className="my-2 border-y border-dashed py-1 text-center font-bold">HÓA ĐƠN THANH TOÁN</p>
      <p>Số: HD{h.ma_hd}<br />Bàn: {h.ten_ban}<br />Thời gian: {fmtDT(h.thoi_gian_tt)}<br />Thu ngân: {h.thu_ngan}</p>
      <div className="my-2 border-y border-dashed py-1">
        {h.items.map((i, k) => <div key={k} className={row}><span>{i.ten_mon} x{i.so_luong}</span><span>{money(i.so_luong * i.don_gia)}</span></div>)}
      </div>
      <div className={row}><span>Tạm tính</span><span>{money(h.tong_tien)}</span></div>
      {h.tien_giam > 0 && <div className={row}><span>Giảm ({h.km_code})</span><span>-{money(h.tien_giam)}</span></div>}
      <div className={row + ' text-sm font-bold'}><span>THÀNH TIỀN</span><span>{money(h.thanh_tien)}</span></div>
      <p className="mt-1">Thanh toán: {h.phuong_thuc === 'tien_mat' ? 'Tiền mặt' : 'Chuyển khoản'}</p>
      <p className="mt-3 text-center">Cảm ơn quý khách – Hẹn gặp lại!</p>
    </div>
  );
}
export default function BillDialog({ id, onClose }) {
  const [h, setH] = useState(null);
  useEffect(() => { setH(null); if (id) api('/invoices/' + id).then(setH).catch(() => onClose()); }, [id]);
  return (
    <Dialog open={!!id} title="Hóa đơn" onClose={onClose}
      footer={<><Button variant="outline" onClick={onClose}>Đóng</Button><Button onClick={() => window.print()} disabled={!h}><Printer className="h-4 w-4" /> In hóa đơn</Button></>}>
      {h ? <><BillView h={h} /><PrintPortal><BillView h={h} /></PrintPortal></> : <p className="text-sm text-muted-foreground">Đang tải...</p>}
    </Dialog>
  );
}
