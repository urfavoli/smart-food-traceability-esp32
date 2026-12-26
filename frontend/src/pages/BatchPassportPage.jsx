import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import { useTheme } from '../contexts/ThemeContext';

export default function BatchPassportPage() {
  const { id } = useParams();
  const { theme } = useTheme();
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
    return <div className="text-xs text-[var(--text-muted)]">[ ... ] Chargement de la fiche qualité...</div>;
  }

  const isBlocked = batch.status === 'BLOQUE' || batch.status === 'ANOMALIE';
  const isDark = theme === 'dark';

  const chartColors = {
    grid: isDark ? '#2f3237' : '#d4d6d9',
    axis: isDark ? '#8f939a' : '#5a5d62',
    line: isDark ? '#e6e6e3' : '#111213',
    tooltipBg: isDark ? '#161719' : '#ffffff',
    tooltipBorder: isDark ? '#e6e6e3' : '#111213',
  };

  return (
    <div className="max-w-4xl mx-auto space-y-4">
      <div className="no-print flex justify-end">
        <button
          type="button"
          onClick={() => window.print()}
          className="term-btn term-btn-primary font-bold"
        >
          [ IMPRIMER PDF ]
        </button>
      </div>

      <div className="print-container term-panel p-6 space-y-6">
        <div className="flex items-start justify-between border-b border-[var(--border)] pb-4 gap-4">
          <div>
            <div className="text-[11px] text-[var(--text-muted)]">
              // FICHE QUALITE &amp; TRACABILITE
            </div>
            <h1 className="text-xl font-bold mt-1">{batch.productName}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-3 text-xs text-[var(--text-muted)] tabular-nums">
              <span>LOT: {batch.batchCode}</span>
              <span>QTY: {batch.quantityKg} kg</span>
              <StatusBadge status={batch.status} />
            </div>
          </div>
          <div className="p-2 border border-[var(--border)] bg-white shrink-0">
            <QRCodeSVG value={window.location.href} size={84} />
          </div>
        </div>

        <div
          className="p-3 border text-xs font-bold"
          style={{
            color: isBlocked ? 'var(--alert)' : 'var(--ok)',
            borderColor: isBlocked ? 'var(--alert)' : 'var(--ok)',
          }}
        >
          {isBlocked
            ? `[ ALERTE ] NON CONFORME — LOT BLOQUE / RAPPELE${batch.recallReason ? ` (${batch.recallReason})` : ''}`
            : '[ OK ] CONFORME — CHAINE SANITAIRE RESPECTEE'}
        </div>

        <div>
          <h2 className="text-xs font-bold tracking-wider mb-2">
            +-- ETAPES DE TRACABILITE --+
          </h2>
          <div className="overflow-x-auto border border-[var(--border)]">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                  <th className="py-2 px-3">ETAPE</th>
                  <th className="py-2 px-3">ZONE</th>
                  <th className="py-2 px-3">RESPONSABLE</th>
                  <th className="py-2 px-3">ENTREE</th>
                  <th className="py-2 px-3">STATUT</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {batch.steps.map((s, idx) => (
                  <tr key={idx}>
                    <td className="py-2 px-3 font-bold">{s.stepName}</td>
                    <td className="py-2 px-3 text-[var(--text-muted)]">{s.zoneId}</td>
                    <td className="py-2 px-3">{s.responsibleName}</td>
                    <td className="py-2 px-3 text-[var(--text-muted)] tabular-nums">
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
        </div>

        <div>
          <h2 className="text-xs font-bold tracking-wider mb-2">
            +-- HISTORIQUE THERMIQUE DE LA ZONE --+
          </h2>
          <div className="h-48 border border-[var(--border)] p-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={telemetry}>
                <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
                <XAxis dataKey="time" tick={{ fontSize: 10, fill: chartColors.axis }} stroke={chartColors.grid} />
                <YAxis tick={{ fontSize: 10, fill: chartColors.axis }} stroke={chartColors.grid} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: chartColors.tooltipBg,
                    border: `1px solid ${chartColors.tooltipBorder}`,
                    borderRadius: 0,
                    fontSize: '11px',
                    fontFamily: "Consolas, 'Cascadia Mono', 'Courier New', monospace",
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="temperature"
                  stroke={chartColors.line}
                  strokeWidth={2}
                  dot={false}
                  isAnimationActive={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>
    </div>
  );
}
