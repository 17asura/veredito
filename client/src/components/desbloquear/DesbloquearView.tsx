import { useState, type FormEvent } from 'react';
import { ArrowRight, FileText, Loader2, Sparkles, Trash2 } from 'lucide-react';
import { api } from '../../services/api';
import type { AiSource, EnergyLevel } from '../../types/veredito';
import { AiSourceBadge } from '../common/AiSourceBadge';
import { playGentleChime } from '../common/CelebrationBurst';
import { DocumentAnalyzerCard } from '../common/DocumentAnalyzerCard';

interface DesbloquearViewProps {
  onSendToAgora: (
    taskTitle: string,
    steps: Array<{ title: string; minutes: number }>,
  ) => void;
  onSendDocStepToAgora: (stepTitle: string) => void;
  onSendDocTopicToTemas: (topicTitle: string, summary: string) => void;
  onCelebrate: (label?: string) => void;
}

const LAW_CHIPS = [
  'Escolher tema de dissertação',
  'Pesquisa de jurisprudência (DGSI/TJUE)',
  'Estruturar índice do trabalho',
  'Escrever introdução sem bloquear',
  'Rever notas de rodapé e bibliografia',
];

const ENERGY_OPTIONS: Array<{ value: EnergyLevel; label: string }> = [
  { value: 'baixa', label: 'Baixa' },
  { value: 'media', label: 'Média' },
  { value: 'alta', label: 'Alta' },
];

interface EditableStep {
  id: string;
  title: string;
  minutes: number;
}

export function DesbloquearView({
  onSendToAgora,
  onSendDocStepToAgora,
  onSendDocTopicToTemas,
  onCelebrate,
}: DesbloquearViewProps) {
  const [subMode, setSubMode] = useState<'task' | 'doc'>('task');
  const [taskInput, setTaskInput] = useState('');
  const [energy, setEnergy] = useState<EnergyLevel>('baixa');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [resultTitle, setResultTitle] = useState('');
  const [encouragement, setEncouragement] = useState('');
  const [source, setSource] = useState<AiSource>('fallback');
  const [modelUsed, setModelUsed] = useState<string | undefined>(undefined);
  const [steps, setSteps] = useState<EditableStep[]>([]);

  const runBreakdown = async (title: string) => {
    const clean = title.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await api.breakdownTask({
        taskTitle: clean,
        energy,
      });
      setResultTitle(clean);
      setEncouragement(res.encouragement);
      setSource(res.source);
      setModelUsed(res.modelUsed);
      setSteps(
        res.steps.map((s, idx) => ({
          id: `edit-step-${idx}-${Date.now()}`,
          title: s.title,
          minutes: s.minutes,
        })),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível partir a tarefa.');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runBreakdown(taskInput);
  };

  const handleChipClick = (chip: string) => {
    setTaskInput(chip);
    runBreakdown(chip);
  };

  const updateStepTitle = (id: string, title: string) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, title } : s)));
  };

  const updateStepMinutes = (id: string, minutes: number) => {
    const safe = Number.isFinite(minutes) ? Math.max(1, Math.min(30, minutes)) : 5;
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, minutes: safe } : s)));
  };

  const removeStep = (id: string) => {
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      {/* Alternância limpa entre Descrever tarefa e Analisar documento */}
      <div className="flex justify-center">
        <div className="inline-flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
          <button
            type="button"
            onClick={() => setSubMode('task')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              subMode === 'task'
                ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <Sparkles className="h-3.5 w-3.5" />
            Partir tarefa
          </button>
          <button
            type="button"
            onClick={() => setSubMode('doc')}
            className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              subMode === 'doc'
                ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs'
                : 'text-[var(--text-muted)]'
            }`}
          >
            <FileText className="h-3.5 w-3.5" />
            Analisar documento (.md)
          </button>
        </div>
      </div>

      {subMode === 'doc' ? (
        <DocumentAnalyzerCard
          defaultGoal="tarefa"
          onSendStepToAgora={onSendDocStepToAgora}
          onSendTopicToTemas={onSendDocTopicToTemas}
          onCelebrate={onCelebrate}
        />
      ) : (
        <>
          <form onSubmit={handleSubmit} className="editorial-card animate-gentle rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-[var(--text-muted)]">
            Quebra de Inércia
          </p>
          <h1 className="font-editorial mt-1 text-2xl font-medium sm:text-3xl">
            O que estás a adiar ou te parece demasiado grande?
          </h1>
        </div>

        <input
          type="text"
          value={taskInput}
          onChange={(e) => setTaskInput(e.target.value)}
          placeholder="Escreve aqui a tarefa ou escolhe um atalho abaixo…"
          className="w-full rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3 text-sm outline-none focus:border-[var(--accent-primary)]"
        />

        {/* Atalhos rápidos de Mestrado em Direito */}
        <div className="space-y-2">
          <span className="block text-xs font-medium text-[var(--text-muted)]">
            Atalhos de Mestrado em Direito
          </span>
          <div className="flex flex-wrap gap-2">
            {LAW_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                disabled={loading}
                onClick={() => handleChipClick(chip)}
                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-main)] transition-colors hover:border-[var(--accent-primary)] disabled:opacity-50 cursor-pointer"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex items-center gap-2">
            <span className="text-xs text-[var(--text-muted)]">Energia:</span>
            <div className="flex gap-1">
              {ENERGY_OPTIONS.map((opt) => {
                const selected = energy === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setEnergy(opt.value)}
                    className="rounded-full border px-3 py-1 text-xs font-medium transition-colors cursor-pointer"
                    style={{
                      borderColor: selected ? 'var(--accent-primary)' : 'var(--border-subtle)',
                      backgroundColor: selected ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                      color: selected ? 'var(--accent-primary-text)' : 'var(--text-main)',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || taskInput.trim().length < 2}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-opacity disabled:opacity-50 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
            }}
          >
            {loading ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4" />
            )}
            {loading ? 'A partir em micro-passos…' : 'Desbloquear tarefa'}
          </button>
        </div>

        {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}
      </form>

      {/* Resultado editável */}
      {steps.length > 0 && (
        <div className="editorial-card animate-gentle rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Micro-passos editáveis
            </span>
            <AiSourceBadge source={source} modelUsed={modelUsed} />
          </div>

          {encouragement && (
            <p className="font-editorial text-lg leading-snug text-[var(--text-main)]">
              {encouragement}
            </p>
          )}

          <ol className="space-y-2.5">
            {steps.map((step, idx) => (
              <li
                key={step.id}
                style={{ animationDelay: `${idx * 75}ms` }}
                className="animate-step-cascade flex items-center gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3"
              >
                <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-muted)]">
                  {idx + 1}
                </span>
                <input
                  type="text"
                  value={step.title}
                  onChange={(e) => updateStepTitle(step.id, e.target.value)}
                  aria-label={`Título do passo ${idx + 1}`}
                  className="min-w-0 flex-1 bg-transparent text-sm outline-none"
                />
                <div className="flex items-center gap-1 shrink-0">
                  <input
                    type="number"
                    min={1}
                    max={30}
                    value={step.minutes}
                    onChange={(e) => updateStepMinutes(step.id, Number(e.target.value))}
                    aria-label={`Minutos do passo ${idx + 1}`}
                    className="w-12 rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-card)] px-1.5 py-1 text-center text-xs tabular-nums outline-none"
                  />
                  <span className="text-xs text-[var(--text-muted)]">m</span>
                </div>
                {steps.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeStep(step.id)}
                    aria-label={`Remover passo ${idx + 1}`}
                    className="rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                )}
              </li>
            ))}
          </ol>

          <div className="flex justify-center pt-1">
            <button
              type="button"
              onClick={() => {
                playGentleChime();
                onCelebrate('Pronto no Modo Agora!');
                onSendToAgora(
                  resultTitle || taskInput.trim(),
                  steps
                    .filter((s) => s.title.trim().length > 0)
                    .map((s) => ({ title: s.title.trim(), minutes: s.minutes })),
                );
              }}
              className="btn-tactile inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-secondary)',
                color: '#FFFFFF',
              }}
            >
              Enviar tudo para o Modo Agora
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
        </>
      )}
    </div>
  );
}
