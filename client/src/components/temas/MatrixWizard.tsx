import { useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2, RotateCcw, Trophy } from 'lucide-react';
import type { TopicCandidate, TopicScores } from '../../types/veredito';
import { playGentleChime } from '../common/CelebrationBurst';

interface MatrixWizardProps {
  candidates: TopicCandidate[];
  onSaveScores: (topicId: string, scores: TopicScores) => void;
  onWinner: (winner: TopicCandidate) => void;
  onSendToAgora: (topic: TopicCandidate) => void;
  onBack: () => void;
  onCelebrate: (label?: string) => void;
}

export function computeWeightedScore(scores: TopicScores): number {
  return Number(
    (scores.interest * 0.4 + scores.sources * 0.35 + scores.feasibility * 0.25).toFixed(2),
  );
}

export function MatrixWizard({
  candidates,
  onSaveScores,
  onWinner,
  onSendToAgora,
  onBack,
  onCelebrate,
}: MatrixWizardProps) {
  const [index, setIndex] = useState(0);
  const [showPodium, setShowPodium] = useState(false);

  const current = candidates[index];
  const [draftScores, setDraftScores] = useState<TopicScores>(
    current?.scores ?? { interest: 3, sources: 3, feasibility: 3 },
  );

  const syncIndex = (nextIdx: number) => {
    setIndex(nextIdx);
    const target = candidates[nextIdx];
    if (target) {
      setDraftScores({ ...target.scores });
    }
  };

  const ranked = useMemo(() => {
    return [...candidates]
      .map((c) => ({
        candidate: c,
        weighted: computeWeightedScore(c.scores),
      }))
      .sort((a, b) => b.weighted - a.weighted);
  }, [candidates]);

  const handleNext = () => {
    if (!current) return;
    onSaveScores(current.id, draftScores);
    if (index + 1 >= candidates.length) {
      setShowPodium(true);
      const updated = candidates.map((c) =>
        c.id === current.id ? { ...c, scores: draftScores } : c,
      );
      const top = [...updated].sort(
        (a, b) => computeWeightedScore(b.scores) - computeWeightedScore(a.scores),
      )[0];
      if (top) onWinner(top);
      playGentleChime();
      onCelebrate('Pódio calculado!');
    } else {
      syncIndex(index + 1);
    }
  };

  if (candidates.length < 2) {
    return (
      <div className="editorial-card rounded-2xl p-6 text-center">
        <p className="text-sm text-[var(--text-muted)]">
          Adiciona pelo menos 2 temas para comparar na Matriz Jurídica.
        </p>
        <button
          type="button"
          onClick={onBack}
          className="mt-4 rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium cursor-pointer"
        >
          Voltar às ideias
        </button>
      </div>
    );
  }

  if (showPodium) {
    const winner = ranked[0]?.candidate;
    return (
      <div className="editorial-card animate-gentle rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="text-center">
          <div
            className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full"
            style={{
              backgroundColor: 'var(--accent-secondary-soft)',
              color: 'var(--accent-secondary)',
            }}
          >
            <Trophy className="h-5 w-5" />
          </div>
          <p className="text-xs font-medium uppercase tracking-widest text-[var(--text-muted)]">
            Pódio da Matriz Jurídica
          </p>
          <h2 className="font-editorial mt-1 text-2xl font-medium">
            {winner?.title}
          </h2>
        </div>

        <ol className="space-y-2.5">
          {ranked.slice(0, 3).map((entry, pos) => (
            <li
              key={entry.candidate.id}
              className="flex items-center justify-between gap-3 rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-4 py-3"
            >
              <div className="min-w-0">
                <span className="text-xs font-medium text-[var(--text-muted)]">
                  {pos + 1}.º lugar
                </span>
                <p className="break-words text-sm font-medium leading-snug">{entry.candidate.title}</p>
              </div>
              <span
                className="shrink-0 rounded-full px-3 py-1 text-xs font-semibold tabular-nums"
                style={{
                  backgroundColor: pos === 0 ? 'var(--accent-secondary-soft)' : 'var(--bg-subtle)',
                  color: pos === 0 ? 'var(--accent-secondary)' : 'var(--text-main)',
                }}
              >
                {entry.weighted.toFixed(2)} / 5
              </span>
            </li>
          ))}
        </ol>

        <div className="flex flex-wrap items-center justify-center gap-3">
          {winner && (
            <button
              type="button"
              onClick={() => onSendToAgora(winner)}
              className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-secondary)',
                color: '#FFFFFF',
              }}
            >
              <CheckCircle2 className="h-4 w-4" />
              Enviar vencedor para o Modo Agora
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setShowPodium(false);
              syncIndex(0);
            }}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Reavaliar
          </button>
        </div>
      </div>
    );
  }

  if (!current) return null;

  return (
    <div className="editorial-card animate-gentle rounded-3xl p-6 sm:p-8 space-y-6">
      <div className="flex items-center justify-between text-xs text-[var(--text-muted)]">
        <span className="uppercase tracking-wider font-medium">
          Tema {index + 1} de {candidates.length}
        </span>
        <span className="tabular-nums">
          Pontuação ponderada: {computeWeightedScore(draftScores).toFixed(2)} / 5
        </span>
      </div>

      <div>
        <h2 className="font-editorial text-2xl leading-snug font-medium">{current.title}</h2>
        {current.researchQuestion && (
          <p className="mt-2 text-sm leading-relaxed text-[var(--text-muted)]">
            {current.researchQuestion}
          </p>
        )}
      </div>

      <div className="space-y-5">
        <SliderRow
          label="Interesse pessoal (40%)"
          hint="Quanto te apetece ler e escrever sobre isto nas próximas semanas?"
          value={draftScores.interest}
          onChange={(v) => setDraftScores((s) => ({ ...s, interest: v }))}
        />
        <SliderRow
          label="Doutrina e jurisprudência acessível (35%)"
          hint="Há acórdãos (DGSI/TJUE) e manuais fáceis de localizar?"
          value={draftScores.sources}
          onChange={(v) => setDraftScores((s) => ({ ...s, sources: v }))}
        />
        <SliderRow
          label="Exequibilidade no prazo (25%)"
          hint="Consegues delimitar o tema sem precisar de 200 páginas?"
          value={draftScores.feasibility}
          onChange={(v) => setDraftScores((s) => ({ ...s, feasibility: v }))}
        />
      </div>

      <div className="flex items-center justify-between pt-2">
        <button
          type="button"
          onClick={() => {
            if (index > 0) {
              onSaveScores(current.id, draftScores);
              syncIndex(index - 1);
            } else {
              onBack();
            }
          }}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          {index > 0 ? 'Anterior' : 'Ideias'}
        </button>

        <button
          type="button"
          onClick={handleNext}
          className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium cursor-pointer"
          style={{
            backgroundColor: 'var(--accent-primary)',
            color: 'var(--accent-primary-text)',
          }}
        >
          {index + 1 >= candidates.length ? 'Ver Pódio' : 'Próximo tema'}
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

function SliderRow({
  label,
  hint,
  value,
  onChange,
}: {
  label: string;
  hint: string;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium">{label}</span>
        <span className="rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-xs font-semibold tabular-nums">
          {value} / 5
        </span>
      </div>
      <p className="text-xs text-[var(--text-muted)]">{hint}</p>
      <input
        type="range"
        min={1}
        max={5}
        step={1}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className="editorial-range w-full cursor-pointer"
      />
    </div>
  );
}
