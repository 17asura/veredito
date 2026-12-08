import { useState, type FormEvent } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { api } from '../../services/api';
import type { AuthUser } from '../../types/veredito';
import { playGentleChime } from '../common/CelebrationBurst';

interface SetPasswordModalProps {
  open: boolean;
  userEmail: string;
  onSuccess: (user: AuthUser) => void;
  onCelebrate: (label?: string) => void;
}

export function SetPasswordModal({
  open,
  userEmail,
  onSuccess,
  onCelebrate,
}: SetPasswordModalProps) {
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!open) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setLoading(true);
    try {
      const res = await api.changePassword({ newPassword, confirmPassword });
      playGentleChime();
      onCelebrate('Palavra-passe definida!');
      onSuccess(res.user);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Não foi possível guardar a nova palavra-passe.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-[3px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="set-password-title"
    >
      <div className="editorial-card animate-spring-pop w-full max-w-md rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-2">
          <div
            className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-2xl"
            style={{
              backgroundColor: 'var(--accent-secondary-soft)',
              color: 'var(--accent-secondary)',
            }}
          >
            <KeyRound className="h-5 w-5" />
          </div>
          <h2 id="set-password-title" className="font-editorial text-2xl font-medium">
            Define a tua palavra-passe pessoal
          </h2>
          <p className="text-xs leading-relaxed text-[var(--text-muted)]">
            Como é o teu primeiro acesso ({userEmail}), substitui a palavra-passe inicial por uma escolha tua (mínimo 6 caracteres).
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label htmlFor="new-pw" className="block text-xs font-medium text-[var(--text-muted)]">
              Nova palavra-passe
            </label>
            <div className="relative">
              <input
                id="new-pw"
                type={showPassword ? 'text' : 'password'}
                required
                minLength={6}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Mínimo 6 caracteres"
                className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] py-2.5 pr-10 pl-4 text-sm outline-none focus:border-[var(--accent-primary)]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ocultar' : 'Mostrar'}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-[var(--text-muted)] cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="confirm-pw" className="block text-xs font-medium text-[var(--text-muted)]">
              Confirmar palavra-passe
            </label>
            <input
              id="confirm-pw"
              type={showPassword ? 'text' : 'password'}
              required
              minLength={6}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder="Repete a nova palavra-passe"
              className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-2.5 text-sm outline-none focus:border-[var(--accent-primary)]"
            />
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
              backgroundColor: 'var(--accent-secondary)',
              color: '#FFFFFF',
            }}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            {loading ? 'A guardar…' : 'Guardar e começar'}
          </button>
        </form>
      </div>
    </div>
  );
}
