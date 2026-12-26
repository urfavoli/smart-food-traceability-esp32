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
    <div className="space-y-5">
      <div className="border-b border-[var(--border)] pb-3">
        <h1 className="text-sm font-bold tracking-wider">// ESPACE ADMINISTRATION</h1>
      </div>

      <div className="term-panel p-4 space-y-4">
        <h2 className="text-xs font-bold tracking-wider border-b border-dashed border-[var(--border)] pb-2">
          +-- CREER UN OPERATEUR --+
        </h2>
        <form onSubmit={handleCreateUser} className="grid grid-cols-1 md:grid-cols-5 gap-2">
          <input
            placeholder="Nom"
            required
            value={newUser.name}
            onChange={(e) => setNewUser({ ...newUser, name: e.target.value })}
            className="px-2.5 py-1.5 text-xs"
          />
          <input
            type="email"
            placeholder="Email"
            required
            value={newUser.email}
            onChange={(e) => setNewUser({ ...newUser, email: e.target.value })}
            className="px-2.5 py-1.5 text-xs"
          />
          <input
            type="password"
            placeholder="Mot de passe"
            required
            value={newUser.password}
            onChange={(e) => setNewUser({ ...newUser, password: e.target.value })}
            className="px-2.5 py-1.5 text-xs"
          />
          <input
            placeholder="Zones (séparées par virgule)"
            value={newUser.assignedZones}
            onChange={(e) => setNewUser({ ...newUser, assignedZones: e.target.value })}
            className="px-2.5 py-1.5 text-xs"
          />
          <button type="submit" className="term-btn term-btn-primary font-bold">
            [ AJOUTER ]
          </button>
        </form>

        <div className="text-[11px] text-[var(--text-muted)]">
          COMPTES ACTIFS: {users.map((u) => `${u.email} [${u.role}]`).join(' | ')}
        </div>
      </div>

      <div className="term-panel p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-dashed border-[var(--border)] pb-2">
          <h2 className="text-xs font-bold tracking-wider">
            +-- JOURNAL D&apos;AUDIT --+
          </h2>
          <input
            placeholder="Filtrer (action, email, cible)..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="px-2.5 py-1 text-xs w-64"
          />
        </div>
        <div className="overflow-x-auto border border-[var(--border)]">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[var(--border)] bg-[var(--bg-subtle)] text-[var(--text-muted)]">
                <th className="py-2 px-3">DATE</th>
                <th className="py-2 px-3">ACTEUR</th>
                <th className="py-2 px-3">ACTION</th>
                <th className="py-2 px-3">CIBLE</th>
                <th className="py-2 px-3">DETAILS</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--border)]">
              {filteredLogs.map((l) => (
                <tr key={l._id} className="hover:bg-[var(--bg-subtle)]">
                  <td className="py-2 px-3 text-[var(--text-muted)] tabular-nums whitespace-nowrap">
                    {new Date(l.timestamp).toLocaleString('fr-FR')}
                  </td>
                  <td className="py-2 px-3">{l.actorEmail}</td>
                  <td className="py-2 px-3 font-bold">{l.action}</td>
                  <td className="py-2 px-3 text-[var(--text-muted)]">{l.targetId}</td>
                  <td className="py-2 px-3">{l.details}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
