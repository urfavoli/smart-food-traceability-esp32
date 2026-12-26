import { NavLink, Outlet } from 'react-router-dom';
import TopStatusBar from './TopStatusBar';
import { useAuth } from '../contexts/AuthContext';

export default function Layout() {
  const { user } = useAuth();

  const navClass = ({ isActive }) =>
    `block px-3 py-2 text-xs tracking-wide border transition-none ${
      isActive
        ? 'bg-[var(--text-primary)] text-[var(--bg-surface)] border-[var(--text-primary)] font-bold'
        : 'text-[var(--text-primary)] border-transparent hover:border-[var(--border)] hover:bg-[var(--bg-subtle)]'
    }`;

  return (
    <div className="min-h-screen flex bg-[var(--bg-page)] text-[var(--text-primary)]">
      <aside className="no-print w-56 shrink-0 bg-[var(--bg-surface)] border-r border-[var(--border)] flex flex-col">
        <div className="h-12 px-4 flex items-center border-b border-[var(--border)]">
          <span className="text-xs font-bold tracking-wider">
            // SUJET 08 :: TRACE
          </span>
        </div>
        <nav className="p-2.5 space-y-1 flex-1">
          <NavLink to="/" end className={navClass}>
            &gt; TABLEAU DE BORD
          </NavLink>
          <NavLink to="/batches" className={navClass}>
            &gt; LOTS
          </NavLink>
          <NavLink to="/alerts" className={navClass}>
            &gt; ALERTES
          </NavLink>
          {user?.role === 'ADMIN' && (
            <NavLink to="/admin" className={navClass}>
              &gt; ADMIN
            </NavLink>
          )}
        </nav>
        <div className="px-3 py-3 border-t border-dashed border-[var(--border)] text-[10px] text-[var(--text-muted)] tracking-wider tabular-nums">
          +-- ESP32 / EMQX / MONGO --+
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-w-0">
        <TopStatusBar />
        <main className="p-5 flex-1">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
