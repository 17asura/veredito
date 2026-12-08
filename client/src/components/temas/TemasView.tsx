import { useState, type FormEvent } from 'react';
import {
  FileText,
  FolderPlus,
  Loader2,
  Plus,
  Scale,
  SlidersHorizontal,
  Sparkles,
  Swords,
  Trash2,
} from 'lucide-react';
import { api } from '../../services/api';
import type { AiSource, TopicCandidate, TopicScores, TopicSession } from '../../types/veredito';
import { AiSourceBadge } from '../common/AiSourceBadge';
import { DocumentAnalyzerCard } from '../common/DocumentAnalyzerCard';
import { DuelArena } from './DuelArena';
import { MatrixWizard } from './MatrixWizard';

interface TemasViewProps {
  sessions: TopicSession[];
  activeSession: TopicSession | null;
  onCreateSession: (name: string, area: string) => void;
  onSelectSession: (sessionId: string) => void;
  onAddTopics: (
    sessionId: string,
    items: Array<{
      title: string;
      researchQuestion?: string;
      sourcesHint?: string;
      scores?: Partial<TopicScores>;
      source?: AiSource;
    }>,
  ) => void;
  onRemoveTopic: (sessionId: string, topicId: string) => void;
  onUpdateScores: (sessionId: string, topicId: string, scores: TopicScores) => void;
  onSetWinner: (sessionId: string, topicId: string | undefined) => void;
  onSendWinnerToAgora: (topic: TopicCandidate) => void;
  onSendDocStepToAgora: (stepTitle: string) => void;
  onSendDocTopicToTemas: (topicTitle: string, summary: string) => void;
  onCelebrate: (label?: string) => void;
}

type TemasMode = 'list' | 'duel' | 'matrix' | 'doc';

export function TemasView({
  sessions,
  activeSession,
  onCreateSession,
  onSelectSession,
  onAddTopics,
  onRemoveTopic,
  onUpdateScores,
  onSetWinner,
  onSendWinnerToAgora,
  onSendDocStepToAgora,
  onSendDocTopicToTemas,
  onCelebrate,
}: TemasViewProps) {
  const [mode, setMode] = useState<TemasMode>('list');
  const [showNewSession, setShowNewSession] = useState(false);
  const [newSessionName, setNewSessionName] = useState('');
  const [newSessionArea, setNewSessionArea] = useState('');

  const [manualTitle, setManualTitle] = useState('');
  const [aiArea, setAiArea] = useState('');
  const [aiConstraints, setAiConstraints] = useState('');
  const [generatingAi, setGeneratingAi] = useState(false);
  const [lastAiSource, setLastAiSource] = useState<{
    source: AiSource;
    modelUsed?: string;
  } | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const handleCreateSession = (e: FormEvent) => {
    e.preventDefault();
    const cleanName = newSessionName.trim();
    if (!cleanName) return;
    onCreateSession(cleanName, newSessionArea.trim() || 'Direito');
    setNewSessionName('');
    setNewSessionArea('');
    setShowNewSession(false);
    setMode('list');
  };

  const handleAddManual = (e: FormEvent) => {
    e.preventDefault();
    if (!activeSession || !manualTitle.trim()) return;
    onAddTopics(activeSession.id, [{ title: manualTitle.trim() }]);
    setManualTitle('');
  };

  const handleGenerateAiTopics = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeSession) return;
    const areaToUse = aiArea.trim() || activeSession.area || 'Direito';
    setGeneratingAi(true);
    setErrorMsg(null);
    try {
      const res = await api.generateTopics({
        area: areaToUse,
        constraints: aiConstraints.trim() || undefined,
      });
      setLastAiSource({ source: res.source, modelUsed: res.modelUsed });
      onAddTopics(
        activeSession.id,
        res.proposals.map((p) => ({
          title: p.title,
          researchQuestion: p.researchQuestion,
          sourcesHint: p.sourcesHint,
          source: res.source,
          scores: {
            interest: 3,
            sources: p.suggestedScores.sources,
            feasibility: p.suggestedScores.feasibility,
          },
        })),
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Não foi possível gerar propostas.');
    } finally {
      setGeneratingAi(false);
    }
  };

  const candidates = activeSession?.candidates ?? [];
  const canCompare = candidates.length >= 2;
  const canAddMore = candidates.length < 8;

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      {/* Cabeçalho de sessão + modos */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          {sessions.length > 0 && (
            <select
              aria-label="Selecionar sessão de temas"
              value={activeSession?.id ?? ''}
              onChange={(e) => {
                onSelectSession(e.target.value);
                setMode('list');
              }}
              className="rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-1.5 text-xs font-medium outline-none cursor-pointer"
            >
              {sessions.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name} ({s.candidates.length})
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => setShowNewSession((v) => !v)}
            className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3.5 py-1.5 text-xs font-medium text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
          >
            <FolderPlus className="h-3.5 w-3.5" />
            Nova sessão
          </button>
        </div>

        {/* Alternância de modo (1 vista de cada vez) */}
        {activeSession && (
          <div className="flex items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-subtle)] p-1">
            <button
              type="button"
              onClick={() => setMode('list')}
              className={`rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'list'
                  ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              Ideias ({candidates.length})
            </button>
            <button
              type="button"
              disabled={!canCompare}
              onClick={() => setMode('duel')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors disabled:opacity-40 cursor-pointer ${
                mode === 'duel'
                  ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <Swords className="h-3 w-3" />
              Duelo
            </button>
            <button
              type="button"
              disabled={!canCompare}
              onClick={() => setMode('matrix')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors disabled:opacity-40 cursor-pointer ${
                mode === 'matrix'
                  ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <SlidersHorizontal className="h-3 w-3" />
              Matriz
            </button>
            <button
              type="button"
              onClick={() => setMode('doc')}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-medium transition-colors cursor-pointer ${
                mode === 'doc'
                  ? 'bg-[var(--bg-card)] text-[var(--text-main)] shadow-xs'
                  : 'text-[var(--text-muted)]'
              }`}
            >
              <FileText className="h-3 w-3" />
              Doc
            </button>
          </div>
        )}
      </div>

      {/* Formulário Nova Sessão */}
      {showNewSession && (
        <form
          onSubmit={handleCreateSession}
          className="editorial-card animate-gentle rounded-2xl p-5 space-y-3"
        >
          <p className="font-editorial text-lg font-medium">Nova sessão de escolha</p>
          <div className="grid gap-2.5 sm:grid-cols-2">
            <input
              type="text"
              value={newSessionName}
              onChange={(e) => setNewSessionName(e.target.value)}
              placeholder="Ex.: Seminário de Direito Administrativo"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent-primary)]"
            />
            <input
              type="text"
              value={newSessionArea}
              onChange={(e) => setNewSessionArea(e.target.value)}
              placeholder="Área jurídica (ex.: Direito Penal Económico)"
              className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent-primary)]"
            />
          </div>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowNewSession(false)}
              className="rounded-full px-4 py-1.5 text-xs text-[var(--text-muted)] cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={!newSessionName.trim()}
              className="rounded-full px-4 py-1.5 text-xs font-medium disabled:opacity-50 cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-primary)',
                color: 'var(--accent-primary-text)',
              }}
            >
              Criar sessão
            </button>
          </div>
        </form>
      )}

      {!activeSession ? (
        <div className="editorial-card rounded-3xl p-8 text-center">
          <Scale className="mx-auto h-8 w-8 text-[var(--text-muted)]" />
          <h2 className="font-editorial mt-3 text-2xl font-medium">
            Tribunal de Temas de Mestrado
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-[var(--text-muted)]">
            Cria uma sessão para reunir 2 a 8 hipóteses de tema e decidir em calma por duelo ou matriz jurídica.
          </p>
          <button
            type="button"
            onClick={() => setShowNewSession(true)}
            className="mt-5 inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium cursor-pointer"
            style={{
              backgroundColor: 'var(--accent-primary)',
              color: 'var(--accent-primary-text)',
            }}
          >
            <FolderPlus className="h-4 w-4" />
            Criar primeira sessão
          </button>
        </div>
      ) : mode === 'duel' ? (
        <DuelArena
          candidates={candidates}
          onWinner={(w) => onSetWinner(activeSession.id, w.id)}
          onSendToAgora={onSendWinnerToAgora}
          onBack={() => setMode('list')}
          onCelebrate={onCelebrate}
        />
      ) : mode === 'matrix' ? (
        <MatrixWizard
          candidates={candidates}
          onSaveScores={(topicId, scores) => onUpdateScores(activeSession.id, topicId, scores)}
          onWinner={(w) => onSetWinner(activeSession.id, w.id)}
          onSendToAgora={onSendWinnerToAgora}
          onBack={() => setMode('list')}
          onCelebrate={onCelebrate}
        />
      ) : mode === 'doc' ? (
        <DocumentAnalyzerCard
          defaultGoal="tema"
          onSendStepToAgora={onSendDocStepToAgora}
          onSendTopicToTemas={(topicTitle, summary) => {
            onSendDocTopicToTemas(topicTitle, summary);
            setMode('list');
          }}
          onCelebrate={onCelebrate}
        />
      ) : (
        <div className="space-y-5 animate-gentle">
          {/* Gerar 4 propostas com IA */}
          <form onSubmit={handleGenerateAiTopics} className="editorial-card rounded-3xl p-6 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h1 className="font-editorial text-2xl font-medium">{activeSession.name}</h1>
                <p className="text-xs text-[var(--text-muted)]">
                  Reúne entre 2 e 8 ideias de tema e depois escolhe entre Duelo ou Matriz Jurídica.
                </p>
              </div>
              {lastAiSource && (
                <AiSourceBadge
                  source={lastAiSource.source}
                  modelUsed={lastAiSource.modelUsed}
                />
              )}
            </div>

            <div className="grid gap-2.5 sm:grid-cols-2">
              <input
                type="text"
                value={aiArea}
                onChange={(e) => setAiArea(e.target.value)}
                placeholder={`Área (ex.: ${activeSession.area || 'Direito Penal Económico'})`}
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent-primary)]"
              />
              <input
                type="text"
                value={aiConstraints}
                onChange={(e) => setAiConstraints(e.target.value)}
                placeholder="Restrições (ex.: 15 páginas em 3 semanas)"
                className="rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2 text-sm outline-none focus:border-[var(--accent-primary)]"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="submit"
                disabled={generatingAi || !canAddMore}
                className="inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs font-medium transition-opacity disabled:opacity-50 cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-primary)',
                  color: 'var(--accent-primary-text)',
                }}
              >
                {generatingAi ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Sparkles className="h-3.5 w-3.5" />
                )}
                {generatingAi ? 'A gerar propostas…' : 'Gerar 4 propostas com IA'}
              </button>
              {!canAddMore && (
                <span className="text-xs text-[var(--text-muted)]">
                  Limite de 8 temas atingido nesta sessão.
                </span>
              )}
            </div>

            {errorMsg && <p className="text-xs text-red-600">{errorMsg}</p>}
          </form>

          {/* Adicionar tema manual */}
          <form onSubmit={handleAddManual} className="flex gap-2">
            <input
              type="text"
              value={manualTitle}
              onChange={(e) => setManualTitle(e.target.value)}
              disabled={!canAddMore}
              placeholder="Ou escreve manualmente uma ideia de tema…"
              className="min-w-0 flex-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2.5 text-sm outline-none focus:border-[var(--accent-primary)] disabled:opacity-50"
            />
            <button
              type="submit"
              disabled={!manualTitle.trim() || !canAddMore}
              className="inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2.5 text-xs font-medium hover:border-[var(--accent-primary)] disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" />
              Juntar
            </button>
          </form>

          {/* Lista de candidatos */}
          {candidates.length > 0 && (
            <div className="space-y-3">
              {candidates.map((item) => (
                <div
                  key={item.id}
                  className="editorial-card flex items-start justify-between gap-3 rounded-2xl p-4"
                >
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-editorial text-lg leading-snug font-medium">
                        {item.title}
                      </h3>
                      {activeSession.winnerId === item.id && (
                        <span
                          className="rounded-full px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider"
                          style={{
                            backgroundColor: 'var(--accent-secondary-soft)',
                            color: 'var(--accent-secondary)',
                          }}
                        >
                          Vencedor
                        </span>
                      )}
                    </div>
                    {item.researchQuestion && (
                      <p className="text-xs leading-relaxed text-[var(--text-muted)]">
                        {item.researchQuestion}
                      </p>
                    )}
                    {item.sourcesHint && (
                      <p className="text-[11px] text-[var(--text-muted)] opacity-85">
                        <strong className="font-medium">Pista de fontes:</strong> {item.sourcesHint}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onRemoveTopic(activeSession.id, item.id)}
                    aria-label="Remover tema"
                    className="rounded-lg p-1.5 text-[var(--text-muted)] hover:bg-[var(--bg-subtle)] hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {/* CTA claro para avançar para a decisão */}
          {canCompare && (
            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              <button
                type="button"
                onClick={() => setMode('duel')}
                className="inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium cursor-pointer"
                style={{
                  backgroundColor: 'var(--accent-secondary)',
                  color: '#FFFFFF',
                }}
              >
                <Swords className="h-4 w-4" />
                Iniciar Duelo 1-contra-1
              </button>
              <button
                type="button"
                onClick={() => setMode('matrix')}
                className="editorial-card inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <SlidersHorizontal className="h-4 w-4" />
                Avaliar na Matriz Jurídica
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
