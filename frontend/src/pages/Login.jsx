import { useState } from 'react';
import { Navigate } from 'react-router-dom';
import { useAuth } from '@/lib/auth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Field } from '@/components/ui/field';
import Brand, { BrandMark } from '@/components/Brand';
export default function Login({ home }) {
  const { user, login } = useAuth();
  const [u, setU] = useState(''); const [p, setP] = useState(''); const [err, setErr] = useState('');
  if (user) return <Navigate to={home[user.role]} replace />;
  const submit = async (e) => { e.preventDefault(); setErr(''); try { await login(u.trim(), p); } catch (x) { setErr(x.message); } };
  return (
    <div className="grid min-h-screen md:grid-cols-[1fr_440px]">
      <div className="relative hidden overflow-hidden bg-sidebar p-10 text-sidebar-foreground md:flex md:flex-col md:justify-between">
        <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full border border-white/10" />
        <div className="absolute -bottom-36 -left-24 h-96 w-96 rounded-full border border-white/[0.07]" />
        <div className="relative z-10 text-white"><Brand /></div>
        <div className="relative z-10 mb-10 ml-[4%]">
          <BrandMark className="mb-7 h-16 w-16 text-primary" />
          <h2 className="max-w-xl text-4xl font-semibold leading-[1.18] text-white">Từ gọi món đến thanh toán,<br /><span className="text-[#e8b77d]">mọi thứ trong một hệ thống.</span></h2>
          <p className="mt-5 max-w-md text-sm leading-6 text-white/65">Điều phối bàn, thực đơn, đơn hàng, bếp và thu ngân trong một không gian làm việc liền mạch.</p>
        </div>
        <p className="relative z-10 text-xs tracking-wide text-white/40">ĐỒ ÁN CT285 · NHÓM 6</p>
      </div>
      <div className="flex items-center justify-center bg-card p-6">
        <form onSubmit={submit} className="w-full max-w-sm space-y-5">
          <div className="mb-8 md:hidden"><Brand /></div>
          <div><p className="mb-2 text-xs font-bold uppercase tracking-[0.16em] text-primary">Hệ thống quản lý</p><h1 className="text-3xl font-bold tracking-tight">Chào mừng trở lại</h1><p className="mt-2 text-sm text-muted-foreground">Đăng nhập bằng tài khoản do quản lý cấp</p></div>
          {err && <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">{err}</p>}
          <Field label="Tên đăng nhập"><Input className="h-11" autoFocus value={u} onChange={(e) => setU(e.target.value)} /></Field>
          <Field label="Mật khẩu"><Input className="h-11" type="password" value={p} onChange={(e) => setP(e.target.value)} /></Field>
          <Button className="h-11 w-full rounded-lg text-base" type="submit">Đăng nhập</Button>
        </form>
      </div>
    </div>
  );
}
