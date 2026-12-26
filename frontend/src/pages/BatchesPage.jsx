import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import StatusBadge from '../components/StatusBadge';

export default function BatchesPage() {
  const { user } = useAuth();
  const [batches, setBatches] = useState([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    batchCode: '',
    productName: '',
    quantityKg: 100,
    currentZoneId: 'ZONE-CHAMBRE-FROIDE',
  });

  async function loadBatches() {
    const query = statusFilter ? `?status=${statusFilter}` : '';
    const { data } = await api.get(`/batches${query}`);
    setBatches(data);
  }

  useEffect(() => {
    loadBatches();
  }, [statusFilter]);

  async function handleCreate(e) {
    e.preventDefault();
    await api.post('/batches', form);
    setShowCreate(false);
    setForm({ batchCode: '', productName: '', quantityKg: 100, currentZoneId: 'ZONE-CHAMBRE-FROIDE' });
    loadBatches();
  }

  async function handleAddStep(batchId) {
    const stepName = window.prompt("Nom de l'étape de traçabilité :");
    if (!stepName) return;
    await api.post(`/batches/${batchId}/steps`, { stepName });
    loadBatches();
  }

  async function handleRecall(batchId) {
    const reason = window.prompt('Motif du rappel de lot :');
    if (!reason) return;
    await api.post(`/batches/${batchId}/recall`, { reason });
    loadBatches();
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
        <h1 className="text-sm font-bold tracking-wider">// GESTION DES LOTS</h1>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs"
          >
            <option value="">TOUS LES STATUTS</option>
            <option value="EN_COURS">EN_COURS</option>
            <option value="CONFORME">CONFORME</option>
            <option value="ANOMALIE">ANOMALIE</option>
            <option value="BLOQUE">BLOQUE</option>
          </select>
          <button
            type="button"
            onClick={() => setShowCreate(!showCreate)}
            className="term-btn term-btn-primary font-bold"
          >
            {showCreate ? '[ FERMER ]' : '[ + NOUVEAU LOT ]'}
          </button>
        </div>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="term-panel p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            placeholder="Code lot (ex: LOT-2026-003)"
            required
            value={form.batchCode}
            onChange={(e) => setForm({ ...form, batchCode: e.target.value })}
            className="px-2.5 py-1.5 text-xs"
          />
          <input
            placeholder="Produit"
            required
            value={form.productName}
            onChange={(e) => setForm({ ...form, productName: e.target.value })}
            className="px-2.5 py-1.5 text-xs"
          />
          <input
            type="number"
            placeholder="Quantité (kg)"
            required
            value={form.quantityKg}
            onChange={(e) => setForm({ ...form, quantityKg: Number(e.target.value) })}
            className="px-2.5 py-1.5 text-xs tabular-nums"
          />
          <button type="submit" className="term-btn term-btn-ok font-bold">
            [ ENREGISTRER ]
          </button>
        </form>
      )}

      <div className="term-panel overflow-x-auto">
        <table className="w-full text-left border-collapse text-xs">
          <thead>
            <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
              <th className="py-2.5 px-3 font-bold">CODE LOT</th>
              <th className="py-2.5 px-3 font-bold">PRODUIT</th>
              <th className="py-2.5 px-3 font-bold">QUANTITE</th>
              <th className="py-2.5 px-3 font-bold">ZONE</th>
              <th className="py-2.5 px-3 font-bold">STATUT</th>
              <th className="py-2.5 px-3 font-bold text-right">ACTIONS</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[var(--border)]">
            {batches.map((b) => (
              <tr key={b._id} className="hover:bg-[var(--bg-subtle)]">
                <td className="py-2.5 px-3 font-bold tabular-nums">{b.batchCode}</td>
                <td className="py-2.5 px-3">{b.productName}</td>
                <td className="py-2.5 px-3 tabular-nums">{b.quantityKg} kg</td>
                <td className="py-2.5 px-3 text-[var(--text-muted)]">{b.currentZoneId}</td>
                <td className="py-2.5 px-3">
                  <StatusBadge status={b.status} />
                </td>
                <td className="py-2.5 px-3 text-right space-x-2 whitespace-nowrap">
                  <Link to={`/batches/${b._id}/passport`} className="term-btn">
                    [ FICHE ]
                  </Link>
                  <button
                    type="button"
                    onClick={() => handleAddStep(b._id)}
                    className="term-btn"
                  >
                    [ + ETAPE ]
                  </button>
                  {user?.role === 'ADMIN' && b.status !== 'BLOQUE' && (
                    <button
                      type="button"
                      onClick={() => handleRecall(b._id)}
                      className="term-btn term-btn-alert font-bold"
                    >
                      [ RAPPEL ]
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
