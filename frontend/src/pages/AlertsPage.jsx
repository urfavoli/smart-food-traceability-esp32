import { useEffect, useState } from 'react';
import api from '../services/api';

export default function AlertsPage() {
  const [alerts, setAlerts] = useState([]);

  async function loadAlerts() {
    const { data } = await api.get('/alerts');
    setAlerts(data);
  }

  useEffect(() => {
    loadAlerts();
  }, []);

  async function acknowledge(id) {
    await api.patch(`/alerts/${id}/ack`);
    loadAlerts();
  }

  return (
    <div className="space-y-4">
      <div className="border-b border-[var(--border)] pb-3">
        <h1 className="text-sm font-bold tracking-wider">// JOURNAL DES ALERTES</h1>
      </div>

      <div className="term-panel divide-y divide-[var(--border)]">
        {alerts.length === 0 && (
          <div className="p-6 text-xs text-[var(--text-muted)]">
            [ OK ] Aucune alerte enregistrée.
          </div>
        )}
        {alerts.map((a) => (
          <div key={a._id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2 text-[11px] tabular-nums">
                <span
                  className="px-1.5 py-0.5 border font-bold"
                  style={{ color: 'var(--alert)', borderColor: 'var(--alert)' }}
                >
                  [ {a.type} ]
                </span>
                <span className="text-[var(--text-muted)]">
                  {new Date(a.createdAt).toLocaleString('fr-FR')}
                </span>
              </div>
              <p className="mt-1.5 text-xs">{a.message}</p>
            </div>
            {!a.acknowledged ? (
              <button
                type="button"
                onClick={() => acknowledge(a._id)}
                className="term-btn font-bold shrink-0"
              >
                [ ACQUITTER ]
              </button>
            ) : (
              <span className="text-[11px] text-[var(--text-muted)] shrink-0">
                [ ACQUITTEE ]
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
