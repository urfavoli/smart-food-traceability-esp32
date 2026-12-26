const OK_STATES = new Set(['CONFORME', 'online']);
const ALERT_STATES = new Set(['ANOMALIE', 'BLOQUE', 'offline']);

export default function StatusBadge({ status, label }) {
  const isOk = OK_STATES.has(status);
  const isAlert = ALERT_STATES.has(status);

  const style = isOk
    ? { color: 'var(--ok)', borderColor: 'var(--ok)' }
    : isAlert
      ? { color: 'var(--alert)', borderColor: 'var(--alert)' }
      : { color: 'var(--text-primary)', borderColor: 'var(--border)' };

  const text = (label || status || '--').toUpperCase();

  return (
    <span
      className="inline-block px-1.5 py-0.5 text-[11px] font-bold border tabular-nums whitespace-nowrap"
      style={style}
    >
      [ {text} ]
    </span>
  );
}
