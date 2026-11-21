import { useState } from 'react';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Dialog } from '@/components/ui/dialog';
import { Field } from '@/components/ui/field';
import { useFeedback } from '@/components/ui/feedback';
export default function ChangePassword({ open, onClose }) {
  const { toast } = useFeedback();
  const [f, setF] = useState({ o: '', n: '', c: '' });
  const submit = async () => {
    if (f.n.length < 6) return toast.error('Mật khẩu mới tối thiểu 6 ký tự');
    if (f.n !== f.c) return toast.error('Mật khẩu xác nhận không khớp');
    try { await api('/auth/change-password', { method: 'POST', body: { oldPassword: f.o, newPassword: f.n } }); toast.success('Đã đổi mật khẩu'); setF({ o: '', n: '', c: '' }); onClose(); }
    catch (e) { toast.error(e.message); }
  };
  return (
    <Dialog open={open} title="Đổi mật khẩu" onClose={onClose} footer={<><Button variant="outline" onClick={onClose}>Hủy</Button><Button onClick={submit}>Lưu</Button></>}>
      <Field label="Mật khẩu hiện tại"><Input type="password" value={f.o} onChange={(e) => setF({ ...f, o: e.target.value })} /></Field>
      <Field label="Mật khẩu mới"><Input type="password" value={f.n} onChange={(e) => setF({ ...f, n: e.target.value })} /></Field>
      <Field label="Nhập lại mật khẩu mới"><Input type="password" value={f.c} onChange={(e) => setF({ ...f, c: e.target.value })} /></Field>
    </Dialog>
  );
}
