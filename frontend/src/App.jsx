import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from '@/lib/auth';
import Layout, { NAV } from '@/components/Layout';
import Login from '@/pages/Login';
import Tables from '@/pages/Tables';
import Reservations from '@/pages/Reservations';
import Kitchen from '@/pages/Kitchen';
import Cashier from '@/pages/Cashier';
import Reports from '@/pages/Reports';
import MenuAdmin from '@/pages/MenuAdmin';
import Invoices from '@/pages/Invoices';
import Areas from '@/pages/Areas';
import Promotions from '@/pages/Promotions';
import Staff from '@/pages/Staff';
import Accounts from '@/pages/Accounts';

const HOME = { ql: '/reports', pv: '/tables', bep: '/kitchen', tn: '/cashier' };
// Chặn truy cập trang không đúng vai trò (backend vẫn kiểm tra lại bằng JWT)
function Guard({ roles, children }) {
  const { user } = useAuth();
  if (!user) return <Navigate to="/login" replace />;
  return roles.includes(user.role) ? children : <Navigate to={HOME[user.role]} replace />;
}
const page = (path, El) => <Route key={path} path={path} element={<Guard roles={NAV.find((n) => n.to === '/' + path).roles}><El /></Guard>} />;

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login home={HOME} />} />
          <Route element={<Guard roles={['ql', 'pv', 'bep', 'tn']}><Layout /></Guard>}>
            {page('reports', Reports)}{page('tables', Tables)}{page('reservations', Reservations)}{page('kitchen', Kitchen)}
            {page('cashier', Cashier)}{page('invoices', Invoices)}{page('menu', MenuAdmin)}{page('areas', Areas)}
            {page('promotions', Promotions)}{page('staff', Staff)}{page('accounts', Accounts)}
          </Route>
          <Route path="*" element={<Navigate to="/login" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
