import { useCallback, useEffect, useState } from 'react';
import { BookOpen, Coins, Compass, Loader2, Scale, Settings, Sparkles } from 'lucide-react';
import { AgoraView } from './components/agora/AgoraView';
import { LoginView } from './components/auth/LoginView';
import { SetPasswordModal } from './components/auth/SetPasswordModal';
import { CelebrationBurst } from './components/common/CelebrationBurst';
import { SettingsModal } from './components/common/SettingsModal';
import { TourModal } from './components/common/TourModal';
import { DesbloquearView } from './components/desbloquear/DesbloquearView';
import { SortearView } from './components/sortear/SortearView';
import { TemasView } from './components/temas/TemasView';
import { useVereditoStore } from './hooks/useVereditoStore';
import { api } from './services/api';
import type { AuthUser, TabId, TopicCandidate } from './types/veredito';

const TABS: Array<{ id: TabId; label: string; icon: typeof Compass }> = [
  { id: 'agora', label: 'Agora', icon: Compass },
  { id: 'temas', label: 'Temas', icon: Scale },
  { id: 'desbloquear', label: 'Desbloquear', icon: Sparkles },
  { id: 'sortear', label: 'Sortear', icon: Coins },
];

export function App() {
  const [authLoading, setAuthLoading] = useState(true);
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [activeTab, setActiveTab] = useState<TabId>('agora');
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [manualTourOpen, setManualTourOpen] = useState(false);
  const [burstState, setBurstState] = useState<{ key: number; label?: string }>({ key: 0 });

  const {
    state,
    activeTask,
    activeSession,
    toggleDarkMode,
    markTourCompleted,
    clearSeedExamples,
    restoreSeedExamples,
    exportBackupJson,
    importBackupJson,
    addTask,
    selectActiveTask,
    deleteTask,
    moveTask,
    setTaskSteps,
    completeCurrentMicroStep,
    completeTask,
    restoreTask,
    reopenCompletedTask,
    updateTaskDetails,
    createTopicSession,
    selectTopicSession,
    addTopicsToSession,
    removeTopicFromSession,
    updateTopicScores,
    setSessionWinner,
    addRouletteOption,
    removeRouletteOption,
    replaceRouletteOptions,
  } = useVereditoStore(authUser?.email);

  useEffect(() => {
    api
      .getAuthMe()
      .then((res) => {
        setAuthUser(res.authenticated && res.user ? res.user : null);
      })
      .catch(() => setAuthUser(null))
      .finally(() => setAuthLoading(false));
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && settingsOpen) {
        setSettingsOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [settingsOpen]);

  const triggerCelebrate = useCallback((label?: string) => {
    setBurstState((prev) => ({ key: prev.key + 1, label }));
  }, []);

  const handleCloseTour = useCallback(() => {
    markTourCompleted();
    setManualTourOpen(false);
  }, [markTourCompleted]);

  const handleLogout = useCallback(async () => {
    await api.logout().catch(() => {});
    setAuthUser(null);
    setManualTourOpen(false);
    setSettingsOpen(false);
    setActiveTab('agora');
  }, []);

  const handleSendTopicToAgora = (topic: TopicCandidate) => {
    addTask({
      title: `Explorar tema: ${topic.title}`,
      effortMinutes: 25,
      makeActive: true,
    });
    setActiveTab('agora');
  };

  const handleSendBreakdownToAgora = (
    taskTitle: string,
    steps: Array<{ title: string; minutes: number }>,
  ) => {
    const total = steps.reduce((sum, s) => sum + s.minutes, 0);
    const effort = total <= 15 ? 10 : total <= 35 ? 25 : 45;
    addTask({
      title: taskTitle,
      effortMinutes: effort,
      steps,
      makeActive: true,
    });
    setActiveTab('agora');
  };

  const handleSendDocStepToAgora = (stepTitle: string) => {
    addTask({
      title: stepTitle,
      effortMinutes: 25,
      makeActive: true,
    });
    setActiveTab('agora');
  };

  const handleSendDocTopicToTemas = (topicTitle: string, summary: string) => {
    let targetSessionId = activeSession?.id;
    if (!targetSessionId) {
      const created = createTopicSession('Temas a partir de documentos', 'Direito');
      targetSessionId = created.id;
    }
    addTopicsToSession(targetSessionId, [
      {
        title: topicTitle,
        researchQuestion: summary,
      },
    ]);
    setActiveTab('temas');
  };

  const handleSendRouletteToAgora = (label: string) => {
    addTask({
      title: label,
      effortMinutes: 10,
      makeActive: true,
    });
    setActiveTab('agora');
  };

  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="flex items-center gap-2 text-sm text-[var(--text-muted)]">
          <Loader2 className="h-4 w-4 animate-spin" />
          <span>A verificar sessão…</span>
        </div>
      </div>
    );
  }

  if (!authUser) {
    return (
      <LoginView
        darkMode={state.darkMode}
        onToggleDarkMode={toggleDarkMode}
        onSuccess={(user) => setAuthUser(user)}
      />
    );
  }

  const tourOpen = !state.tourCompleted || manualTourOpen;
  const mustSetPasswordOpen = authUser.mustChangePassword && state.tourCompleted && !manualTourOpen;

  const hasAnyData =
    state.tasks.length > 0 ||
    state.topicSessions.length > 0 ||
    state.rouletteOptions.length > 0;

  return (
    <div className="min-h-screen flex flex-col">
      <CelebrationBurst burstKey={burstState.key} label={burstState.label} />

      {/* Cabeçalho editorial minimalista */}
      <header className="sticky top-0 z-30 border-b border-[var(--border-subtle)] bg-[var(--bg-page)]/90 backdrop-blur-md">
        <div className="mx-auto flex max-w-3xl items-center justify-between px-4 py-3 sm:px-6">
          <div className="flex items-baseline gap-2.5">
            <span className="font-editorial text-2xl font-medium tracking-tight">Veredito</span>
            <span className="hidden text-xs text-[var(--text-muted)] sm:inline">
              Mestrado em Direito · Uma decisão de cada vez
            </span>
          </div>

          {/* Navegação desktop (4 separadores) */}
          <nav
            aria-label="Navegação principal"
            className="hidden items-center gap-1 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] p-1 sm:flex"
          >
            {TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className="btn-tactile inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--accent-primary)' : 'transparent',
                    color: active ? 'var(--accent-primary-text)' : 'var(--text-muted)',
                  }}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {tab.label}
                </button>
              );
            })}
          </nav>

          {/* Ações discretas no topo: Ver tour + Definições */}
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setManualTourOpen(true)}
              aria-label="Ver tour"
              title="Ver tour guiado"
              className="btn-tactile inline-flex h-9 items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-3 text-xs font-medium text-[var(--text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--text-main)] cursor-pointer"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>Ver tour</span>
            </button>

            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              aria-label="Abrir definições"
              title="Definições"
              className="btn-tactile inline-flex h-9 w-9 items-center justify-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] text-[var(--text-muted)] hover:border-[var(--accent-primary)] hover:text-[var(--text-main)] cursor-pointer"
            >
              <Settings className="h-4 w-4" />
            </button>
          </div>
        </div>
      </header>

      {/* Conteúdo principal */}
      <main className="flex-1 px-4 pt-6 pb-24 sm:px-6 sm:pt-10 sm:pb-12">
        <div key={activeTab} className="animate-gentle">
          {activeTab === 'agora' && (
            <AgoraView
              tasks={state.tasks}
              completedTasks={state.completedTasks ?? []}
              activeTask={activeTask}
              onAddTask={addTask}
              onSelectTask={selectActiveTask}
              onMoveTask={moveTask}
              onDeleteTask={deleteTask}
              onRestoreTask={restoreTask}
              onReopenCompleted={reopenCompletedTask}
              onUpdateTaskDetails={updateTaskDetails}
              onSetTaskSteps={setTaskSteps}
              onCompleteStep={completeCurrentMicroStep}
              onCompleteTask={completeTask}
              onGoToDesbloquear={() => setActiveTab('desbloquear')}
              onCelebrate={triggerCelebrate}
            />
          )}

          {activeTab === 'temas' && (
            <TemasView
              sessions={state.topicSessions}
              activeSession={activeSession}
              onCreateSession={createTopicSession}
              onSelectSession={selectTopicSession}
              onAddTopics={addTopicsToSession}
              onRemoveTopic={removeTopicFromSession}
              onUpdateScores={updateTopicScores}
              onSetWinner={setSessionWinner}
              onSendWinnerToAgora={handleSendTopicToAgora}
              onSendDocStepToAgora={handleSendDocStepToAgora}
              onSendDocTopicToTemas={handleSendDocTopicToTemas}
              onCelebrate={triggerCelebrate}
            />
          )}

          {activeTab === 'desbloquear' && (
            <DesbloquearView
              onSendToAgora={handleSendBreakdownToAgora}
              onSendDocStepToAgora={handleSendDocStepToAgora}
              onSendDocTopicToTemas={handleSendDocTopicToTemas}
              onCelebrate={triggerCelebrate}
            />
          )}

          {activeTab === 'sortear' && (
            <SortearView
              options={state.rouletteOptions}
              onAddOption={addRouletteOption}
              onRemoveOption={removeRouletteOption}
              onReplaceOptions={replaceRouletteOptions}
              onSendToAgora={handleSendRouletteToAgora}
              onCelebrate={triggerCelebrate}
            />
          )}
        </div>

        {/* Rodapé discreto quando existem exemplos carregados manualmente */}
        {state.hasSeedExamples && hasAnyData && (
          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={clearSeedExamples}
              className="text-xs text-[var(--text-muted)] underline-offset-4 hover:text-[var(--text-main)] hover:underline cursor-pointer"
            >
              Limpar exemplos e começar de raiz
            </button>
          </div>
        )}
      </main>

      {/* Navegação fixa inferior em mobile (exatamente 4 separadores) */}
      <nav
        aria-label="Navegação mobile"
        className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--border-subtle)] bg-[var(--bg-card)]/95 backdrop-blur-md sm:hidden"
      >
        <div className="grid grid-cols-4">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id)}
                className="flex flex-col items-center justify-center gap-1 py-2.5 text-[11px] font-medium transition-colors cursor-pointer"
                style={{
                  color: active ? 'var(--accent-primary)' : 'var(--text-muted)',
                }}
              >
                <Icon className={`h-4 w-4 transition-transform ${active ? 'scale-110' : ''}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>
      </nav>

      <TourModal
        open={tourOpen}
        onFinish={handleCloseTour}
        onPreviewTab={setActiveTab}
        onCelebrate={triggerCelebrate}
      />

      <SetPasswordModal
        open={mustSetPasswordOpen}
        userEmail={authUser.email}
        onSuccess={(updatedUser) => setAuthUser(updatedUser)}
        onCelebrate={triggerCelebrate}
      />

      <SettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onOpenTour={() => setManualTourOpen(true)}
        userEmail={authUser.email}
        onLogout={handleLogout}
        darkMode={state.darkMode}
        onToggleDarkMode={toggleDarkMode}
        hasAnyData={hasAnyData}
        onClearExamples={clearSeedExamples}
        onRestoreExamples={restoreSeedExamples}
        onExportJson={exportBackupJson}
        onImportJson={importBackupJson}
      />
    </div>
  );
}

export default App;
