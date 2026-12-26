import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';

export default function LoginPage() {
  const { login } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [email, setEmail] = useState('admin@uae.ac.ma');
  const [password, setPassword] = useState('Admin@2026!');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      await login(email, password);
      navigate('/');
    } catch (err) {
      setError(err.response?.data?.error || 'Échec de connexion');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex flex-col items-center justify-center bg-[var(--bg-page)] text-[var(--text-primary)] px-4 relative">
      <div className="absolute top-4 right-4">
        <button type="button" onClick={toggleTheme} className="term-btn font-bold">
          {theme === 'dark' ? '[ LIGHT ]' : '[ DARK ]'}
        </button>
      </div>

      <div className="w-full max-w-sm term-panel p-6">
        <div className="text-[11px] text-[var(--text-muted)] mb-1">
          +-- SUJET 08 :: AUTH --+
        </div>
        <h1 className="text-base font-bold tracking-wider">
          // TRACABILITE ALIMENTAIRE
        </h1>
        <p className="text-xs text-[var(--text-muted)] mt-1 mb-5 pb-3 border-b border-dashed border-[var(--border)]">
          Authentification opérateur / administration qualité
        </p>

        {error && (
          <div
            className="mb-4 p-2.5 text-xs border font-bold"
            style={{ color: 'var(--alert)', borderColor: 'var(--alert)' }}
          >
            [ ERR ] {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-[11px] text-[var(--text-muted)] mb-1">
              EMAIL
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-xs"
            />
          </div>
          <div>
            <label className="block text-[11px] text-[var(--text-muted)] mb-1">
              MOT DE PASSE
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full px-3 py-2 text-xs"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="term-btn term-btn-primary w-full py-2 font-bold disabled:opacity-50"
          >
            {loading ? '[ CONNEXION... ]' : '[ SE CONNECTER ]'}
          </button>
        </form>
      </div>
    </div>
  );
}
