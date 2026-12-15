import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

export default function BatchPassportPage() {
  const { id } = useParams();
  const [batch, setBatch] = useState(null);
  const [telemetry, setTelemetry] = useState([]);

  useEffect(() => {
    async function load() {
      const { data } = await api.get(`/batches/${id}`);
      setBatch(data);
      const telRes = await api.get(`/telemetry?zoneId=${data.currentZoneId}&limit=50`);
      setTelemetry(
        telRes.data.map((d) => ({
          time: new Date(d.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
          temperature: d.temperature,
        }))
      );
    }
    load();
  }, [id]);

  if (!batch) {
    return <div className="text-sm text-slate-500">Chargement de la fiche qualité...</div>;
  }

  const isBlocked = batch.status === 'BLOQUE' || batch.status === 'ANOMALIE';

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="no-print flex justify-end">
        <button
          onClick={() => window.print()}
          className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded hover:bg-slate-800"
        >
          Imprimer la fiche (PDF)
        </button>
      </div>

      <div className="print-container bg-white border border-slate-200 rounded p-6 space-y-6">
        <div className="flex items-start justify-between border-b border-slate-200 pb-4">
          <div>
            <div className="text-xs font-mono text-slate-500">FICHE QUALITÉ & TRAÇABILITÉ</div>
            <h1 className="text-xl font-bold text-slate-900 mt-1">{batch.productName}</h1>
            <div className="mt-2 flex items-center gap-3 text-xs font-mono text-slate-700">
              <span>Lot : {batch.batchCode}</span>
              <span>Quantité : {batch.quantityKg} kg</span>
              <StatusBadge status={batch.status} />
            </div>
          </div>
          <div className="p-2 border border-slate-200 rounded bg-white">
            <QRCodeSVG value={window.location.href} size={84} />
          </div>
        </div>

        <div
          className={`p-3 border rounded text-xs font-mono font-semibold ${
            isBlocked
              ? 'bg-red-50 text-red-800 border-red-300'
              : 'bg-emerald-50 text-emerald-800 border-emerald-300'
          }`}
        >
          {isBlocked
            ? `NON CONFORME — LOT BLOQUÉ / RAPPELÉ${batch.recallReason ? ` (${batch.recallReason})` : ''}`
            : 'CONFORME — CHAÎNE SANITAIRE RESPECTÉE'}
        </div>

        <div>
          <h2 className="text-sm font-semibold text-slate-900 mb-2">Étapes de traçabilité</h2>
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2 px-3">Étape</th>
                <th className="py-2 px-3">Zone</th>
                <th className="py-2 px-3">Responsable</th>
                <th className="py-2 px-3">Entrée</th>
                <th className="py-2 px-3">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {batch.steps.map((s, idx) => (
                <tr key={idx}>
                  <td className="py-2 px-3 font-medium text-slate-900">{s.stepName}</td>
                  <td className="py-2 px-3 font-mono text-slate-600">{s.zoneId}</td>
                  <td className="py-2 px-3 text-slate-700">{s.responsibleName}</td>
                  <td className="py-2 px-3 font-mono text-slate-600">
                    {new Date(s.enteredAt).toLocaleString('fr-FR')}
                  </td>
                  <td className="py-2 px-3">
                    <StatusBadge status={s.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div>
          <h2 className="text-sm font-semibold text-slate-900 mb-2">Historique thermique de la zone</h2>
          <div className="h-48">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetry}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="time" tick={{ fontSize: 10 }} />
                <YAxis tick={{ fontSize: 10 }} />
                <Tooltip />
                <Line type="monotone" dataKey="temperature" stroke="#0f172a" strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
