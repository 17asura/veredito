import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import {
  CheckCircle2,
  Compass,
  Cpu,
  Download,
  LogOut,
  Moon,
  RefreshCw,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { api } from '../../services/api';
import type { AiStatusResponse, AiTestResponse } from '../../types/veredito';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  onOpenTour: () => void;
  userEmail: string;
  onLogout: () => void;
  darkMode: boolean;
  onToggleDarkMode: () => void;
  hasAnyData: boolean;
  onClearExamples: () => void;
  onRestoreExamples: () => void;
  onExportJson: () => string;
  onImportJson: (jsonText: string) => { ok: boolean; message: string };
}

export function SettingsModal({
  open,
  onClose,
  onOpenTour,
  userEmail,
  onLogout,
  darkMode,
  onToggleDarkMode,
  hasAnyData,
  onClearExamples,
  onRestoreExamples,
  onExportJson,
  onImportJson,
}: SettingsModalProps) {
  const [aiStatus, setAiStatus] = useState<AiStatusResponse | null>(null);
  const [aiTest, setAiTest] = useState<AiTestResponse | null>(null);
  const [testing, setTesting] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    if (!open) return;
    setFeedback(null);
    api
      .getAiStatus()
      .then(setAiStatus)
      .catch(() => setAiStatus({ configured: false, model: 'indisponível' }));
  }, [open]);

  if (!open) return null;

  const handleTestAi = async () => {
    setTesting(true);
    setAiTest(null);
    try {
      const res = await api.testAiConnection();
      setAiTest(res);
    } catch (err) {
      setAiTest({
        ok: false,
        configured: aiStatus?.configured ?? false,
        model: aiStatus?.model ?? 'desconhecido',
        message: err instanceof Error ? err.message : 'Falha ao contactar o servidor.',
      });
    } finally {
      setTesting(false);
    }
  };

  const handleDownloadBackup = () => {
    const json = onExportJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const dateStamp = new Date().toISOString().slice(0, 10);
    a.href = url;
    a.download = `veredito-backup-${dateStamp}.json`;
    a.click();
    URL.revokeObjectURL(url);
    setFeedback('Backup JSON transferido.');
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const result = onImportJson(text);
    setFeedback(result.message);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <div className="editorial-card animate-gentle w-full max-w-md rounded-2xl p-6">
        <div className="mb-5 flex items-center justify-between">
          <h2 id="settings-title" className="font-editorial text-2xl font-medium">
            Definições
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar definições"
            className="rounded-full p-1.5 text-[var(--text-muted)] transition-colors hover:bg-[var(--bg-subtle)] hover:text-[var(--text-main)] cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-5">
          {/* Conta autenticada */}
          <section className="flex items-center justify-between gap-3 rounded-xl border border-[var(--border-subtle)] p-4">
            <div className="min-w-0">
              <p className="text-xs text-[var(--text-muted)]">Sessão iniciada como</p>
              <p className="truncate text-sm font-medium">{userEmail}</p>
            </div>
            <button
              type="button"
              onClick={() => {
                onClose();
                onLogout();
              }}
              className="btn-tactile inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-medium hover:border-red-400 hover:text-red-600 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
              Sair
            </button>
          </section>

          {/* Aparência */}
          <section className="flex items-center justify-between rounded-xl border border-[var(--border-subtle)] p-4">
            <div>
              <p className="text-sm font-medium">Aspeto visual</p>
              <p className="text-xs text-[var(--text-muted)]">
                {darkMode ? 'Modo escuro suave ativo' : 'Modo claro papel editorial'}
              </p>
            </div>
            <button
              type="button"
              onClick={onToggleDarkMode}
              className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-[var(--accent-primary)] cursor-pointer"
            >
              {darkMode ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
              {darkMode ? 'Modo Claro' : 'Modo Escuro'}
            </button>
          </section>

          {/* Estado da IA */}
          <section className="rounded-xl border border-[var(--border-subtle)] p-4 space-y-3">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm font-medium flex items-center gap-1.5">
                  {aiStatus?.configured ? (
                    <Sparkles className="h-4 w-4 text-[var(--accent-secondary)]" />
                  ) : (
                    <Cpu className="h-4 w-4 text-[var(--text-muted)]" />
                  )}
                  Estado da Inteligência Artificial
                </p>
                <p className="mt-0.5 text-xs text-[var(--text-muted)]">
                  Modelo ativo:{' '}
                  <code className="rounded bg-[var(--bg-subtle)] px-1.5 py-0.5">
                    {aiStatus?.model ?? 'a verificar…'}
                  </code>
                </p>
                {aiStatus?.flashModels && aiStatus.flashModels.length > 1 && (
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Retry automático Flash: {aiStatus.flashModels.join(' → ')}
                  </p>
                )}
                {aiStatus && !aiStatus.configured && (
                  <p className="mt-1 text-[11px] text-[var(--text-muted)]">
                    Para usar Gemini real, cria <code>veredito/.env</code> com <code>GEMINI_API_KEY</code> e reinicia o servidor.
                  </p>
                )}
              </div>
              <span
                className="rounded-full px-2.5 py-0.5 text-[11px] font-medium"
                style={{
                  backgroundColor: aiStatus?.configured
                    ? 'var(--accent-secondary-soft)'
                    : 'var(--bg-subtle)',
                  color: aiStatus?.configured ? 'var(--accent-secondary)' : 'var(--text-muted)',
                }}
              >
                {aiStatus?.configured ? 'Chave detetada' : 'Fallback local'}
              </span>
            </div>

            <button
              type="button"
              onClick={handleTestAi}
              disabled={testing}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium transition-colors hover:border-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${testing ? 'animate-spin' : ''}`} />
              {testing ? 'A validar ligação…' : 'Testar ligação à API Gemini'}
            </button>

            {aiTest && (
              <div
                className="rounded-lg p-2.5 text-xs leading-relaxed"
                style={{
                  backgroundColor: aiTest.ok ? 'var(--accent-secondary-soft)' : 'var(--bg-subtle)',
                  color: aiTest.ok ? 'var(--accent-secondary)' : 'var(--text-muted)',
                }}
              >
                <p className="font-medium flex items-center gap-1.5">
                  {aiTest.ok && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                  {aiTest.message}
                  {typeof aiTest.latencyMs === 'number' && ` (${aiTest.latencyMs} ms)`}
                </p>
              </div>
            )}
          </section>

          {/* Backup JSON */}
          <section className="rounded-xl border border-[var(--border-subtle)] p-4 space-y-3">
            <div>
              <p className="text-sm font-medium">Dados locais (Backup JSON)</p>
              <p className="text-xs text-[var(--text-muted)]">
                Tudo fica guardado apenas no teu navegador. Podes exportar ou restaurar a qualquer momento.
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={handleDownloadBackup}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium transition-colors hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium transition-colors hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                Importar JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileChange}
                className="hidden"
              />
            </div>

            {feedback && (
              <p className="text-xs text-[var(--accent-secondary)]">{feedback}</p>
            )}
          </section>

          {/* Tour e Exemplos */}
          <section className="space-y-3 pt-1 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => {
                onClose();
                onOpenTour();
              }}
              className="btn-tactile inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3 py-2 text-xs font-medium transition-colors hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <Compass className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
              Ver tour guiado novamente
            </button>

            <div className="flex flex-wrap items-center justify-between gap-2">
              {hasAnyData ? (
                <button
                  type="button"
                  onClick={() => {
                    onClearExamples();
                    setFeedback('Espaço limpo. Podes começar de raiz.');
                  }}
                  className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] underline-offset-4 hover:text-[var(--text-main)] hover:underline cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Limpar dados e começar de raiz
                </button>
              ) : (
                <span className="text-xs text-[var(--text-muted)]">Espaço vazio</span>
              )}
              <button
                type="button"
                onClick={() => {
                  onRestoreExamples();
                  setFeedback('Exemplos de Mestrado em Direito carregados.');
                }}
                className="text-xs text-[var(--accent-primary)] underline-offset-4 hover:underline cursor-pointer"
              >
                Carregar exemplos opcionais
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
