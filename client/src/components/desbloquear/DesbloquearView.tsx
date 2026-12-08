import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  Loader2,
  Plus,
  RefreshCw,
  Sparkles,
  Trash2,
} from 'lucide-react';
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

function AutoResizeTextarea({
  value,
  onChange,
  ariaLabel,
  placeholder,
}: {
  value: string;
  onChange: (nextValue: string) => void;
  ariaLabel: string;
  placeholder?: string;
}) {
  const ref = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight}px`;
  }, [value]);

  return (
    <textarea
      ref={ref}
      rows={1}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={ariaLabel}
      placeholder={placeholder}
      className="min-w-0 flex-1 resize-none overflow-hidden bg-transparent text-sm leading-relaxed outline-none"
    />
  );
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
  const [reviewing, setReviewing] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [resultTitle, setResultTitle] = useState('');
  const [encouragement, setEncouragement] = useState('');
  const [reviewNote, setReviewNote] = useState<string | null>(null);
  const [hasEdits, setHasEdits] = useState(false);
  const [source, setSource] = useState<AiSource>('fallback');
  const [modelUsed, setModelUsed] = useState<string | undefined>(undefined);
  const [steps, setSteps] = useState<EditableStep[]>([]);

  const runBreakdown = async (title: string, avoidPrevious = false) => {
    const clean = title.trim();
    if (!clean) return;
    setLoading(true);
    setErrorMsg(null);
    setReviewNote(null);
    setHasEdits(false);
    try {
      const res = await api.breakdownTask({
        taskTitle: clean,
        energy,
        previousSteps: avoidPrevious ? steps.map((s) => s.title) : undefined,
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
    setHasEdits(true);
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, title } : s)));
  };

  const updateStepMinutes = (id: string, minutes: number) => {
    setHasEdits(true);
    const safe = Number.isFinite(minutes) ? Math.max(1, Math.min(30, minutes)) : 5;
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, minutes: safe } : s)));
  };

  const removeStep = (id: string) => {
    setHasEdits(true);
    setSteps((prev) => prev.filter((s) => s.id !== id));
  };

  const addCustomStep = () => {
    if (steps.length >= 8) return;
    setHasEdits(true);
    setSteps((prev) => [
      ...prev,
      {
        id: `custom-step-${Date.now()}`,
        title: 'Novo micro-passo concreto',
        minutes: 5,
      },
    ]);
  };

  const handleReviewWithAi = async () => {
    const validSteps = steps
      .map((s) => ({ title: s.title.trim(), minutes: s.minutes }))
      .filter((s) => s.title.length >= 2);
    if (validSteps.length === 0) return;

    setReviewing(true);
    setErrorMsg(null);
    try {
      const res = await api.reviewSteps({
        taskTitle: resultTitle || taskInput.trim() || 'Tarefa de Mestrado',
        steps: validSteps,
        energy,
      });
      setSteps(
        res.steps.map((s, idx) => ({
          id: `reviewed-step-${idx}-${Date.now()}`,
          title: s.title,
          minutes: s.minutes,
        })),
      );
      setReviewNote(res.reviewNote);
      setSource(res.source);
      setModelUsed(res.modelUsed);
      setHasEdits(false);
      playGentleChime();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível rever os passos.');
    } finally {
      setReviewing(false);
    }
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
                    className="btn-tactile rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-main)] hover:border-[var(--accent-primary)] disabled:opacity-50 cursor-pointer"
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
                className="btn-tactile inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium disabled:opacity-50 cursor-pointer"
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

          {/* Resultado editável + Revisão por IA */}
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

              {reviewNote && (
                <div
                  className="animate-gentle flex items-start gap-2 rounded-2xl px-4 py-3 text-xs leading-relaxed font-medium"
                  style={{
                    backgroundColor: 'var(--accent-secondary-soft)',
                    color: 'var(--accent-secondary)',
                  }}
                >
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{reviewNote}</span>
                </div>
              )}

              <ol className="space-y-2.5">
                {steps.map((step, idx) => (
                  <li
                    key={step.id}
                    style={{ animationDelay: `${idx * 65}ms` }}
                    className="animate-step-cascade flex items-start gap-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-3.5"
                  >
                    <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[var(--bg-subtle)] text-xs font-semibold text-[var(--text-muted)]">
                      {idx + 1}
                    </span>
                    <AutoResizeTextarea
                      value={step.title}
                      onChange={(val) => updateStepTitle(step.id, val)}
                      ariaLabel={`Título do passo ${idx + 1}`}
                      placeholder="Descreve o micro-passo…"
                    />
                    <div className="flex items-center gap-1 shrink-0 pt-0.5">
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
                        className="mt-0.5 rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </li>
                ))}
              </ol>

              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  {steps.length < 8 && (
                    <button
                      type="button"
                      onClick={addCustomStep}
                      className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--text-main)] cursor-pointer"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      Adicionar passo
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={loading}
                    onClick={() => runBreakdown(resultTitle || taskInput.trim(), true)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--text-main)] disabled:opacity-50 cursor-pointer"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    {loading ? 'A gerar alternativa…' : 'Gerar outros passos'}
                  </button>
                </div>

                {hasEdits && (
                  <span className="text-[11px] text-[var(--text-muted)]">
                    Passos editados — podes pedir revisão antes de avançar
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  disabled={reviewing}
                  onClick={handleReviewWithAi}
                  className="btn-tactile inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-5 py-2.5 text-xs font-medium hover:border-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
                >
                  {reviewing ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <RefreshCw className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                  )}
                  {reviewing ? 'A rever passos…' : 'Rever passos com IA'}
                </button>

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
                  className="btn-tactile inline-flex items-center gap-2 rounded-full px-6 py-2.5 text-sm font-medium cursor-pointer"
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
