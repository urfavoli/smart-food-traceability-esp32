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
    const stepName = window.prompt('Nom de l\'étape de traçabilité :');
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
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-semibold text-slate-900">Gestion des lots</h1>
        <div className="flex items-center gap-3">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded bg-white"
          >
            <option value="">Tous les statuts</option>
            <option value="EN_COURS">EN_COURS</option>
            <option value="CONFORME">CONFORME</option>
            <option value="ANOMALIE">ANOMALIE</option>
            <option value="BLOQUE">BLOQUE</option>
          </select>
          <button
            onClick={() => setShowCreate(!showCreate)}
            className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded hover:bg-slate-800"
          >
            Nouveau lot
          </button>
        </div>
      </div>

      {showCreate && (
        <form onSubmit={handleCreate} className="bg-white border border-slate-200 rounded p-4 grid grid-cols-1 md:grid-cols-4 gap-3">
          <input
            placeholder="Code lot (ex: LOT-2026-003)"
            required
            value={form.batchCode}
            onChange={(e) => setForm({ ...form, batchCode: e.target.value })}
            className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
          />
          <input
            placeholder="Produit"
            required
            value={form.productName}
            onChange={(e) => setForm({ ...form, productName: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
          />
          <input
            type="number"
            placeholder="Quantité (kg)"
            required
            value={form.quantityKg}
            onChange={(e) => setForm({ ...form, quantityKg: Number(e.target.value) })}
            className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
          />
          <button type="submit" className="px-3 py-1.5 text-xs font-medium bg-emerald-700 text-white rounded">
            Enregistrer
          </button>
        </form>
      )}

      <div className="bg-white border border-slate-200 rounded overflow-x-auto">
        <table className="w-full text-left border-collapse text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50 text-xs text-slate-600">
              <th className="py-2.5 px-4 font-medium">Code Lot</th>
              <th className="py-2.5 px-4 font-medium">Produit</th>
              <th className="py-2.5 px-4 font-medium">Quantité</th>
              <th className="py-2.5 px-4 font-medium">Zone</th>
              <th className="py-2.5 px-4 font-medium">Statut</th>
              <th className="py-2.5 px-4 font-medium text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200">
            {batches.map((b) => (
              <tr key={b._id} className="hover:bg-slate-50">
                <td className="py-2.5 px-4 font-mono text-xs font-medium text-slate-900">{b.batchCode}</td>
                <td className="py-2.5 px-4 text-slate-800">{b.productName}</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-700">{b.quantityKg} kg</td>
                <td className="py-2.5 px-4 font-mono text-xs text-slate-600">{b.currentZoneId}</td>
                <td className="py-2.5 px-4">
                  <StatusBadge status={b.status} />
                </td>
                <td className="py-2.5 px-4 text-right space-x-2">
                  <Link
                    to={`/batches/${b._id}/passport`}
                    className="px-2 py-1 text-xs border border-slate-300 rounded hover:bg-slate-100"
                  >
                    Fiche qualité
                  </Link>
                  <button
                    onClick={() => handleAddStep(b._id)}
                    className="px-2 py-1 text-xs border border-slate-300 rounded hover:bg-slate-100"
                  >
                    + Étape
                  </button>
                  {user?.role === 'ADMIN' && b.status !== 'BLOQUE' && (
                    <button
                      onClick={() => handleRecall(b._id)}
                      className="px-2 py-1 text-xs bg-red-600 text-white rounded hover:bg-red-700"
                    >
                      Déclencher un Rappel de Lot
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
