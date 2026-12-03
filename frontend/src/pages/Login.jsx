import { useState } from 'react';
import { Navigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { api } from '@/lib/api';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import Brand, { BrandMark } from '@/components/Brand';
export default function Login({ home }) {
  const { user, login, logout } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const [mode, setMode] = useState('login');
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState('');
  const [identifier, setIdentifier] = useState(''); const [newPassword, setNewPassword] = useState(''); const [confirmPassword, setConfirmPassword] = useState('');
  const [message, setMessage] = useState(''); const [busy, setBusy] = useState(false);
  const activeMode = token ? 'reset' : mode;
  if (user && !token) return <Navigate to={home[user.role]} replace />;
  const submit = async (e) => {
    e.preventDefault(); setErr(''); setMessage(''); setBusy(true);
    try { await login(u.trim(), p); } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const requestReset = async (e) => {
    e.preventDefault(); setErr(''); setMessage(''); setBusy(true);
    try {
      const result = await api('/auth/forgot-password', { method: 'POST', body: { identifier } });
      setMessage(result.message);
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const resetPassword = async (e) => {
    e.preventDefault(); setErr(''); setMessage('');
    if (newPassword.length < 6) return setErr('Mật khẩu mới tối thiểu 6 ký tự');
    if (newPassword !== confirmPassword) return setErr('Mật khẩu xác nhận không khớp');
    setBusy(true);
    try {
      await api('/auth/reset-password', { method: 'POST', body: { token, newPassword } });
      if (user) logout();
      setSearchParams({});
      setMode('login');
      setNewPassword(''); setConfirmPassword('');
      setMessage('Đặt lại mật khẩu thành công. Hãy đăng nhập bằng mật khẩu mới.');
    } catch (x) { setErr(x.message); } finally { setBusy(false); }
  };
  const changeMode = (next) => { setErr(''); setMessage(''); setMode(next); };
  const heading = activeMode === 'reset' ? 'Đặt mật khẩu mới' : activeMode === 'forgot' ? 'Khôi phục mật khẩu' : 'Chào mừng trở lại';
  return (
    <div className="grid min-h-screen md:grid-cols-[1fr_440px]">
      <div className="relative hidden overflow-hidden bg-sidebar p-10 text-sidebar-foreground md:flex md:flex-col md:justify-between">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="absolute -bottom-36 -left-24 h-96 w-96 rounded-full border border-white/[0.07]" />
        <div className="relative z-10 text-white"><Brand /></div>
        <div className="relative z-10 mb-10 ml-[4%]">
          <BrandMark className="mb-7 h-16 w-16 text-primary" />
          <h2 className="max-w-xl text-4xl font-semibold leading-[1.18] text-white">Từ gọi món đến thanh toán,<br /><span className="text-[#d5c29e]">mọi thứ trong một hệ thống.</span></h2>
          <p className="mt-5 max-w-md text-sm leading-6 text-white/65">Điều phối bàn, thực đơn, đơn hàng, bếp và thu ngân trong một không gian làm việc liền mạch.</p>
        </div>
        <p className="relative z-10 text-xs tracking-wide text-white/40">ĐỒ ÁN CT285 · NHÓM 6</p>
      </div>
      <div className="flex items-center justify-center bg-card p-6">
        <form onSubmit={activeMode === 'login' ? submit : activeMode === 'forgot' ? requestReset : resetPassword} className="w-full max-w-sm space-y-5">
          <div className="mb-8 md:hidden"><Brand /></div>
          <div><p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-primary">Hệ thống quản lý</p><h1 className="text-3xl font-bold tracking-tight">{heading}</h1>
            <p className="mt-2 text-sm text-muted-foreground">{activeMode === 'login' ? 'Đăng nhập bằng tài khoản do quản lý cấp' : activeMode === 'forgot' ? 'Nhập tên đăng nhập hoặc email đã đăng ký.' : 'Mật khẩu mới cần có ít nhất 6 ký tự.'}</p></div>
          {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{err}</p>}
          {message && <p className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2.5 text-sm text-emerald-800">{message}</p>}
          {activeMode === 'login' && <>
            <Field label="Tên đăng nhập"><Input className="h-11" autoFocus value={u} onChange={(e) => setU(e.target.value)} /></Field>
            <Field label="Mật khẩu"><Input className="h-11" type="password" autoComplete="current-password" value={p} onChange={(e) => setP(e.target.value)} /></Field>
            <Button className="h-11 w-full rounded-lg text-base" type="submit" disabled={busy}>{busy ? 'Đang đăng nhập...' : 'Đăng nhập'}</Button>
            <button type="button" onClick={() => changeMode('forgot')} className="w-full text-center text-sm font-medium text-primary hover:underline">Quên mật khẩu?</button>
          </>}
          {activeMode === 'forgot' && <>
            <Field label="Tên đăng nhập hoặc email"><Input className="h-11" autoComplete="username" autoFocus value={identifier} onChange={(e) => setIdentifier(e.target.value)} /></Field>
            <Button className="h-11 w-full rounded-lg text-base" type="submit" disabled={busy}>{busy ? 'Đang gửi...' : 'Gửi liên kết khôi phục'}</Button>
            <button type="button" onClick={() => changeMode('login')} className="w-full text-center text-sm font-medium text-muted-foreground hover:text-foreground">Quay lại đăng nhập</button>
          </>}
          {activeMode === 'reset' && <>
            <Field label="Mật khẩu mới"><Input className="h-11" type="password" autoComplete="new-password" autoFocus value={newPassword} onChange={(e) => setNewPassword(e.target.value)} /></Field>
            <Field label="Xác nhận mật khẩu mới"><Input className="h-11" type="password" autoComplete="new-password" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} /></Field>
            <Button className="h-11 w-full rounded-lg text-base" type="submit" disabled={busy}>{busy ? 'Đang cập nhật...' : 'Đặt lại mật khẩu'}</Button>
          </>}
        </form>
      </div>
    </div>
  );
}
