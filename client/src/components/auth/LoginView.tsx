import { useState, type FormEvent } from 'react';
import { Eye, EyeOff, Loader2, Lock, Mail, Moon, Sun } from 'lucide-react';
import { api } from '../../services/api';
import type { AuthUser } from '../../types/veredito';

interface LoginViewProps {
  darkMode: boolean;
  onToggleDarkMode: () => void;
  onSuccess: (user: AuthUser) => void;
}

export function LoginView({ darkMode, onToggleDarkMode, onSuccess }: LoginViewProps) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await api.login({ email, password });
      onSuccess(res.user);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível iniciar sessão.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10">
      <button
        type="button"
        onClick={onToggleDarkMode}
        aria-label={darkMode ? 'Mudar para Modo Claro' : 'Mudar para Modo Escuro'}
        className="btn-tactile fixed top-4 right-4 inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
      >
        {darkMode ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
      </button>

      <div className="editorial-card animate-spring-pop w-full max-w-md rounded-3xl p-7 sm:p-9 space-y-6">
        <div className="text-center space-y-2">
          <div
            className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: 'var(--accent-secondary-soft)',
              color: 'var(--accent-secondary)',
            }}
          >
            <Lock className="h-5 w-5" />
          </div>
          <h1 className="font-editorial text-3xl font-medium tracking-tight">Veredito</h1>
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
            Espaço privado de apoio à decisão para Mestrado em Direito. Inicia sessão para continuar.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="login-email" className="block text-xs font-medium text-[var(--text-muted)]">
              Email autorizado
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="nome@exemplo.com"
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2.5 pr-4 pl-10 text-sm outline-none focus:border-[var(--accent-primary)]"
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="login-password" className="block text-xs font-medium text-[var(--text-muted)]">
              Palavra-passe
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[var(--text-muted)]" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2.5 pr-10 pl-10 text-sm outline-none focus:border-[var(--accent-primary)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar palavra-passe' : 'Mostrar palavra-passe'}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="animate-gentle rounded-xl border border-red-300 bg-red-50 px-3.5 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
              {errorMsg}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="btn-tactile inline-flex w-full items-center justify-center gap-2 rounded-full py-2.5 text-sm font-medium disabled:opacity-60 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
            }}
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'A validar acesso…' : 'Entrar'}
          </button>
        </form>
      </div>
    </div>
  );
}
