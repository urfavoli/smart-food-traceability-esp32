const STATUS_STYLES = {
  CONFORME: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  EN_COURS: 'bg-sky-50 text-sky-800 border-sky-200',
  ANOMALIE: 'bg-amber-50 text-amber-800 border-amber-200',
  BLOQUE: 'bg-red-50 text-red-800 border-red-200',
  online: 'bg-emerald-50 text-emerald-800 border-emerald-200',
  offline: 'bg-red-50 text-red-800 border-red-200',
};

export default function StatusBadge({ status, label }) {
  const cls = STATUS_STYLES[status] || 'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span className={`inline-flex items-center px-2 py-0.5 text-xs font-mono font-medium border rounded ${cls}`}>
      {label || status}
    </span>
  );
}
