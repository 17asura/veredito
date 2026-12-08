export type TabId = 'agora' | 'temas' | 'desbloquear' | 'sortear';

export type EnergyLevel = 'baixa' | 'media' | 'alta';
export type EffortMinutes = 10 | 25 | 45;
export type AiSource = 'gemini' | 'fallback';

export interface MicroStep {
  id: string;
  title: string;
  minutes: number;
  done: boolean;
}

export interface TaskItem {
  id: string;
  title: string;
  effortMinutes: EffortMinutes;
  deadline?: string;
  resumeNote?: string;
  steps?: MicroStep[];
  createdAt: string;
}

export interface CompletedTaskItem {
  id: string;
  title: string;
  effortMinutes: EffortMinutes;
  completedAt: string;
}

export interface TopicScores {
  interest: number;     // 1-5 (peso 40%)
  sources: number;      // 1-5 (peso 35%)
  feasibility: number;  // 1-5 (peso 25%)
}

export interface TopicCandidate {
  id: string;
  title: string;
  researchQuestion?: string;
  sourcesHint?: string;
  scores: TopicScores;
  scoredByUser?: boolean;
  source?: AiSource;
}

export interface TopicSession {
  id: string;
  name: string;
  area: string;
  candidates: TopicCandidate[];
  winnerId?: string;
  createdAt: string;
}

export interface RouletteOption {
  id: string;
  label: string;
}

export interface VereditoBackupData {
  version: 1;
  darkMode: boolean;
  tourCompleted: boolean;
  hasSeedExamples: boolean;
  tasks: TaskItem[];
  completedTasks?: CompletedTaskItem[];
  activeTaskId: string | null;
  topicSessions: TopicSession[];
  activeSessionId: string | null;
  rouletteOptions: RouletteOption[];
}

export interface AiStatusResponse {
  configured: boolean;
  model: string;
  flashModels?: string[];
}

export interface AiTestResponse {
  ok: boolean;
  configured: boolean;
  model: string;
  flashModels?: string[];
  message: string;
  latencyMs?: number;
}

export interface BreakdownResponse {
  source: AiSource;
  modelUsed?: string;
  encouragement: string;
  steps: Array<{ title: string; minutes: number }>;
}

export interface TopicsResponse {
  source: AiSource;
  modelUsed?: string;
  proposals: Array<{
    title: string;
    researchQuestion: string;
    sourcesHint: string;
    suggestedScores: {
      sources: number;
      feasibility: number;
    };
  }>;
}

export interface TiebreakResponse {
  source: AiSource;
  modelUsed?: string;
  decidingQuestion: string;
  optionALean: string;
  optionBLean: string;
}

export interface PickNextResponse {
  source: AiSource;
  modelUsed?: string;
  chosenTaskId: string;
  reason: string;
}

export interface AuthUser {
  email: string;
  mustChangePassword: boolean;
}

export interface AuthMeResponse {
  authenticated: boolean;
  user?: AuthUser;
}

export type AnalyzeDocGoal = 'tema' | 'tarefa' | 'leitura';

export interface AnalyzeDocResponse {
  source: AiSource;
  modelUsed?: string;
  shortSummary: string;
  decisionAngle: string;
  keyPoints: string[];
  suggestedNextStep: string;
  suggestedTopicTitle?: string;
}

export interface DecideOptionResponse {
  source: AiSource;
  modelUsed?: string;
  chosenOptionId: string | null;
  reason: string;
  conclusion: string;
}

export interface ReviewStepsResponse {
  source: AiSource;
  modelUsed?: string;
  reviewNote: string;
  steps: Array<{ title: string; minutes: number }>;
}
