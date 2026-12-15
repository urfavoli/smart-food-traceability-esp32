import { useEffect, useState } from 'react';
import {
  CartesianGrid,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import api from '../services/api';

const PERIODS = [
  { label: '1h', hours: 1 },
  { label: '24h', hours: 24 },
  { label: '7j', hours: 168 },
];

export default function DashboardPage() {
  const [period, setPeriod] = useState(24);
  const [telemetry, setTelemetry] = useState([]);
  const [batches, setBatches] = useState([]);
  const [devices, setDevices] = useState([]);
  const [stats, setStats] = useState(null);
  const [ledState, setLedState] = useState(false);

  async function loadData() {
    const from = new Date(Date.now() - period * 3600 * 1000).toISOString();
    const [telRes, batchRes, devRes, statsRes] = await Promise.all([
      api.get(`/telemetry?zoneId=ZONE-CHAMBRE-FROIDE&from=${from}`),
      api.get('/batches'),
      api.get('/devices'),
      api.get(`/analytics/zone-stats?zoneId=ZONE-CHAMBRE-FROIDE&from=${from}`),
    ]);

    setTelemetry(
      telRes.data.map((d) => ({
        time: new Date(d.timestamp).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
        temperature: d.temperature,
        humidity: d.humidity,
      }))
    );
    setBatches(batchRes.data);
    setDevices(devRes.data);
    setStats(statsRes.data.summary);
  }

  useEffect(() => {
    loadData();
    const timer = setInterval(loadData, 10000);
    return () => clearInterval(timer);
  }, [period]);

  async function toggleLedAlert() {
    const device = devices[0];
    if (!device) return;
    const nextState = !ledState;
    await api.post(`/devices/${device._id}/command`, { state: nextState });
    setLedState(nextState);
  }

  const activeBatches = batches.filter((b) => b.status === 'EN_COURS').length;
  const anomalies = batches.filter((b) => b.status === 'ANOMALIE' || b.status === 'BLOQUE').length;
  const avgTemp = stats?.avgTemp ? stats.avgTemp.toFixed(1) : '--';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-slate-900">Tableau de bord — Chambre froide</h1>
        <button
          onClick={toggleLedAlert}
          className={`px-3 py-1.5 text-xs font-mono font-medium border rounded ${
            ledState
              ? 'bg-red-600 text-white border-red-700'
              : 'bg-white text-slate-800 border-slate-300 hover:bg-slate-100'
          }`}
        >
          {ledState ? 'Désactiver LED Alerte' : 'Tester LED Alerte'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded p-4">
          <div className="text-xs text-slate-500">Lots en cours</div>
          <div className="mt-1 text-2xl font-mono font-semibold text-slate-900">{activeBatches}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded p-4">
          <div className="text-xs text-slate-500">Anomalies / Lots bloqués</div>
          <div className="mt-1 text-2xl font-mono font-semibold text-amber-700">{anomalies}</div>
        </div>
        <div className="bg-white border border-slate-200 rounded p-4">
          <div className="text-xs text-slate-500">Température moyenne ({period}h)</div>
          <div className="mt-1 text-2xl font-mono font-semibold text-slate-900">{avgTemp} °C</div>
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded p-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-medium text-slate-800">
            Historique Température & Humidité (ZONE-CHAMBRE-FROIDE)
          </h2>
          <div className="flex gap-1">
            {PERIODS.map((p) => (
              <button
                key={p.label}
                onClick={() => setPeriod(p.hours)}
                className={`px-2.5 py-1 text-xs font-mono border rounded ${
                  period === p.hours
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200'
                }`}
              >
                {p.label}
              </button>
            ))}
          </div>
        </div>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={telemetry}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
              <XAxis dataKey="time" tick={{ fontSize: 11 }} />
              <YAxis tick={{ fontSize: 11 }} />
              <Tooltip />
              <ReferenceLine y={6} stroke="#dc2626" strokeDasharray="4 4" label="Max 6°C" />
              <ReferenceLine y={0} stroke="#0284c7" strokeDasharray="4 4" label="Min 0°C" />
              <Line type="monotone" dataKey="temperature" stroke="#0f172a" strokeWidth={2} dot={false} name="Temp (°C)" />
              <Line type="monotone" dataKey="humidity" stroke="#059669" strokeWidth={1.5} dot={false} name="Humidité (%)" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}
