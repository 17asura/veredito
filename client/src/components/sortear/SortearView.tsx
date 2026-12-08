import { useEffect, useState, type FormEvent } from 'react';
import { ArrowRight, CheckCircle2, Coins, Frown, Plus, Smile, Trash2 } from 'lucide-react';
import type { RouletteOption } from '../../types/veredito';
import { playGentleChime } from '../common/CelebrationBurst';

interface SortearViewProps {
  options: RouletteOption[];
  onAddOption: (label: string) => void;
  onRemoveOption: (id: string) => void;
  onReplaceOptions: (labels: string[]) => void;
  onSendToAgora: (label: string) => void;
  onCelebrate: (label?: string) => void;
}

const PRESETS: Record<string, string[]> = {
  'Ordem de leitura': [
    'Começar pela doutrina nacional (manual de referência)',
    'Começar por 2 sumários na DGSI para sentir o problema prático',
    'Fazer primeiro o esquema provisório de 3 pontos',
  ],
  'Pausa rápida': [
    'Beber água e esticar as costas durante 5 minutos',
    'Dar uma volta curta ao quarteirão sem telemóvel',
    'Fazer chá e regressar apenas para 10 minutos leves',
  ],
};

export function SortearView({
  options,
  onAddOption,
  onRemoveOption,
  onReplaceOptions,
  onSendToAgora,
  onCelebrate,
}: SortearViewProps) {
  const [input, setInput] = useState('');
  const [spinning, setSpinning] = useState(false);
  const [shufflePreview, setShufflePreview] = useState<string>('');
  const [picked, setPicked] = useState<RouletteOption | null>(null);
  const [reliefClosed, setReliefClosed] = useState<string | null>(null);

  useEffect(() => {
    if (!spinning || options.length === 0) return;
    let idx = 0;
    setShufflePreview(options[0].label);
    const interval = window.setInterval(() => {
      idx = (idx + 1) % options.length;
      setShufflePreview(options[idx].label);
    }, 90);
    return () => window.clearInterval(interval);
  }, [spinning, options]);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onAddOption(input);
    setInput('');
    setReliefClosed(null);
  };

  const drawFromPool = (pool: RouletteOption[]) => {
    if (pool.length === 0) {
      setPicked(null);
      return;
    }
    setSpinning(true);
    setReliefClosed(null);
    window.setTimeout(() => {
      const chosen = pool[Math.floor(Math.random() * pool.length)];
      setPicked(chosen);
      setSpinning(false);
    }, 550);
  };

  const handleRelief = () => {
    if (!picked) return;
    playGentleChime();
    onCelebrate('Decisão tomada!');
    setReliefClosed(picked.label);
    setPicked(null);
  };

  const handleDisappointment = () => {
    if (!picked) return;
    const rejectedId = picked.id;
    const remaining = options.filter((o) => o.id !== rejectedId);
    onRemoveOption(rejectedId);
    if (remaining.length > 0) {
      drawFromPool(remaining);
    } else {
      setPicked(null);
    }
  };

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <div className="editorial-card animate-gentle rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-[var(--text-muted)]">
            Decisões de Baixo Impacto
          </p>
          <h1 className="font-editorial mt-1 text-2xl font-medium sm:text-3xl">
            Moeda ao ar com Teste do Alívio
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
            Quando todas as opções são aceitáveis, deixa a sorte decidir — e repara no que sentes ao ver o resultado.
          </p>
        </div>

        {/* Presets */}
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="text-xs text-[var(--text-muted)]">Presets:</span>
          {Object.entries(PRESETS).map(([name, items]) => (
            <button
              key={name}
              type="button"
              onClick={() => {
                onReplaceOptions(items);
                setPicked(null);
                setReliefClosed(null);
              }}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-3.5 py-1 text-xs font-medium hover:border-[var(--accent-primary)] cursor-pointer"
            >
              {name}
            </button>
          ))}
        </div>

        {/* Input rápido */}
        <form onSubmit={handleAdd} className="flex gap-2">
          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Adicionar opção rápida…"
            className="min-w-0 flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-2 text-sm outline-none focus:border-[var(--accent-primary)]"
          />
          <button
            type="submit"
            disabled={!input.trim()}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-medium hover:border-[var(--accent-primary)] disabled:opacity-40 cursor-pointer"
          >
            <Plus className="h-3.5 w-3.5" />
            Adicionar
          </button>
        </form>

        {/* Lista atual */}
        {options.length > 0 && (
          <ul className="space-y-2">
            {options.map((opt) => (
              <li
                key={opt.id}
                className="flex items-center justify-between gap-2 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-2.5 text-sm"
              >
                <span>{opt.label}</span>
                <button
                  type="button"
                  onClick={() => {
                    onRemoveOption(opt.id);
                    if (picked?.id === opt.id) setPicked(null);
                  }}
                  aria-label="Remover opção"
                  className="rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600 cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </li>
            ))}
          </ul>
        )}

        {/* Botão Decidir por mim */}
        <div className="flex justify-center pt-1">
          <button
            type="button"
            disabled={spinning || options.length < 2}
            onClick={() => drawFromPool(options)}
            className="btn-tactile inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium disabled:opacity-45 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
            }}
          >
            <Coins className={`h-4 w-4 ${spinning ? 'animate-coin-flip' : ''}`} />
            {spinning
              ? 'A lançar a moeda…'
              : options.length < 2
                ? 'Adiciona pelo menos 2 opções'
                : 'Decidir por mim'}
          </button>
        </div>
      </div>

      {spinning && shufflePreview && (
        <div className="editorial-card animate-gentle rounded-3xl p-6 text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-[var(--text-muted)]">
            A sortear…
          </p>
          <p className="font-editorial mt-2 text-xl font-medium opacity-75">{shufflePreview}</p>
        </div>
      )}

      {/* Resultado & Teste do Alívio */}
      {picked && !spinning && (
        <div className="editorial-card animate-spring-pop rounded-3xl p-6 text-center sm:p-8 space-y-5">
          <p className="text-xs font-medium uppercase tracking-widest text-[var(--text-muted)]">
            Resultado do sorteio
          </p>
          <h2 className="font-editorial text-2xl font-medium sm:text-3xl">{picked.label}</h2>
          <p className="text-xs text-[var(--text-muted)]">
            Como reagiste ao ver esta opção?
          </p>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleRelief}
              className="inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-secondary)',
                color: '#FFFFFF',
              }}
            >
              <Smile className="h-4 w-4" />
              Sinto alívio — vou avançar
            </button>

            <button
              type="button"
              onClick={handleDisappointment}
              className="editorial-card inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <Frown className="h-4 w-4 text-[var(--text-muted)]" />
              Senti desilusão
            </button>
          </div>
        </div>
      )}

      {/* Decisão fechada com alívio */}
      {reliefClosed && (
        <div
          className="animate-gentle flex flex-col items-center gap-3 rounded-2xl border border-[var(--border-subtle)] p-5 text-center"
          style={{ backgroundColor: 'var(--accent-secondary-soft)' }}
        >
          <p
            className="flex items-center gap-2 text-sm font-medium"
            style={{ color: 'var(--accent-secondary)' }}
          >
            <CheckCircle2 className="h-4 w-4" />
            Decisão tomada: {reliefClosed}
          </p>
          <button
            type="button"
            onClick={() => onSendToAgora(reliefClosed)}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--bg-card)] px-4 py-1.5 text-xs font-medium text-[var(--text-main)] border border-[var(--border-subtle)] hover:border-[var(--accent-primary)] cursor-pointer"
          >
            Colocar no Modo Agora
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
