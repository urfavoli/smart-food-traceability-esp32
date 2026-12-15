import { useEffect, useState } from 'react';
import { Bell, Cpu, LogOut, Radio } from 'lucide-react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';

export default function TopStatusBar() {
  const { user, logout } = useAuth();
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
    <header className="no-print h-14 bg-white border-b border-slate-200 px-6 flex items-center justify-between">
      <div className="flex items-center gap-4">
        <div className="flex items-center gap-2 text-xs font-mono">
          <Cpu className="w-4 h-4 text-slate-500" />
          <span
            className={`px-2 py-0.5 border rounded font-medium ${
              isOnline
                ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                : 'bg-red-50 text-red-800 border-red-200'
            }`}
          >
            {isOnline ? 'EN LIGNE' : 'HORS LIGNE'}
          </span>
        </div>

        <div className="flex items-center gap-2 text-xs font-mono">
          <Radio className="w-4 h-4 text-slate-500" />
          <span className="px-2 py-0.5 bg-slate-100 text-slate-700 border border-slate-200 rounded">
            {isReal ? 'CAPTEUR RÉEL' : 'MODE SIMULÉ'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-5">
        <div className="flex items-center gap-1.5 text-xs font-mono text-slate-700">
          <Bell className="w-4 h-4 text-slate-500" />
          <span>Alertes actives :</span>
          <span
            className={`px-1.5 py-0.5 rounded font-semibold ${
              unreadAlerts > 0 ? 'bg-red-100 text-red-800' : 'bg-slate-100 text-slate-700'
            }`}
          >
            {unreadAlerts}
          </span>
        </div>

        {user && (
          <div className="flex items-center gap-3 pl-4 border-l border-slate-200">
            <span className="text-xs text-slate-600">{user.name}</span>
            <span className="px-2 py-0.5 text-xs font-mono bg-slate-900 text-white rounded">
              {user.role}
            </span>
            <button
              onClick={logout}
              className="p-1.5 text-slate-500 hover:text-slate-900 rounded border border-transparent hover:border-slate-200"
              title="Déconnexion"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
}
