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
      <h1 className="text-lg font-semibold text-slate-900">Journal des alertes</h1>
      <div className="bg-white border border-slate-200 rounded divide-y divide-slate-200">
        {alerts.length === 0 && (
          <div className="p-6 text-sm text-slate-500">Aucune alerte enregistrée.</div>
        )}
        {alerts.map((a) => (
          <div key={a._id} className="p-4 flex items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono">
                <span className="px-2 py-0.5 bg-red-50 text-red-800 border border-red-200 rounded">
                  {a.type}
                </span>
                <span className="text-slate-500">{new Date(a.createdAt).toLocaleString('fr-FR')}</span>
              </div>
              <p className="mt-1 text-sm text-slate-900">{a.message}</p>
            </div>
            {!a.acknowledged ? (
              <button
                onClick={() => acknowledge(a._id)}
                className="px-3 py-1 text-xs border border-slate-300 rounded hover:bg-slate-100"
              >
                Acquitter
              </button>
            ) : (
              <span className="text-xs font-mono text-slate-400">Acquittée</span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
