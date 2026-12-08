import { useEffect, useState, type FormEvent } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Coins,
  Loader2,
  MessageSquare,
  Plus,
  Smile,
  Trash2,
} from 'lucide-react';
import { api } from '../../services/api';
import type { DecideOptionResponse, RouletteOption } from '../../types/veredito';
import { AiSourceBadge } from '../common/AiSourceBadge';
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

const DISAGREEMENT_CHIPS = [
  'Estou demasiado cansada para isto',
  'Parece-me demasiado longo agora',
  'Quero começar por algo mais prático',
  'Nenhuma destas faz sentido neste momento',
];

export function SortearView({
  options,
  onAddOption,
  onRemoveOption,
  onReplaceOptions,
  onSendToAgora,
  onCelebrate,
}: SortearViewProps) {
  const [input, setInput] = useState('');
  const [deciding, setDeciding] = useState(false);
  const [shufflePreview, setShufflePreview] = useState<string>('');
  const [decision, setDecision] = useState<DecideOptionResponse | null>(null);
  const [showDisagreement, setShowDisagreement] = useState(false);
  const [disagreementText, setDisagreementText] = useState('');
  const [reconciling, setReconciling] = useState(false);
  const [isReconciledConclusion, setIsReconciledConclusion] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [reliefClosed, setReliefClosed] = useState<string | null>(null);

  useEffect(() => {
    if ((!deciding && !reconciling) || options.length === 0) return;
    let idx = 0;
    setShufflePreview(options[0].label);
    const interval = window.setInterval(() => {
      idx = (idx + 1) % options.length;
      setShufflePreview(options[idx].label);
    }, 110);
    return () => window.clearInterval(interval);
  }, [deciding, reconciling, options]);

  const pickedOption = decision?.chosenOptionId
    ? options.find((o) => o.id === decision.chosenOptionId) ?? null
    : null;

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    onAddOption(input);
    setInput('');
    setReliefClosed(null);
  };

  const handleDecideForMe = async () => {
    if (options.length < 2) return;
    setDeciding(true);
    setErrorMsg(null);
    setReliefClosed(null);
    setShowDisagreement(false);
    setDisagreementText('');
    setIsReconciledConclusion(false);

    try {
      const res = await api.decideOption({
        options: options.map((o) => ({ id: o.id, label: o.label })),
      });
      setDecision(res);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível decidir agora.');
    } finally {
      setDeciding(false);
    }
  };

  const handleRelief = () => {
    const label = pickedOption?.label ?? decision?.conclusion;
    if (!label) return;
    playGentleChime();
    onCelebrate('Decisão tomada!');
    setReliefClosed(label);
    setDecision(null);
    setShowDisagreement(false);
    setIsReconciledConclusion(false);
  };

  const submitDisagreement = async (reasonInput?: string) => {
    const finalReason = (reasonInput ?? disagreementText).trim();
    if (!finalReason || !decision) return;

    setReconciling(true);
    setErrorMsg(null);
    try {
      const res = await api.decideOption({
        options: options.map((o) => ({ id: o.id, label: o.label })),
        previousOptionId: decision.chosenOptionId ?? undefined,
        disagreementReason: finalReason,
      });
      setDecision(res);
      setShowDisagreement(false);
      setDisagreementText('');
      setIsReconciledConclusion(true);
      playGentleChime();
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível reavaliar a escolha.');
    } finally {
      setReconciling(false);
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
            Decisão calma com Teste do Alívio
          </h1>
          <p className="mx-auto mt-1.5 max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
            A IA escolhe uma opção e explica o porquê em poucas linhas. Se discordares, diz-lhe o motivo para chegarem a uma conclusão.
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
                setDecision(null);
                setShowDisagreement(false);
                setIsReconciledConclusion(false);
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
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] px-4 py-2 text-xs font-medium hover:border-[var(--accent-primary)] disabled:opacity-40 cursor-pointer"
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
                <span className="break-words">{opt.label}</span>
                <button
                  type="button"
                  onClick={() => {
                    onRemoveOption(opt.id);
                    if (decision?.chosenOptionId === opt.id) {
                      setDecision(null);
                      setShowDisagreement(false);
                    }
                  }}
                  aria-label="Remover opção"
                  className="shrink-0 rounded-lg p-1 text-[var(--text-muted)] hover:text-red-600 cursor-pointer"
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
            disabled={deciding || reconciling || options.length < 2}
            onClick={handleDecideForMe}
            className="btn-tactile inline-flex items-center gap-2 rounded-full px-6 py-3 text-sm font-medium disabled:opacity-45 cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
            }}
          >
            <Coins className={`h-4 w-4 ${deciding ? 'animate-coin-flip' : ''}`} />
            {deciding
              ? 'A ponderar opções…'
              : options.length < 2
                ? 'Adiciona pelo menos 2 opções'
                : 'Decidir por mim'}
          </button>
        </div>

        {errorMsg && <p className="text-center text-xs text-red-600">{errorMsg}</p>}
      </div>

      {(deciding || reconciling) && shufflePreview && (
        <div className="editorial-card animate-gentle rounded-3xl p-6 text-center">
          <p className="text-xs font-medium uppercase tracking-widest text-[var(--text-muted)]">
            {reconciling ? 'A analisar o teu motivo…' : 'A avaliar opções…'}
          </p>
          <p className="font-editorial mt-2 text-xl font-medium opacity-75">{shufflePreview}</p>
        </div>
      )}

      {/* Resultado + Breve Resumo + Conclusão / Discordância */}
      {decision && !deciding && !reconciling && (
        <div className="editorial-card animate-spring-pop rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium uppercase tracking-widest text-[var(--text-muted)]">
              {isReconciledConclusion ? 'Conclusão após o teu motivo' : 'Sugestão de escolha'}
            </span>
            <AiSourceBadge source={decision.source} modelUsed={decision.modelUsed} />
          </div>

          {pickedOption ? (
            <h2 className="font-editorial text-center text-2xl font-medium sm:text-3xl">
              {pickedOption.label}
            </h2>
          ) : (
            <h2 className="font-editorial text-center text-xl font-medium sm:text-2xl">
              Ajuste recomendado para agora
            </h2>
          )}

          {/* Breve resumo do porquê + conclusão */}
          <div className="space-y-2.5 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4">
            <p className="text-sm leading-relaxed text-[var(--text-main)]">
              <strong className="font-medium">Porquê esta escolha:</strong> {decision.reason}
            </p>
            <p
              className="rounded-xl px-3.5 py-2 text-xs leading-relaxed font-medium"
              style={{
                backgroundColor: 'var(--accent-secondary-soft)',
                color: 'var(--accent-secondary)',
              }}
            >
              {decision.conclusion}
            </p>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleRelief}
              className="btn-tactile inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-secondary)',
                color: '#FFFFFF',
              }}
            >
              <Smile className="h-4 w-4" />
              {isReconciledConclusion ? 'Aceitar conclusão' : 'Sinto alívio — vou avançar'}
            </button>

            <button
              type="button"
              onClick={() => setShowDisagreement((v) => !v)}
              className="editorial-card btn-tactile inline-flex items-center justify-center gap-2 rounded-2xl px-4 py-3 text-sm font-medium hover:border-[var(--accent-primary)] cursor-pointer"
            >
              <MessageSquare className="h-4 w-4 text-[var(--accent-primary)]" />
              Discordo desta escolha
            </button>
          </div>

          {/* Diálogo de discordância */}
          {showDisagreement && (
            <div className="animate-gentle rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-4 space-y-3">
              <p className="text-xs font-medium text-[var(--text-main)]">
                Porque esta escolha não te parece bem agora?
              </p>

              <div className="flex flex-wrap gap-1.5">
                {DISAGREEMENT_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => submitDisagreement(chip)}
                    className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 py-1 text-xs text-[var(--text-main)] hover:border-[var(--accent-primary)] cursor-pointer"
                  >
                    {chip}
                  </button>
                ))}
              </div>

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  submitDisagreement();
                }}
                className="flex flex-col gap-2 sm:flex-row"
              >
                <input
                  type="text"
                  value={disagreementText}
                  onChange={(e) => setDisagreementText(e.target.value)}
                  placeholder="Ou explica com as tuas palavras…"
                  className="min-w-0 flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-xs outline-none focus:border-[var(--accent-primary)]"
                />
                <button
                  type="submit"
                  disabled={!disagreementText.trim() || reconciling}
                  className="btn-tactile inline-flex items-center justify-center gap-1.5 rounded-full px-4 py-2 text-xs font-medium disabled:opacity-50 cursor-pointer"
                  style={{
                    backgroundColor: 'var(--accent-primary)',
                    color: 'var(--accent-primary-text)',
                  }}
                >
                  {reconciling && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                  Analisar motivo e concluir
                </button>
              </form>
            </div>
          )}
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
