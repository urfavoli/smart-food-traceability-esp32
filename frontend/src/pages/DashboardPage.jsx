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
import { useTheme } from '../contexts/ThemeContext';

const PERIODS = [
  { label: '1h', hours: 1 },
  { label: '24h', hours: 24 },
  { label: '7j', hours: 168 },
];

export default function DashboardPage() {
  const { theme } = useTheme();
  const [period, setPeriod] = useState(24);
  const [telemetry, setTelemetry] = useState([]);
  const [batches, setBatches] = useState([]);
  const [devices, setDevices] = useState([]);
  const [stats, setStats] = useState(null);
  const [ledState, setLedState] = useState(false);
  const [error, setError] = useState('');
  const [lastUpdated, setLastUpdated] = useState(null);

  async function loadData() {
    try {
      const from = new Date(Date.now() - period * 3600 * 1000).toISOString();
      const [telRes, batchRes, devRes, statsRes] = await Promise.all([
        api.get(`/telemetry?zoneId=ZONE-CHAMBRE-FROIDE&from=${from}`),
        api.get('/batches'),
        api.get('/devices'),
        api.get(`/analytics/zone-stats?zoneId=ZONE-CHAMBRE-FROIDE&from=${from}`),
      ]);

      setTelemetry(
        telRes.data.map((d) => ({
          time: new Date(d.timestamp).toLocaleTimeString('fr-FR', {
            hour: '2-digit',
            minute: '2-digit',
          }),
          temperature: d.temperature,
          humidity: d.humidity,
        }))
      );
      setBatches(batchRes.data);
      setDevices(devRes.data);
      setStats(statsRes.data.summary);
      setLastUpdated(new Date());
      setError('');
    } catch (err) {
      setError(err.response?.data?.error || 'Erreur de lecture des données');
    }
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
  const avgTemp = stats?.avgTemp != null ? Number(stats.avgTemp).toFixed(1) : '--';
  const latest = telemetry.length > 0 ? telemetry[telemetry.length - 1] : null;
  const isDark = theme === 'dark';

  const chartColors = {
    grid: isDark ? '#2f3237' : '#d4d6d9',
    axis: isDark ? '#8f939a' : '#5a5d62',
    temp: isDark ? '#e6e6e3' : '#111213',
    hum: isDark ? '#22c55e' : '#16a34a',
    maxRef: isDark ? '#ef4444' : '#dc2626',
    minRef: isDark ? '#8f939a' : '#5a5d62',
    tooltipBg: isDark ? '#161719' : '#ffffff',
    tooltipBorder: isDark ? '#e6e6e3' : '#111213',
    tooltipText: isDark ? '#e6e6e3' : '#111213',
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <div className="flex items-center gap-3">
          <h1 className="text-sm font-bold tracking-wider">
            // TELEMETRY :: ZONE-CHAMBRE-FROIDE
          </h1>
          <span
            className="text-[11px] font-bold px-1.5 py-0.5 border"
            style={{ color: 'var(--ok)', borderColor: 'var(--ok)' }}
          >
            [ LIVE ]
          </span>
        </div>
        <div className="flex items-center gap-3">
          {lastUpdated && (
            <span className="text-[11px] text-[var(--text-muted)] tabular-nums">
              SYNC: {lastUpdated.toLocaleTimeString('fr-FR')}
            </span>
          )}
          <button
            type="button"
            onClick={toggleLedAlert}
            className={ledState ? 'term-btn term-btn-alert font-bold' : 'term-btn font-bold'}
          >
            {ledState ? '[ RESET LED ALERTE ]' : '[ TEST LED ALERTE ]'}
          </button>
        </div>
      </div>

      {error && (
        <div
          className="px-3 py-2 border text-xs font-bold"
          style={{ color: 'var(--alert)', borderColor: 'var(--alert)' }}
        >
          [ ERR ] {error}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 border border-[var(--border)] bg-[var(--bg-surface)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--border)]">
        <div className="p-4">
          <div className="text-[11px] text-[var(--text-muted)]">LOTS EN COURS</div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums">{activeBatches}</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] text-[var(--text-muted)]">ANOMALIES / BLOQUES</div>
          <div
            className="mt-1.5 text-2xl font-bold tabular-nums"
            style={{ color: anomalies > 0 ? 'var(--alert)' : 'var(--text-primary)' }}
          >
            {anomalies}
          </div>
        </div>
        <div className="p-4">
          <div className="text-[11px] text-[var(--text-muted)]">TEMP MOYENNE ({period}h)</div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums">{avgTemp} °C</div>
        </div>
        <div className="p-4">
          <div className="text-[11px] text-[var(--text-muted)]">DERNIERE MESURE</div>
          <div className="mt-1.5 text-2xl font-bold tabular-nums">
            {latest ? `${Number(latest.temperature).toFixed(1)} °C` : '--'}
          </div>
          <div className="mt-0.5 text-[11px] text-[var(--text-muted)] tabular-nums">
            HUM: {latest ? `${Number(latest.humidity).toFixed(1)} %` : '--'}
          </div>
        </div>
      </div>

      <div className="term-panel p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-4 pb-2 border-b border-dashed border-[var(--border)]">
          <h2 className="text-xs font-bold tracking-wider">
            +-- HISTORIQUE TEMPERATURE &amp; HUMIDITE --+
          </h2>
          <div className="flex gap-1.5">
            {PERIODS.map((p) => (
              <button
                key={p.label}
                type="button"
                onClick={() => setPeriod(p.hours)}
                className={`term-btn tabular-nums ${
                  period === p.hours ? 'term-btn-primary font-bold' : ''
                }`}
              >
                [ {p.label} ]
              </button>
            ))}
          </div>
        </div>

        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={telemetry}>
              <CartesianGrid strokeDasharray="3 3" stroke={chartColors.grid} />
              <XAxis
                dataKey="time"
                tick={{ fontSize: 11, fill: chartColors.axis }}
                stroke={chartColors.grid}
              />
              <YAxis
                tick={{ fontSize: 11, fill: chartColors.axis }}
                stroke={chartColors.grid}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: chartColors.tooltipBg,
                  border: `1px solid ${chartColors.tooltipBorder}`,
                  borderRadius: 0,
                  color: chartColors.tooltipText,
                  fontSize: '12px',
                  fontFamily: "Consolas, 'Cascadia Mono', 'Courier New', monospace",
                }}
              />
              <ReferenceLine
                y={6}
                stroke={chartColors.maxRef}
                strokeDasharray="4 4"
                label={{ value: 'MAX 6°C', fill: chartColors.maxRef, fontSize: 10, position: 'insideTopRight' }}
              />
              <ReferenceLine
                y={0}
                stroke={chartColors.minRef}
                strokeDasharray="4 4"
                label={{ value: 'MIN 0°C', fill: chartColors.minRef, fontSize: 10, position: 'insideBottomRight' }}
              />
              <Line
                type="monotone"
                dataKey="temperature"
                stroke={chartColors.temp}
                strokeWidth={2}
                dot={false}
                isAnimationActive={false}
                name="Temp (°C)"
              />
              <Line
                type="monotone"
                dataKey="humidity"
                stroke={chartColors.hum}
                strokeWidth={1.5}
                strokeDasharray="4 2"
                dot={false}
                isAnimationActive={false}
                name="Humidité (%)"
              />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="mt-3 pt-2 border-t border-dashed border-[var(--border)] flex flex-wrap gap-4 text-[11px] text-[var(--text-muted)] tabular-nums">
          <span>POINTS: {telemetry.length}</span>
          <span>── TEMP (°C)</span>
          <span style={{ color: 'var(--ok)' }}>╌╌ HUM (%)</span>
          <span style={{ color: 'var(--alert)' }}>╌╌ SEUIL MAX 6°C</span>
        </div>
      </div>
    </div>
  );
}
