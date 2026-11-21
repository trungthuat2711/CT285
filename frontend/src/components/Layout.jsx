import { useState } from 'react';
import { NavLink, Outlet } from 'react-router-dom';
import { BarChart3, LayoutGrid, CalendarClock, ChefHat, Receipt, FileText, BookOpen, Armchair, Ticket, Users, ShieldCheck, KeyRound, LogOut } from 'lucide-react';
import { useAuth } from '@/lib/auth';
import ChangePassword from '@/components/ChangePassword';
import Brand from '@/components/Brand';
import { cn } from '@/lib/utils';

export const NAV = [
  { to: '/reports', label: 'Báo cáo', icon: BarChart3, roles: ['ql'] },
  { to: '/tables', label: 'Sơ đồ bàn', icon: LayoutGrid, roles: ['ql', 'pv', 'tn'] },
  { to: '/reservations', label: 'Đặt bàn', icon: CalendarClock, roles: ['ql', 'pv', 'tn'] },
  { to: '/kitchen', label: 'Màn hình bếp', icon: ChefHat, roles: ['bep'] },
  { to: '/cashier', label: 'Thanh toán', icon: Receipt, roles: ['tn'] },
  { to: '/invoices', label: 'Hóa đơn', icon: FileText, roles: ['ql', 'tn'] },
  { to: '/menu', label: 'Thực đơn', icon: BookOpen, roles: ['ql'] },
  { to: '/areas', label: 'Bàn & khu vực', icon: Armchair, roles: ['ql'] },
  { to: '/promotions', label: 'Khuyến mãi', icon: Ticket, roles: ['ql'] },
  { to: '/staff', label: 'Nhân viên', icon: Users, roles: ['ql'] },
  { to: '/accounts', label: 'Tài khoản', icon: ShieldCheck, roles: ['ql'] }
];
const ROLE = { ql: 'Quản lý', pv: 'Nhân viên phục vụ', bep: 'Đầu bếp', tn: 'Thu ngân' };

export default function Layout() {
  const { user, logout } = useAuth();
  const [pw, setPw] = useState(false);
  const items = NAV.filter((n) => n.roles.includes(user.role));
  return (
    <div className="min-h-screen md:flex">
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-white/5 bg-sidebar p-4 text-sidebar-foreground md:flex">
        <div className="mb-7 px-2 pt-1 text-white"><Brand /></div>
        <nav className="flex-1 space-y-1 overflow-y-auto">
          {items.map((n) => (
            <NavLink key={n.to} to={n.to} className={({ isActive }) => cn('group flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-white/65 transition-all hover:bg-white/[0.08] hover:text-white', isActive && 'bg-white/[0.12] text-white shadow-sm')}>
              <span className="grid h-8 w-8 place-items-center rounded-lg bg-white/5 transition"><n.icon className="h-4 w-4" /></span>
              {n.label}
            </NavLink>
          ))}
        </nav>
        <div className="mt-4 rounded-xl border border-white/8 bg-white/5 p-3 text-sm">
          <div className="flex items-center gap-2.5">
            <span className="grid h-9 w-9 place-items-center rounded-full bg-primary text-sm font-bold text-primary-foreground">{user.name?.[0]?.toUpperCase()}</span>
            <div className="min-w-0"><p className="truncate font-semibold text-white">{user.name}</p><p className="text-xs text-white/55">{ROLE[user.role]}</p></div>
          </div>
          <div className="mt-3 flex gap-1.5">
            <button onClick={() => setPw(true)} className="flex flex-1 items-center justify-center gap-1 rounded-md bg-sidebar/60 px-2 py-1.5 text-xs hover:bg-sidebar"><KeyRound className="h-3 w-3" /> Mật khẩu</button>
            <button onClick={logout} className="flex flex-1 items-center justify-center gap-1 rounded-md bg-sidebar/60 px-2 py-1.5 text-xs hover:bg-sidebar"><LogOut className="h-3 w-3" /> Thoát</button>
          </div>
        </div>
      </aside>
      <div className="min-w-0 flex-1">
        <header className="sticky top-0 z-20 border-b bg-card px-4 py-3 md:hidden">
          <div className="flex items-center justify-between"><Brand />
            <div className="flex gap-1"><button onClick={() => setPw(true)} className="rounded-md p-2 hover:bg-muted" aria-label="Đổi mật khẩu"><KeyRound className="h-4 w-4" /></button>
              <button onClick={logout} className="rounded-md p-2 hover:bg-muted" aria-label="Đăng xuất"><LogOut className="h-4 w-4" /></button></div></div>
          <nav className="mt-3 flex gap-1 overflow-x-auto">
            {items.map((n) => <NavLink key={n.to} to={n.to} className={({ isActive }) => cn('shrink-0 rounded-full border px-3 py-1 text-xs font-medium', isActive ? 'border-primary bg-primary text-primary-foreground' : 'text-muted-foreground')}>{n.label}</NavLink>)}
          </nav>
        </header>
        <main className="app-page-enter mx-auto max-w-6xl p-4 md:p-8"><Outlet /></main>
      </div>
      <ChangePassword open={pw} onClose={() => setPw(false)} />
    </div>
  );
}
