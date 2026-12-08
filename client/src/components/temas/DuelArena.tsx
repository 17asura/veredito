import { useEffect, useState } from 'react';
import { ArrowRight, HelpCircle, Loader2, RotateCcw, Trophy } from 'lucide-react';
import { api } from '../../services/api';
import type { TiebreakResponse, TopicCandidate } from '../../types/veredito';
import { AiSourceBadge } from '../common/AiSourceBadge';
import { playGentleChime } from '../common/CelebrationBurst';

interface DuelArenaProps {
  candidates: TopicCandidate[];
  onWinner: (winner: TopicCandidate) => void;
  onSendToAgora: (topic: TopicCandidate) => void;
  onBack: () => void;
  onCelebrate: (label?: string) => void;
}

export function DuelArena({
  candidates,
  onWinner,
  onSendToAgora,
  onBack,
  onCelebrate,
}: DuelArenaProps) {
  const [pool, setPool] = useState<TopicCandidate[]>(candidates);
  const [nextRound, setNextRound] = useState<TopicCandidate[]>([]);
  const [pairIndex, setPairIndex] = useState(0);
  const [champion, setChampion] = useState<TopicCandidate | null>(null);
  const [tiebreak, setTiebreak] = useState<TiebreakResponse | null>(null);
  const [askedQuestions, setAskedQuestions] = useState<string[]>([]);
  const [loadingTiebreak, setLoadingTiebreak] = useState(false);
  const [tiebreakError, setTiebreakError] = useState<string | null>(null);

  const resetDuel = () => {
    setPool(candidates);
    setNextRound([]);
    setPairIndex(0);
    setChampion(null);
    setTiebreak(null);
    setAskedQuestions([]);
    setTiebreakError(null);
  };

  useEffect(() => {
    resetDuel();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [candidates.map((c) => c.id).join(',')]);

  const left = pool[pairIndex];
  const right = pool[pairIndex + 1];

  const advanceWinner = (chosen: TopicCandidate) => {
    setTiebreak(null);
    setTiebreakError(null);

    const updatedNext = [...nextRound, chosen];
    const nextPairStart = pairIndex + 2;

    if (nextPairStart < pool.length) {
      if (nextPairStart === pool.length - 1) {
        // Ímpar: último tema passa automaticamente à próxima ronda
        const byeCandidate = pool[nextPairStart];
        const roundPool = [...updatedNext, byeCandidate];
        if (roundPool.length === 1) {
          setChampion(roundPool[0]);
          onWinner(roundPool[0]);
          playGentleChime();
          onCelebrate('Tema vencedor!');
        } else {
          setPool(roundPool);
          setNextRound([]);
          setPairIndex(0);
        }
      } else {
        setNextRound(updatedNext);
        setPairIndex(nextPairStart);
      }
      return;
    }

    if (updatedNext.length === 1) {
      setChampion(updatedNext[0]);
      onWinner(updatedNext[0]);
      playGentleChime();
      onCelebrate('Tema vencedor!');
    } else {
      setPool(updatedNext);
      setNextRound([]);
      setPairIndex(0);
    }
  };

  const handleTiebreak = async () => {
    if (!left || !right) return;
    setLoadingTiebreak(true);
    setTiebreakError(null);
    try {
      const res = await api.tiebreakTopics({
        topicA: left.title,
        topicB: right.title,
        previousQuestions: askedQuestions,
      });
      setTiebreak(res);
      setAskedQuestions((prev) =>
        prev.includes(res.decidingQuestion) ? prev : [...prev, res.decidingQuestion].slice(-10),
      );
    } catch (err) {
      setTiebreakError(err instanceof Error ? err.message : 'Não foi possível gerar desempate.');
    } finally {
      setLoadingTiebreak(false);
    }
  };

  if (champion) {
    return (
      <div className="editorial-card animate-gentle rounded-3xl p-7 text-center sm:p-10">
        <div
          className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full"
          style={{
            backgroundColor: 'var(--accent-secondary-soft)',
            color: 'var(--accent-secondary)',
          }}
        >
          <Trophy className="h-6 w-6" />
        </div>
        <p className="text-xs font-medium uppercase tracking-widest text-[var(--text-muted)]">
          Tema vencedor do duelo
        </p>
        <h2 className="font-editorial mt-2 text-2xl font-medium sm:text-3xl">
          {champion.title}
        </h2>
        {champion.researchQuestion && (
          <p className="mx-auto mt-3 max-w-lg text-sm leading-relaxed text-[var(--text-muted)]">
            {champion.researchQuestion}
          </p>
        )}

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => onSendToAgora(champion)}
            className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-secondary)',
              color: '#FFFFFF',
            }}
          >
            Enviar vencedor para o Modo Agora
            <ArrowRight className="h-4 w-4" />
          </button>
          <button
            type="button"
            onClick={resetDuel}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] px-4 py-2.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Repetir duelo
          </button>
        </div>
      </div>
    );
  }

  if (!left || !right) {
    return (
      <div className="editorial-card rounded-2xl p-6 text-center">
        <p className="text-sm text-[var(--text-muted)]">
          Precisas de pelo menos 2 temas na sessão para iniciar um duelo.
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

  return (
    <div className="space-y-5 animate-gentle">
      <div className="text-center">
        <p className="text-xs font-medium uppercase tracking-widest text-[var(--text-muted)]">
          Duelo 1-contra-1 · {pool.length} temas em disputa
        </p>
        <h2 className="font-editorial mt-1 text-2xl font-medium">
          Qual preferes explorar agora?
        </h2>
      </div>

      {/* Apenas 2 cartões frente a frente */}
      <div
        key={`${left.id}-${right.id}`}
        className="animate-slide-next grid grid-cols-1 gap-4 sm:grid-cols-2"
      >
        {[left, right].map((candidate, idx) => (
          <button
            key={candidate.id}
            type="button"
            onClick={() => advanceWinner(candidate)}
            className="editorial-card card-interactive group flex flex-col justify-between rounded-3xl p-6 text-left hover:border-[var(--accent-primary)] cursor-pointer"
          >
            <div>
              <span className="inline-block rounded-full bg-[var(--bg-subtle)] px-2.5 py-0.5 text-[11px] font-medium text-[var(--text-muted)]">
                Opção {idx === 0 ? 'A' : 'B'}
              </span>
              <h3 className="font-editorial mt-3 text-xl leading-snug font-medium group-hover:underline">
                {candidate.title}
              </h3>
              {candidate.researchQuestion && (
                <p className="mt-2.5 text-xs leading-relaxed text-[var(--text-muted)]">
                  {candidate.researchQuestion}
                </p>
              )}
              {candidate.sourcesHint && (
                <p className="mt-2 text-[11px] leading-relaxed text-[var(--text-muted)] opacity-85">
                  <strong className="font-medium">Fontes:</strong> {candidate.sourcesHint}
                </p>
              )}
            </div>

            <div className="mt-5 flex items-center justify-between pt-3 border-t border-[var(--border-subtle)] text-xs font-medium text-[var(--accent-primary)]">
              <span>Escolher este tema</span>
              <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
            </div>
          </button>
        ))}
      </div>

      {/* Botão discreto de desempate */}
      <div className="flex flex-col items-center gap-3">
        <button
          type="button"
          disabled={loadingTiebreak}
          onClick={handleTiebreak}
          className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2 text-xs font-medium text-[var(--text-muted)] transition-colors hover:border-[var(--accent-primary)] hover:text-[var(--text-main)] disabled:opacity-60 cursor-pointer"
        >
          {loadingTiebreak ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <HelpCircle className="h-3.5 w-3.5" />
          )}
          {loadingTiebreak ? 'A formular pergunta de desempate…' : 'Estou indecisa entre estes dois'}
        </button>

        {tiebreakError && <p className="text-xs text-red-600">{tiebreakError}</p>}

        {tiebreak && (
          <div className="editorial-card animate-gentle w-full rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium uppercase tracking-wider text-[var(--text-muted)]">
                Pergunta de desempate
              </span>
              <AiSourceBadge source={tiebreak.source} modelUsed={tiebreak.modelUsed} />
            </div>
            <p className="font-editorial text-lg leading-snug font-medium">
              {tiebreak.decidingQuestion}
            </p>
            <div className="grid gap-2.5 pt-1 sm:grid-cols-2">
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3 text-xs leading-relaxed">
                <strong className="block font-medium text-[var(--text-main)]">Pista Opção A</strong>
                <span className="text-[var(--text-muted)]">{tiebreak.optionALean}</span>
              </div>
              <div className="rounded-xl bg-[var(--bg-subtle)] p-3 text-xs leading-relaxed">
                <strong className="block font-medium text-[var(--text-main)]">Pista Opção B</strong>
                <span className="text-[var(--text-muted)]">{tiebreak.optionBLean}</span>
              </div>
            </div>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                disabled={loadingTiebreak}
                onClick={handleTiebreak}
                className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] underline-offset-4 hover:text-[var(--text-main)] hover:underline disabled:opacity-50 cursor-pointer"
              >
                <RotateCcw className={`h-3 w-3 ${loadingTiebreak ? 'animate-spin' : ''}`} />
                Gerar outra pergunta de desempate
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
