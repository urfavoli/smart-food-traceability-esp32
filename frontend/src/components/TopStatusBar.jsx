import { useEffect, useState } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

export default function TopStatusBar() {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [device, setDevice] = useState(null);
  const [unreadAlerts, setUnreadAlerts] = useState(0);

  useEffect(() => {
    let active = true;
    async function fetchStatus() {
      try {
        const [devRes, alertRes] = await Promise.all([
          api.get('/devices'),
          api.get('/alerts?acknowledged=false'),
        ]);
        if (!active) return;
        setDevice(devRes.data[0] || null);
        setUnreadAlerts(alertRes.data.length);
      } catch {
        // Ignore transient polling errors
      }
    }
    fetchStatus();
    const timer = setInterval(fetchStatus, 10000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  const isOnline = device?.status === 'online';
  const isReal = device?.lastSource === 'real';

  return (
    <header className="no-print h-12 bg-[var(--bg-surface)] border-b border-[var(--border)] px-5 flex items-center justify-between gap-4 text-xs">
      <div className="flex items-center gap-3 tabular-nums">
        <span
          className="px-2 py-0.5 border font-bold"
          style={{
            color: isOnline ? 'var(--ok)' : 'var(--alert)',
            borderColor: isOnline ? 'var(--ok)' : 'var(--alert)',
          }}
        >
          {isOnline ? '[ OK ]' : '[ OFFLINE ]'}
        </span>

        <span className="px-2 py-0.5 border border-[var(--border)] text-[var(--text-muted)]">
          {isReal ? '[ REAL ]' : '[ SIM ]'}
        </span>

        <span
          className="px-2 py-0.5 border font-bold"
          style={{
            color: unreadAlerts > 0 ? 'var(--alert)' : 'var(--text-muted)',
            borderColor: unreadAlerts > 0 ? 'var(--alert)' : 'var(--border)',
          }}
        >
          ALERTES: {unreadAlerts}
        </span>
      </div>

      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={toggleTheme}
          className="term-btn font-bold tracking-wide"
          title="Changer le thème"
        >
          {theme === 'dark' ? '[ LIGHT ]' : '[ DARK ]'}
        </button>

        {user && (
          <div className="flex items-center gap-2.5 pl-3 border-l border-[var(--border)]">
            <span className="text-[var(--text-muted)] hidden sm:inline">{user.name}</span>
            <span className="px-1.5 py-0.5 border border-[var(--border-strong)] text-[10px] font-bold">
              [{user.role}]
            </span>
            <button
              type="button"
              onClick={logout}
              className="term-btn"
              title="Déconnexion"
            >
              [ QUIT ]
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
