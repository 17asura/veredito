import { useState } from 'react';
import { Loader2, Sparkles, X } from 'lucide-react';
import type { EnergyLevel } from '../../types/veredito';

interface PickNextPopoverProps {
  onConfirm: (energy: EnergyLevel, availableMinutes: number) => Promise<void>;
  onCancel: () => void;
  loading: boolean;
}

const ENERGY_OPTIONS: Array<{ value: EnergyLevel; label: string }> = [
  { value: 'baixa', label: 'Baixa' },
  { value: 'media', label: 'Média' },
  { value: 'alta', label: 'Alta' },
];

const TIME_OPTIONS = [15, 30, 60];

export function PickNextPopover({ onConfirm, onCancel, loading }: PickNextPopoverProps) {
  const [energy, setEnergy] = useState<EnergyLevel>('media');
  const [minutes, setMinutes] = useState<number>(30);

  return (
    <div className="editorial-card animate-gentle mt-4 rounded-2xl p-5">
      <div className="mb-4 flex items-center justify-between">
        <p className="font-editorial text-lg font-medium">
          Como está a tua energia e quanto tempo tens?
        </p>
        <button
          type="button"
          onClick={onCancel}
          aria-label="Fechar seletor"
          className="rounded-full p-1 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] cursor-pointer"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Energia atual
          </span>
          <div className="flex gap-1.5">
            {ENERGY_OPTIONS.map((opt) => {
              const selected = energy === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setEnergy(opt.value)}
                  className="flex-1 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer"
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

        <div>
          <span className="mb-2 block text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
            Tempo livre
          </span>
          <div className="flex gap-1.5">
            {TIME_OPTIONS.map((m) => {
              const selected = minutes === m;
              return (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMinutes(m)}
                  className="flex-1 rounded-xl border px-3 py-2 text-xs font-medium transition-colors cursor-pointer"
                  style={{
                    borderColor: selected ? 'var(--accent-primary)' : 'var(--border-subtle)',
                    backgroundColor: selected ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                    color: selected ? 'var(--accent-primary-text)' : 'var(--text-main)',
                  }}
                >
                  {m}m
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="mt-4 flex justify-end">
        <button
          type="button"
          disabled={loading}
          onClick={() => onConfirm(energy, minutes)}
          className="inline-flex items-center gap-2 rounded-full px-5 py-2 text-sm font-medium transition-opacity disabled:opacity-60 cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-secondary)',
            color: '#FFFFFF',
          }}
        >
          {loading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4" />
          )}
          {loading ? 'A escolher…' : 'Decidir a próxima tarefa'}
        </button>
      </div>
    </div>
  );
}
