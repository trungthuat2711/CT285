import { createContext, useContext, useState, useRef } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { Dialog } from './dialog';
import { Button } from './button';
const Ctx = createContext(null);
export const useFeedback = () => useContext(Ctx) || {
  toast: {
    success: () => {},
    error: () => {}
  },
  confirm: async () => false
};
// run(fn, thongBaoThanhCong): chạy thao tác, hiện toast lỗi/thành công; trả false nếu lỗi
export const useRun = () => {
  const { toast } = useFeedback();
  return async (fn, ok) => { try { const r = await fn(); if (ok) toast.success(ok); return r === undefined ? true : r; } catch (e) { toast.error(e.message); return false; } };
};
export function FeedbackProvider({ children }) {
  const [toasts, setToasts] = useState([]); const [cf, setCf] = useState(null); const id = useRef(0);
  const push = (type, text) => { const k = ++id.current; setToasts((t) => [...t, { k, type, text }]); setTimeout(() => setToasts((t) => t.filter((x) => x.k !== k)), 3500); };
  const toast = { success: (t) => push('ok', t), error: (t) => push('err', t) };
  const confirm = (text, { confirmText = 'Xác nhận', danger = false } = {}) => new Promise((res) => setCf({ text, confirmText, danger, res }));
  const close = (v) => { cf.res(v); setCf(null); };
  return (
    <Ctx.Provider value={{ toast, confirm }}>
      {children}
      <div className="fixed bottom-4 right-4 z-[60] flex flex-col gap-2">
        {toasts.map((t) => (
          <div key={t.k} className="flex max-w-sm items-start gap-2 rounded-lg border bg-card px-4 py-3 text-sm shadow-lg">
            {t.type === 'ok' ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <XCircle className="mt-0.5 h-4 w-4 shrink-0 text-destructive" />}
            <span>{t.text}</span>
          </div>
        ))}
      </div>
      <Dialog open={!!cf} title="Xác nhận" onClose={() => close(false)}
        footer={<><Button variant="outline" onClick={() => close(false)}>Hủy bỏ</Button><Button variant={cf?.danger ? 'destructive' : 'default'} onClick={() => close(true)}>{cf?.confirmText}</Button></>}>
        <p className="text-sm">{cf?.text}</p>
      </Dialog>
    </Ctx.Provider>
  );
}
