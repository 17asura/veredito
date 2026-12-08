import type {
  AiStatusResponse,
  AiTestResponse,
  AnalyzeDocGoal,
  AnalyzeDocResponse,
  AuthMeResponse,
  AuthUser,
  BreakdownResponse,
  DecideOptionResponse,
  EnergyLevel,
  PickNextResponse,
  ReviewStepsResponse,
  TiebreakResponse,
  TopicsResponse,
} from '../types/veredito';

async function requestJson<T>(url: string, options?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
    },
    ...options,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const message =
      typeof data?.error === 'string'
        ? data.error
        : `Pedido falhou (HTTP ${res.status}).`;
    throw new Error(message);
  }

  return data as T;
}

export const api = {
  // Autenticação
  getAuthMe(): Promise<AuthMeResponse> {
    return requestJson<AuthMeResponse>('/api/auth/me');
  },

  login(payload: { email: string; password: string }): Promise<{ user: AuthUser }> {
    return requestJson<{ user: AuthUser }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  changePassword(payload: {
    newPassword: string;
    confirmPassword: string;
  }): Promise<{ ok: boolean; user: AuthUser }> {
    return requestJson<{ ok: boolean; user: AuthUser }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  logout(): Promise<{ ok: boolean }> {
    return requestJson<{ ok: boolean }>('/api/auth/logout', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  // IA
  getAiStatus(): Promise<AiStatusResponse> {
    return requestJson<AiStatusResponse>('/api/ai/status');
  },

  testAiConnection(): Promise<AiTestResponse> {
    return requestJson<AiTestResponse>('/api/ai/test', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  },

  breakdownTask(payload: {
    taskTitle: string;
    context?: string;
    energy?: EnergyLevel;
    previousSteps?: string[];
  }): Promise<BreakdownResponse> {
    return requestJson<BreakdownResponse>('/api/ai/breakdown', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  generateTopics(payload: {
    area: string;
    constraints?: string;
  }): Promise<TopicsResponse> {
    return requestJson<TopicsResponse>('/api/ai/topics', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  tiebreakTopics(payload: {
    topicA: string;
    topicB: string;
    previousQuestions?: string[];
  }): Promise<TiebreakResponse> {
    return requestJson<TiebreakResponse>('/api/ai/tiebreak', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  pickNextTask(payload: {
    tasks: Array<{
      id: string;
      title: string;
      effortMinutes: number;
      deadline?: string;
    }>;
    availableMinutes: number;
    energy: EnergyLevel;
    rejectedTaskId?: string;
    disagreementReason?: string;
  }): Promise<PickNextResponse> {
    return requestJson<PickNextResponse>('/api/ai/pick-next', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  analyzeDocument(payload: {
    fileName: string;
    markdownContent: string;
    goal?: AnalyzeDocGoal;
  }): Promise<AnalyzeDocResponse> {
    return requestJson<AnalyzeDocResponse>('/api/ai/analyze-doc', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  decideOption(payload: {
    options: Array<{ id: string; label: string }>;
    previousOptionId?: string;
    disagreementReason?: string;
  }): Promise<DecideOptionResponse> {
    return requestJson<DecideOptionResponse>('/api/ai/decide-option', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },

  reviewSteps(payload: {
    taskTitle: string;
    steps: Array<{ title: string; minutes: number }>;
    energy?: EnergyLevel;
  }): Promise<ReviewStepsResponse> {
    return requestJson<ReviewStepsResponse>('/api/ai/review-steps', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
};
