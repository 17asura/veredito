import { useState, type FormEvent } from 'react';
import {
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import type { CompletedTaskItem, EffortMinutes, TaskItem } from '../../types/veredito';

interface QueueDrawerProps {
  tasks: TaskItem[];
  completedTasks: CompletedTaskItem[];
  activeTaskId: string | null;
  onAddTask: (input: { title: string; effortMinutes: EffortMinutes; deadline?: string }) => void;
  onSelectTask: (taskId: string) => void;
  onMoveTask: (taskId: string, direction: 'up' | 'down') => void;
  onDeleteTask: (taskId: string) => void;
  onReopenCompleted: (completedId: string) => void;
}

const EFFORT_OPTIONS: Array<{ value: EffortMinutes; label: string }> = [
  { value: 10, label: 'Leve 10m' },
  { value: 25, label: 'Médio 25m' },
  { value: 45, label: 'Profundo 45m' },
];

export function QueueDrawer({
  tasks,
  completedTasks,
  activeTaskId,
  onAddTask,
  onSelectTask,
  onMoveTask,
  onDeleteTask,
  onReopenCompleted,
}: QueueDrawerProps) {
  const [open, setOpen] = useState(false);
  const [drawerTab, setDrawerTab] = useState<'pending' | 'completed'>('pending');
  const [title, setTitle] = useState('');
  const [effort, setEffort] = useState<EffortMinutes>(25);
  const [deadline, setDeadline] = useState('');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const clean = title.trim();
    if (!clean) return;
    onAddTask({
      title: clean,
      effortMinutes: effort,
      deadline: deadline.trim() || undefined,
    });
    setTitle('');
    setDeadline('');
    setDrawerTab('pending');
  };

  return (
    <div className="mb-5">
      <div className="flex justify-center">
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          className="inline-flex items-center gap-2 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-1.5 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--text-main)] cursor-pointer"
        >
          <span>Ver fila ({tasks.length})</span>
          {open ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {open && (
        <div className="editorial-card animate-gentle mt-3 rounded-2xl p-5 space-y-5">
          <form onSubmit={handleSubmit} className="space-y-3">
            <label className="block text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
              Adicionar à caixa de entrada
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ex.: Rever acórdão do STA sobre responsabilidade civil"
              className="w-full rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-sm outline-none focus:border-[var(--accent-primary)]"
            />
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex flex-wrap gap-1.5">
                {EFFORT_OPTIONS.map((opt) => {
                  const selected = effort === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setEffort(opt.value)}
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
              <input
                type="text"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                placeholder="Prazo (opcional)"
                className="min-w-[140px] flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-1 text-xs outline-none focus:border-[var(--accent-primary)]"
              />
              <button
                type="submit"
                disabled={!title.trim()}
                className="inline-flex items-center gap-1.5 rounded-full px-4 py-1.5 text-xs font-medium disabled:opacity-50 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-text)',
                }}
              >
                <Plus className="h-3.5 w-3.5" />
                Adicionar
              </button>
            </div>
          </form>

          {/* Alternância Pendentes / Concluídas recentes */}
          {completedTasks.length > 0 && (
            <div className="flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1 w-fit">
              <button
                type="button"
                onClick={() => setDrawerTab('pending')}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  drawerTab === 'pending'
                    ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Pendentes ({tasks.length})
              </button>
              <button
                type="button"
                onClick={() => setDrawerTab('completed')}
                className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                  drawerTab === 'completed'
                    ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                Concluídas ({completedTasks.length})
              </button>
            </div>
          )}

          {drawerTab === 'completed' ? (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {completedTasks.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                >
                  <div className="min-w-0 flex-1 flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--accent-secondary)]" />
                    <div>
                      <p className="break-words text-sm leading-snug text-[var(--text-muted)] line-through">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[var(--text-muted)]">
                        {item.effortMinutes}m
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onReopenCompleted(item.id);
                      setOpen(false);
                    }}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3 py-1 text-xs font-medium hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    <RotateCcw className="h-3 w-3" />
                    Reabrir
                  </button>
                </li>
              ))}
            </ul>
          ) : tasks.length === 0 ? (
            <p className="py-2 text-center text-xs text-[var(--text-muted)]">
              A tua fila está vazia. Adiciona uma tarefa acima ou usa o separador Desbloquear.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {tasks.map((task, idx) => {
                const isActive = task.id === activeTaskId;
                return (
                  <li
                    key={task.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        onSelectTask(task.id);
                        setOpen(false);
                      }}
                      className="min-w-0 flex-1 text-left cursor-pointer group"
                    >
                      <p className="break-words text-sm font-medium leading-snug group-hover:underline">
                        {isActive && (
                          <span
                            className="mr-2 inline-block rounded-full px-2 py-0.5 text-[10px] uppercase tracking-wider"
                            style={{
                              backgroundColor: 'var(--accent-secondary-soft)',
                              color: 'var(--accent-secondary)',
                            }}
                          >
                            Em foco
                          </span>
                        )}
                        {task.title}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {task.effortMinutes}m
                        {task.deadline ? ` · Prazo: ${task.deadline}` : ''}
                        {task.steps && task.steps.length > 0
                          ? ` · ${task.steps.filter((s) => s.done).length}/${task.steps.length} passos`
                          : ''}
                      </p>
                    </button>

                    <div className="flex items-center gap-1 shrink-0">
                      <button
                        type="button"
                        onClick={() => onMoveTask(task.id, 'up')}
                        disabled={idx === 0}
                        aria-label="Subir tarefa"
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowUp className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onMoveTask(task.id, 'down')}
                        disabled={idx === tasks.length - 1}
                        aria-label="Descer tarefa"
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] disabled:opacity-30 cursor-pointer"
                      >
                        <ArrowDown className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteTask(task.id)}
                        aria-label="Apagar tarefa"
                        className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-red-600 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}
