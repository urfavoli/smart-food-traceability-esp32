import { NavLink, Outlet } from 'react-router-dom';
import { Activity, AlertTriangle, Boxes, ShieldCheck } from 'lucide-react';
import TopStatusBar from './TopStatusBar';
import { useAuth } from '../contexts/AuthContext';

export default function Layout() {
  const { user } = useAuth();

  const navClass = ({ isActive }) =>
    `flex items-center gap-2.5 px-3 py-2 text-sm rounded border ${
      isActive
        ? 'bg-slate-900 text-white border-slate-900 font-medium'
        : 'text-slate-700 border-transparent hover:bg-slate-100'
    }`;

  return (
    <div className="min-h-screen flex bg-slate-50">
      <aside className="no-print w-60 bg-white border-r border-slate-200 flex flex-col">
        <div className="h-14 px-4 flex items-center border-b border-slate-200">
          <span className="font-mono text-sm font-bold tracking-tight text-slate-900">
            SUJET 08 // TRAÇABILITÉ
          </span>
        </div>
        <nav className="p-3 space-y-1 flex-1">
          <NavLink to="/" end className={navClass}>
            <Activity className="w-4 h-4" />
            <span>Tableau de bord</span>
          </NavLink>
          <NavLink to="/batches" className={navClass}>
            <Boxes className="w-4 h-4" />
            <span>Gestion des lots</span>
          </NavLink>
          <NavLink to="/alerts" className={navClass}>
            <AlertTriangle className="w-4 h-4" />
            <span>Alertes</span>
          </NavLink>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navClass}>
              <ShieldCheck className="w-4 h-4" />
              <span>Administration</span>
            </NavLink>
          )}
        </nav>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <TopStatusBar />
        <main className="p-6 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
