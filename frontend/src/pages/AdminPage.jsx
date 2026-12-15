import { useEffect, useState } from 'react';
import api from '../services/api';

export default function AdminPage() {
  const [users, setUsers] = useState([]);
  const [logs, setLogs] = useState([]);
  const [search, setSearch] = useState('');
  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    password: '',
    role: 'USER',
    assignedZones: 'ZONE-CHAMBRE-FROIDE',
  });

  async function loadAdminData() {
    const [uRes, lRes] = await Promise.all([api.get('/users'), api.get('/audit')]);
    setUsers(uRes.data);
    setLogs(lRes.data);
  }

  useEffect(() => {
    loadAdminData();
  }, []);

  async function handleCreateUser(e) {
    e.preventDefault();
    await api.post('/users', {
      ...newUser,
      assignedZones: newUser.assignedZones.split(',').map((z) => z.trim()).filter(Boolean),
    });
    setNewUser({ name: '', email: '', password: '', role: 'USER', assignedZones: 'ZONE-CHAMBRE-FROIDE' });
    loadAdminData();
  }

  const filteredLogs = logs.filter(
    (l) =>
      l.action.toLowerCase().includes(search.toLowerCase()) ||
      l.actorEmail.toLowerCase().includes(search.toLowerCase()) ||
      l.targetId.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <h1 className="text-lg font-semibold text-slate-900">Espace Administration</h1>

      <div className="bg-white border border-slate-200 rounded p-4 space-y-4">
        <h2 className="text-sm font-semibold text-slate-900">Créer un opérateur</h2>
        <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-5 gap-2">
          <input
            placeholder="Nom"
            required
            value={newUser.name}
            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
          />
          <input
            type="email"
            placeholder="Email"
            required
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
          />
          <input
            type="password"
            placeholder="Mot de passe"
            required
            value={newUser.password}
            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded"
          />
          <input
            placeholder="Zones (séparées par virgule)"
            value={newUser.assignedZones}
            onChange={(e) => setNewUser({ ...newUser, assignedZones: e.target.value })}
            className="px-2.5 py-1.5 text-xs font-mono border border-slate-300 rounded"
          />
          <button type="submit" className="px-3 py-1.5 text-xs font-medium bg-slate-900 text-white rounded">
            Ajouter
          </button>
        </form>

        <div className="text-xs text-slate-600">
          Comptes actifs : {users.map((u) => `${u.email} (${u.role})`).join(' · ')}
        </div>
      </div>

      <div className="bg-white border border-slate-200 rounded p-4 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900">Journal d&apos;Audit</h2>
          <input
            placeholder="Filtrer par action, email, cible..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-2.5 py-1 text-xs border border-slate-300 rounded w-64"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-slate-600">
                <th className="py-2 px-3">Date</th>
                <th className="py-2 px-3">Acteur</th>
                <th className="py-2 px-3">Action</th>
                <th className="py-2 px-3">Cible</th>
                <th className="py-2 px-3">Détails</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {filteredLogs.map((l) => (
                <tr key={l._id}>
                  <td className="py-2 px-3 font-mono text-slate-500">
                    {new Date(l.timestamp).toLocaleString('fr-FR')}
                  </td>
                  <td className="py-2 px-3 text-slate-800">{l.actorEmail}</td>
                  <td className="py-2 px-3 font-mono font-medium text-slate-900">{l.action}</td>
                  <td className="py-2 px-3 font-mono text-slate-600">{l.targetId}</td>
                  <td className="py-2 px-3 text-slate-700">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
