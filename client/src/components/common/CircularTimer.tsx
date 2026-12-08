import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import type { EffortMinutes } from '../../types/veredito';
import { playGentleChime } from './CelebrationBurst';

interface CircularTimerProps {
  defaultMinutes: EffortMinutes;
  taskKey: string;
}

const PRESET_DURATIONS: EffortMinutes[] = [10, 25, 45];
const DEFAULT_DOC_TITLE = 'Veredito — Decisões calmas para o Mestrado em Direito';

export function CircularTimer({ defaultMinutes, taskKey }: CircularTimerProps) {
  const [selectedMinutes, setSelectedMinutes] = useState<EffortMinutes>(defaultMinutes);
  const [secondsLeft, setSecondsLeft] = useState<number>(defaultMinutes * 60);
  const [isRunning, setIsRunning] = useState<boolean>(false);

  // Reinicia com serenidade quando muda a tarefa em foco
  useEffect(() => {
    setSelectedMinutes(defaultMinutes);
    setSecondsLeft(defaultMinutes * 60);
    setIsRunning(false);
  }, [defaultMinutes, taskKey]);

  useEffect(() => {
    if (!isRunning) return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setIsRunning(false);
          playGentleChime();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isRunning]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  // Atualiza o título do separador enquanto o temporizador corre
  useEffect(() => {
    if (isRunning) {
      document.title = `${formatted} · Veredito`;
    } else {
      document.title = DEFAULT_DOC_TITLE;
    }
    return () => {
      document.title = DEFAULT_DOC_TITLE;
    };
  }, [isRunning, formatted]);

  // Atalho de teclado: Espaço inicia/pausa quando não se está a escrever
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code !== 'Space' || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (tag === 'input' || tag === 'textarea' || tag === 'select' || tag === 'button' || target?.isContentEditable) {
        return;
      }
      e.preventDefault();
      setSecondsLeft((prev) => (prev === 0 ? selectedMinutes * 60 : prev));
      setIsRunning((v) => !v);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [selectedMinutes]);

  const totalSeconds = selectedMinutes * 60;
  const progress = totalSeconds > 0 ? (totalSeconds - secondsLeft) / totalSeconds : 0;
  const radius = 58;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progress);

  const handleSelectDuration = (m: EffortMinutes) => {
    setSelectedMinutes(m);
    setSecondsLeft(m * 60);
    setIsRunning(false);
  };

  const handleReset = () => {
    setIsRunning(false);
    setSecondsLeft(selectedMinutes * 60);
  };

  return (
    <div className="flex flex-col items-center gap-4">
      <div className="relative flex h-36 w-36 items-center justify-center">
        <svg className="h-36 w-36 -rotate-90" viewBox="0 0 136 136" aria-hidden="true">
          <circle
            cx="68"
            cy="68"
            r={radius}
            fill="none"
            stroke="var(--border-subtle)"
            strokeWidth="5"
          />
          <circle
            cx="68"
            cy="68"
            r={radius}
            fill="none"
            stroke="var(--accent-secondary)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            className="transition-[stroke-dashoffset] duration-700 ease-out"
          />
        </svg>
        <div className="absolute flex flex-col items-center">
          <span className="font-editorial text-3xl font-medium tracking-tight tabular-nums">
            {formatted}
          </span>
          <span className="text-[11px] uppercase tracking-wider text-[var(--text-muted)]">
            {secondsLeft === 0 ? 'Concluído' : isRunning ? 'Em curso' : 'Pronto'}
          </span>
        </div>
      </div>

      {/* Seletor 10m / 25m / 45m */}
      <div className="flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
        {PRESET_DURATIONS.map((m) => {
          const active = selectedMinutes === m;
          return (
            <button
              key={m}
              type="button"
              onClick={() => handleSelectDuration(m)}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs'
                  : 'text-[var(--text-muted)] hover:text-[var(--text-main)]'
              }`}
            >
              {m}m
            </button>
          );
        })}
      </div>

      {/* Controlos do temporizador */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => {
            if (secondsLeft === 0) {
              setSecondsLeft(selectedMinutes * 60);
            }
            setIsRunning((v) => !v);
          }}
          className="btn-tactile inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-primary-text)',
          }}
        >
          {isRunning ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}
          {isRunning ? 'Pausar' : secondsLeft === 0 ? 'Recomeçar' : 'Iniciar'}
        </button>
        <button
          type="button"
          onClick={handleReset}
          aria-label="Reiniciar temporizador"
          className="btn-tactile inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
          title="Reiniciar tempo"
        >
          <RotateCcw className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}
