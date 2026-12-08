import { useCallback, useEffect, useMemo, useState } from 'react';
import { createEmptyData, createSeedData } from '../data/seedData';
import type {
  EffortMinutes,
  MicroStep,
  RouletteOption,
  TaskItem,
  TopicCandidate,
  TopicScores,
  TopicSession,
  VereditoBackupData,
} from '../types/veredito';

const BASE_STORAGE_KEY = 'veredito_state_v1';

function getStorageKey(userEmail?: string | null): string {
  if (!userEmail) return BASE_STORAGE_KEY;
  return `${BASE_STORAGE_KEY}_${userEmail.trim().toLowerCase()}`;
}

function createId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

function loadInitialState(storageKey: string): VereditoBackupData {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) {
      return createEmptyData(false, false);
    }
    const parsed = JSON.parse(raw) as Partial<VereditoBackupData>;
    if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.tasks)) {
      return createEmptyData(false, false);
    }
    return {
      version: 1,
      darkMode: Boolean(parsed.darkMode),
      tourCompleted: typeof parsed.tourCompleted === 'boolean' ? parsed.tourCompleted : true,
      hasSeedExamples: Boolean(parsed.hasSeedExamples),
      tasks: parsed.tasks,
      completedTasks: Array.isArray(parsed.completedTasks) ? parsed.completedTasks : [],
      activeTaskId: parsed.activeTaskId ?? parsed.tasks[0]?.id ?? null,
      topicSessions: Array.isArray(parsed.topicSessions) ? parsed.topicSessions : [],
      activeSessionId:
        parsed.activeSessionId ??
        (Array.isArray(parsed.topicSessions) ? parsed.topicSessions[0]?.id ?? null : null),
      rouletteOptions: Array.isArray(parsed.rouletteOptions) ? parsed.rouletteOptions : [],
    };
  } catch {
    return createEmptyData(false, false);
  }
}

export function useVereditoStore(userEmail?: string | null) {
  const storageKey = getStorageKey(userEmail);
  const [state, setState] = useState<VereditoBackupData>(() => loadInitialState(storageKey));

  useEffect(() => {
    setState(loadInitialState(storageKey));
  }, [storageKey]);

  useEffect(() => {
    try {
      localStorage.setItem(storageKey, JSON.stringify(state));
    } catch {
      // Ignora falhas de quota em localStorage
    }
  }, [state, storageKey]);

  useEffect(() => {
    const root = document.documentElement;
    if (state.darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [state.darkMode]);

  const activeTask = useMemo(
    () => state.tasks.find((t) => t.id === state.activeTaskId) ?? state.tasks[0] ?? null,
    [state.tasks, state.activeTaskId],
  );

  const activeSession = useMemo(
    () =>
      state.topicSessions.find((s) => s.id === state.activeSessionId) ??
      state.topicSessions[0] ??
      null,
    [state.topicSessions, state.activeSessionId],
  );

  const toggleDarkMode = useCallback(() => {
    setState((prev) => ({ ...prev, darkMode: !prev.darkMode }));
  }, []);

  const markTourCompleted = useCallback(() => {
    setState((prev) => ({ ...prev, tourCompleted: true }));
  }, []);

  const clearSeedExamples = useCallback(() => {
    setState((prev) => createEmptyData(prev.darkMode, prev.tourCompleted));
  }, []);

  const restoreSeedExamples = useCallback(() => {
    setState((prev) => ({
      ...createSeedData(prev.tourCompleted),
      darkMode: prev.darkMode,
    }));
  }, []);

  const exportBackupJson = useCallback((): string => {
    return JSON.stringify(state, null, 2);
  }, [state]);

  const importBackupJson = useCallback((jsonText: string): { ok: boolean; message: string } => {
    try {
      const parsed = JSON.parse(jsonText) as Partial<VereditoBackupData>;
      if (!parsed || parsed.version !== 1 || !Array.isArray(parsed.tasks)) {
        return { ok: false, message: 'O ficheiro não corresponde a um backup válido do Veredito.' };
      }
      const next: VereditoBackupData = {
        version: 1,
        darkMode: Boolean(parsed.darkMode),
        tourCompleted: typeof parsed.tourCompleted === 'boolean' ? parsed.tourCompleted : true,
        hasSeedExamples: Boolean(parsed.hasSeedExamples),
        tasks: parsed.tasks,
        completedTasks: Array.isArray(parsed.completedTasks) ? parsed.completedTasks : [],
        activeTaskId: parsed.activeTaskId ?? parsed.tasks[0]?.id ?? null,
        topicSessions: Array.isArray(parsed.topicSessions) ? parsed.topicSessions : [],
        activeSessionId:
          parsed.activeSessionId ??
          (Array.isArray(parsed.topicSessions) ? parsed.topicSessions[0]?.id ?? null : null),
        rouletteOptions: Array.isArray(parsed.rouletteOptions) ? parsed.rouletteOptions : [],
      };
      setState(next);
      return { ok: true, message: 'Backup importado com sucesso.' };
    } catch {
      return { ok: false, message: 'Não foi possível ler o ficheiro JSON selecionado.' };
    }
  }, []);

  // --- Gestão de Tarefas (Agora & Desbloquear) ---
  const addTask = useCallback(
    (input: {
      title: string;
      effortMinutes: EffortMinutes;
      deadline?: string;
      steps?: Array<{ title: string; minutes: number }>;
      makeActive?: boolean;
    }): TaskItem => {
      const newTask: TaskItem = {
        id: createId('task'),
        title: input.title.trim(),
        effortMinutes: input.effortMinutes,
        deadline: input.deadline?.trim() || undefined,
        createdAt: new Date().toISOString(),
        steps: input.steps?.map((s) => ({
          id: createId('step'),
          title: s.title,
          minutes: s.minutes,
          done: false,
        })),
      };

      setState((prev) => {
        const nextTasks = input.makeActive ? [newTask, ...prev.tasks] : [...prev.tasks, newTask];
        return {
          ...prev,
          tasks: nextTasks,
          activeTaskId: input.makeActive || !prev.activeTaskId ? newTask.id : prev.activeTaskId,
        };
      });

      return newTask;
    },
    [],
  );

  const selectActiveTask = useCallback((taskId: string) => {
    setState((prev) => ({ ...prev, activeTaskId: taskId }));
  }, []);

  const deleteTask = useCallback((taskId: string) => {
    setState((prev) => {
      const remaining = prev.tasks.filter((t) => t.id !== taskId);
      const nextActive =
        prev.activeTaskId === taskId ? remaining[0]?.id ?? null : prev.activeTaskId;
      return { ...prev, tasks: remaining, activeTaskId: nextActive };
    });
  }, []);

  const moveTask = useCallback((taskId: string, direction: 'up' | 'down') => {
    setState((prev) => {
      const idx = prev.tasks.findIndex((t) => t.id === taskId);
      if (idx === -1) return prev;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= prev.tasks.length) return prev;
      const copy = [...prev.tasks];
      const [item] = copy.splice(idx, 1);
      copy.splice(targetIdx, 0, item);
      return { ...prev, tasks: copy };
    });
  }, []);

  const setTaskSteps = useCallback(
    (taskId: string, steps: Array<{ title: string; minutes: number }>) => {
      const mapped: MicroStep[] = steps.map((s) => ({
        id: createId('step'),
        title: s.title,
        minutes: s.minutes,
        done: false,
      }));
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, steps: mapped } : t)),
      }));
    },
    [],
  );

  const completeCurrentMicroStep = useCallback((taskId: string): { allDone: boolean } => {
    let allDone = false;
    setState((prev) => {
      const target = prev.tasks.find((t) => t.id === taskId);
      if (!target || !target.steps || target.steps.length === 0) {
        return prev;
      }
      const nextPendingIdx = target.steps.findIndex((s) => !s.done);
      if (nextPendingIdx === -1) {
        allDone = true;
        return prev;
      }
      const updatedSteps = target.steps.map((s, idx) =>
        idx === nextPendingIdx ? { ...s, done: true } : s,
      );
      allDone = updatedSteps.every((s) => s.done);
      return {
        ...prev,
        tasks: prev.tasks.map((t) => (t.id === taskId ? { ...t, steps: updatedSteps } : t)),
      };
    });
    return { allDone };
  }, []);

  const completeTask = useCallback((taskId: string) => {
    setState((prev) => {
      const doneTask = prev.tasks.find((t) => t.id === taskId);
      const remaining = prev.tasks.filter((t) => t.id !== taskId);
      const nextCompleted = doneTask
        ? [
            {
              id: doneTask.id,
              title: doneTask.title,
              effortMinutes: doneTask.effortMinutes,
              completedAt: new Date().toISOString(),
            },
            ...(prev.completedTasks ?? []).filter((c) => c.id !== doneTask.id),
          ].slice(0, 15)
        : prev.completedTasks ?? [];

      return {
        ...prev,
        tasks: remaining,
        completedTasks: nextCompleted,
        activeTaskId: remaining[0]?.id ?? null,
      };
    });
  }, []);

  const restoreTask = useCallback((task: TaskItem, removeFromCompleted = true) => {
    setState((prev) => {
      const exists = prev.tasks.some((t) => t.id === task.id);
      const nextTasks = exists ? prev.tasks : [task, ...prev.tasks];
      const nextCompleted = removeFromCompleted
        ? (prev.completedTasks ?? []).filter((c) => c.id !== task.id)
        : prev.completedTasks ?? [];
      return {
        ...prev,
        tasks: nextTasks,
        completedTasks: nextCompleted,
        activeTaskId: task.id,
      };
    });
  }, []);

  const reopenCompletedTask = useCallback((completedId: string) => {
    setState((prev) => {
      const found = (prev.completedTasks ?? []).find((c) => c.id === completedId);
      if (!found) return prev;
      const reopened: TaskItem = {
        id: found.id,
        title: found.title,
        effortMinutes: found.effortMinutes,
        createdAt: new Date().toISOString(),
      };
      return {
        ...prev,
        tasks: [reopened, ...prev.tasks],
        completedTasks: (prev.completedTasks ?? []).filter((c) => c.id !== completedId),
        activeTaskId: reopened.id,
      };
    });
  }, []);

  const updateTaskDetails = useCallback(
    (taskId: string, patch: { title?: string; deadline?: string; resumeNote?: string }) => {
      setState((prev) => ({
        ...prev,
        tasks: prev.tasks.map((t) =>
          t.id === taskId
            ? {
                ...t,
                title: patch.title !== undefined ? patch.title.trim() || t.title : t.title,
                deadline:
                  patch.deadline !== undefined
                    ? patch.deadline.trim() || undefined
                    : t.deadline,
                resumeNote:
                  patch.resumeNote !== undefined
                    ? patch.resumeNote.trim() || undefined
                    : t.resumeNote,
              }
            : t,
        ),
      }));
    },
    [],
  );

  // --- Gestão de Sessões de Temas ---
  const createTopicSession = useCallback((name: string, area: string) => {
    const session: TopicSession = {
      id: createId('sess'),
      name: name.trim(),
      area: area.trim() || 'Direito',
      candidates: [],
      createdAt: new Date().toISOString(),
    };
    setState((prev) => ({
      ...prev,
      topicSessions: [session, ...prev.topicSessions],
      activeSessionId: session.id,
    }));
    return session;
  }, []);

  const selectTopicSession = useCallback((sessionId: string) => {
    setState((prev) => ({ ...prev, activeSessionId: sessionId }));
  }, []);

  const addTopicsToSession = useCallback(
    (
      sessionId: string,
      items: Array<{
        title: string;
        researchQuestion?: string;
        sourcesHint?: string;
        scores?: Partial<TopicScores>;
        source?: 'gemini' | 'fallback';
      }>,
    ) => {
      setState((prev) => ({
        ...prev,
        topicSessions: prev.topicSessions.map((s) => {
          if (s.id !== sessionId) return s;
          const remainingSlots = Math.max(0, 8 - s.candidates.length);
          const toAdd: TopicCandidate[] = items.slice(0, remainingSlots).map((item) => ({
            id: createId('topic'),
            title: item.title.trim(),
            researchQuestion: item.researchQuestion,
            sourcesHint: item.sourcesHint,
            source: item.source,
            scoredByUser: false,
            scores: {
              interest: item.scores?.interest ?? 3,
              sources: item.scores?.sources ?? 3,
              feasibility: item.scores?.feasibility ?? 3,
            },
          }));
          return {
            ...s,
            winnerId: undefined,
            candidates: [...s.candidates, ...toAdd],
          };
        }),
      }));
    },
    [],
  );

  const removeTopicFromSession = useCallback((sessionId: string, topicId: string) => {
    setState((prev) => ({
      ...prev,
      topicSessions: prev.topicSessions.map((s) =>
        s.id === sessionId
          ? {
              ...s,
              winnerId: s.winnerId === topicId ? undefined : s.winnerId,
              candidates: s.candidates.filter((c) => c.id !== topicId),
            }
          : s,
      ),
    }));
  }, []);

  const updateTopicScores = useCallback(
    (sessionId: string, topicId: string, scores: TopicScores) => {
      setState((prev) => ({
        ...prev,
        topicSessions: prev.topicSessions.map((s) =>
          s.id === sessionId
            ? {
                ...s,
                candidates: s.candidates.map((c) =>
                  c.id === topicId ? { ...c, scores, scoredByUser: true } : c,
                ),
              }
            : s,
        ),
      }));
    },
    [],
  );

  const setSessionWinner = useCallback((sessionId: string, topicId: string | undefined) => {
    setState((prev) => ({
      ...prev,
      topicSessions: prev.topicSessions.map((s) =>
        s.id === sessionId ? { ...s, winnerId: topicId } : s,
      ),
    }));
  }, []);

  // --- Gestão do Módulo Sortear ---
  const addRouletteOption = useCallback((label: string) => {
    const clean = label.trim();
    if (!clean) return;
    const item: RouletteOption = { id: createId('opt'), label: clean };
    setState((prev) => ({
      ...prev,
      rouletteOptions: [...prev.rouletteOptions, item],
    }));
  }, []);

  const removeRouletteOption = useCallback((id: string) => {
    setState((prev) => ({
      ...prev,
      rouletteOptions: prev.rouletteOptions.filter((o) => o.id !== id),
    }));
  }, []);

  const replaceRouletteOptions = useCallback((labels: string[]) => {
    const items: RouletteOption[] = labels
      .map((l) => l.trim())
      .filter(Boolean)
      .map((label) => ({ id: createId('opt'), label }));
    setState((prev) => ({
      ...prev,
      rouletteOptions: items,
    }));
  }, []);

  return {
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
  };
}
