import { useState } from 'react';
import {
  Check,
  CheckCircle2,
  Compass,
  LifeBuoy,
  Loader2,
  Sparkles,
} from 'lucide-react';
import { api } from '../../services/api';
import type { AiSource, EffortMinutes, EnergyLevel, TaskItem } from '../../types/veredito';
import { AiSourceBadge } from '../common/AiSourceBadge';
import { playGentleChime } from '../common/CelebrationBurst';
import { CircularTimer } from '../common/CircularTimer';
import { PickNextPopover } from './PickNextPopover';
import { QueueDrawer } from './QueueDrawer';

interface AgoraViewProps {
  tasks: TaskItem[];
  activeTask: TaskItem | null;
  onAddTask: (input: { title: string; effortMinutes: EffortMinutes; deadline?: string }) => void;
  onSelectTask: (taskId: string) => void;
  onMoveTask: (taskId: string, direction: 'up' | 'down') => void;
  onDeleteTask: (taskId: string) => void;
  onSetTaskSteps: (taskId: string, steps: Array<{ title: string; minutes: number }>) => void;
  onCompleteStep: (taskId: string) => { allDone: boolean };
  onCompleteTask: (taskId: string) => void;
  onGoToDesbloquear: () => void;
  onCelebrate: (label?: string) => void;
}

export function AgoraView({
  tasks,
  activeTask,
  onAddTask,
  onSelectTask,
  onMoveTask,
  onDeleteTask,
  onSetTaskSteps,
  onCompleteStep,
  onCompleteTask,
  onGoToDesbloquear,
  onCelebrate,
}: AgoraViewProps) {
  const [breakingDown, setBreakingDown] = useState(false);
  const [showPickNext, setShowPickNext] = useState(false);
  const [pickingNext, setPickingNext] = useState(false);
  const [lastPickParams, setLastPickParams] = useState<{
    energy: EnergyLevel;
    availableMinutes: number;
  } | null>(null);
  const [showPickDisagree, setShowPickDisagree] = useState(false);
  const [pickDisagreeText, setPickDisagreeText] = useState('');
  const [aiNote, setAiNote] = useState<{
    text: string;
    source: AiSource;
    modelUsed?: string;
    kind?: 'pick' | 'breakdown';
  } | null>(null);
  const [calmFeedback, setCalmFeedback] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const steps = activeTask?.steps ?? [];
  const hasSteps = steps.length > 0;
  const currentStepIndex = steps.findIndex((s) => !s.done);
  const currentStep = currentStepIndex >= 0 ? steps[currentStepIndex] : null;
  const completedStepsCount = steps.filter((s) => s.done).length;

  const handleCompleteMain = () => {
    if (!activeTask) return;
    setAiNote(null);
    setErrorMsg(null);
    playGentleChime();
    onCelebrate('Tarefa concluída!');
    onCompleteTask(activeTask.id);
    setCalmFeedback('Tarefa concluída. Respira fundo antes do próximo passo.');
    window.setTimeout(() => setCalmFeedback(null), 3500);
  };

  const handleCompleteCurrentStep = () => {
    if (!activeTask || !currentStep) return;
    const isLast = completedStepsCount + 1 >= steps.length;
    playGentleChime();
    onCelebrate(isLast ? 'Passos concluídos!' : 'Passo feito!');
    onCompleteStep(activeTask.id);
    if (isLast) {
      setCalmFeedback('Todos os micro-passos concluídos. Podes fechar a tarefa quando quiseres.');
      window.setTimeout(() => setCalmFeedback(null), 4000);
    }
  };

  const handleStuck = async () => {
    if (!activeTask) return;
    setBreakingDown(true);
    setErrorMsg(null);
    setAiNote(null);
    try {
      const res = await api.breakdownTask({
        taskTitle: activeTask.title,
        energy: 'baixa',
      });
      onSetTaskSteps(activeTask.id, res.steps);
      setAiNote({
        text: res.encouragement,
        source: res.source,
        modelUsed: res.modelUsed,
        kind: 'breakdown',
      });
      setShowPickDisagree(false);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível dividir a tarefa.');
    } finally {
      setBreakingDown(false);
    }
  };

  const handlePickNext = async (
    energy: EnergyLevel,
    availableMinutes: number,
    disagreement?: { rejectedTaskId: string; reason: string },
  ) => {
    if (tasks.length === 0) return;
    setPickingNext(true);
    setErrorMsg(null);
    setLastPickParams({ energy, availableMinutes });
    try {
      const res = await api.pickNextTask({
        tasks: tasks.map((t) => ({
          id: t.id,
          title: t.title,
          effortMinutes: t.effortMinutes,
          deadline: t.deadline,
        })),
        availableMinutes,
        energy,
        rejectedTaskId: disagreement?.rejectedTaskId,
        disagreementReason: disagreement?.reason,
      });
      onSelectTask(res.chosenTaskId);
      setAiNote({
        text: res.reason,
        source: res.source,
        modelUsed: res.modelUsed,
        kind: 'pick',
      });
      setShowPickNext(false);
      setShowPickDisagree(false);
      setPickDisagreeText('');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível escolher a próxima tarefa.');
    } finally {
      setPickingNext(false);
    }
  };

  return (
    <div className="mx-auto max-w-2xl">
      <QueueDrawer
        tasks={tasks}
        activeTaskId={activeTask?.id ?? null}
        onAddTask={onAddTask}
        onSelectTask={(id) => {
          setAiNote(null);
          onSelectTask(id);
        }}
        onMoveTask={onMoveTask}
        onDeleteTask={onDeleteTask}
      />

      {calmFeedback && (
        <div
          className="animate-gentle mb-4 flex items-center justify-center gap-2 rounded-xl px-4 py-2.5 text-sm font-medium"
          style={{
            backgroundColor: 'var(--accent-secondary-soft)',
            color: 'var(--accent-secondary)',
          }}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{calmFeedback}</span>
        </div>
      )}

      {errorMsg && (
        <div className="mb-4 rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-sm text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
          {errorMsg}
        </div>
      )}

      {!activeTask ? (
        <div className="editorial-card animate-gentle rounded-3xl p-8 text-center sm:p-10">
          <p className="text-xs font-medium uppercase tracking-widest text-[var(--text-muted)]">
            Foco Atual
          </p>
          <h1 className="font-editorial mt-2 text-2xl font-medium sm:text-3xl">
            Sem tarefas pendentes neste momento
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-[var(--text-muted)]">
            Abre a fila acima para adicionar uma tarefa simples ou usa o módulo Desbloquear para transformar um objetivo grande num passo de 2 minutos.
          </p>
          <div className="mt-6 flex justify-center">
            <button
              type="button"
              onClick={onGoToDesbloquear}
              className="btn-tactile inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-text)',
              }}
            >
              <Sparkles className="h-4 w-4" />
              Desbloquear uma tarefa
            </button>
          </div>
        </div>
      ) : (
        <>
          {/* Cartão Único Central */}
          <div className="editorial-card animate-gentle rounded-3xl p-6 sm:p-9">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--text-muted)]">
              <span className="uppercase tracking-widest font-medium">Uma coisa de cada vez</span>
              <div className="flex items-center gap-2">
                <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-medium">
                  Esforço: {activeTask.effortMinutes}m
                </span>
                {activeTask.deadline && (
                  <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 font-medium">
                    Prazo: {activeTask.deadline}
                  </span>
                )}
              </div>
            </div>

            <h1 className="font-editorial mt-4 text-center text-2xl leading-snug font-medium sm:text-3xl">
              {activeTask.title}
            </h1>

            {/* Micro-passo atual (se existir) */}
            {hasSteps && (
              <div className="mt-6 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4">
                <div className="mb-2 flex items-center justify-between text-xs text-[var(--text-muted)]">
                  <span className="font-medium">
                    {currentStep
                      ? `Passo ${currentStepIndex + 1} de ${steps.length}`
                      : `Todos os ${steps.length} passos concluídos`}
                  </span>
                  {currentStep && <span>~{currentStep.minutes} min</span>}
                </div>

                {/* Barra de progresso subtil */}
                <div className="mb-3 h-1.5 w-full overflow-hidden rounded-full bg-[var(--border-subtle)]">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.round((completedStepsCount / steps.length) * 100)}%`,
                      backgroundColor: 'var(--accent-secondary)',
                    }}
                  />
                </div>

                {currentStep ? (
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <p className="text-sm font-medium leading-relaxed">{currentStep.title}</p>
                    <button
                      type="button"
                      onClick={handleCompleteCurrentStep}
                      className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-medium transition-colors hover:border-[var(--accent-secondary)] cursor-pointer"
                    >
                      <Check className="h-3.5 w-3.5 text-[var(--accent-secondary)]" />
                      Passo feito
                    </button>
                  </div>
                ) : (
                  <p className="text-sm text-[var(--accent-secondary)]">
                    Micro-passos concluídos. Podes marcar a tarefa como concluída abaixo.
                  </p>
                )}
              </div>
            )}

            {/* Nota de orientação IA / fallback */}
            {aiNote && (
              <div className="mt-4 flex flex-col items-center gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3 text-center">
                <AiSourceBadge source={aiNote.source} modelUsed={aiNote.modelUsed} />
                <p className="text-sm leading-relaxed text-[var(--text-muted)]">{aiNote.text}</p>

                {aiNote.kind === 'pick' && tasks.length > 1 && lastPickParams && (
                  <div className="w-full pt-1">
                    {!showPickDisagree ? (
                      <button
                        type="button"
                        onClick={() => setShowPickDisagree(true)}
                        className="text-xs text-[var(--text-muted)] underline-offset-4 hover:text-[var(--text-main)] hover:underline cursor-pointer"
                      >
                        Não concordo — escolher outra
                      </button>
                    ) : (
                      <div className="mt-2 space-y-2 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-3 text-left">
                        <p className="text-[11px] font-medium text-[var(--text-main)]">
                          Porque esta tarefa não encaixa agora?
                        </p>
                        <div className="flex flex-wrap gap-1.5">
                          {['Demasiado longa', 'Sem energia para isto', 'Outra prioridade'].map(
                            (chip) => (
                              <button
                                key={chip}
                                type="button"
                                disabled={pickingNext}
                                onClick={() =>
                                  handlePickNext(
                                    lastPickParams.energy,
                                    lastPickParams.availableMinutes,
                                    { rejectedTaskId: activeTask.id, reason: chip },
                                  )
                                }
                                className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-2.5 py-1 text-[11px] hover:border-[var(--accent-primary)] cursor-pointer"
                              >
                                {chip}
                              </button>
                            ),
                          )}
                        </div>
                        <div className="flex gap-1.5">
                          <input
                            type="text"
                            value={pickDisagreeText}
                            onChange={(e) => setPickDisagreeText(e.target.value)}
                            placeholder="Ou explica o motivo…"
                            className="min-w-0 flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 text-xs outline-none"
                          />
                          <button
                            type="button"
                            disabled={!pickDisagreeText.trim() || pickingNext}
                            onClick={() =>
                              handlePickNext(
                                lastPickParams.energy,
                                lastPickParams.availableMinutes,
                                { rejectedTaskId: activeTask.id, reason: pickDisagreeText.trim() },
                              )
                            }
                            className="rounded-full px-3 py-1 text-xs font-medium disabled:opacity-50 cursor-pointer"
                            style={{
                              backgroundColor: 'var(--accent-primary)',
                              color: 'var(--accent-primary-text)',
                            }}
                          >
                            Ajustar
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Temporizador Circular Calmo */}
            <div className="mt-7 flex justify-center">
              <CircularTimer defaultMinutes={activeTask.effortMinutes} taskKey={activeTask.id} />
            </div>
          </div>

          {/* Três Ações abaixo do cartão */}
          <div className="mt-5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <button
              type="button"
              onClick={handleCompleteMain}
              className="btn-tactile inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-secondary)',
                color: '#FFFFFF',
              }}
            >
              <CheckCircle2 className="h-4 w-4" />
              Concluído
            </button>

            <button
              type="button"
              disabled={breakingDown}
              onClick={handleStuck}
              className="editorial-card btn-tactile inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium hover:border-[var(--accent-primary)] disabled:opacity-60 cursor-pointer"
            >
              {breakingDown ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <LifeBuoy className="h-4 w-4 text-[var(--accent-primary)]" />
              )}
              {breakingDown ? 'A partir em passos…' : 'Estou bloqueada'}
            </button>

            <button
              type="button"
              disabled={tasks.length === 0}
              onClick={() => setShowPickNext((v) => !v)}
              className="editorial-card btn-tactile inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium hover:border-[var(--accent-primary)] disabled:opacity-50 cursor-pointer"
            >
              <Compass className="h-4 w-4 text-[var(--accent-primary)]" />
              Escolher por mim
            </button>
          </div>

          {showPickNext && (
            <PickNextPopover
              loading={pickingNext}
              onConfirm={handlePickNext}
              onCancel={() => setShowPickNext(false)}
            />
          )}
        </>
      )}
    </div>
  );
}
