import type { VereditoBackupData } from '../types/veredito';

export function createSeedData(tourCompleted = true): VereditoBackupData {
  const now = new Date().toISOString();

  return {
    version: 1,
    darkMode: false,
    tourCompleted,
    hasSeedExamples: true,
    tasks: [
      {
        id: 'seed-task-1',
        title: 'Delimitar a pergunta de investigação da dissertação em Direito Administrativo',
        effortMinutes: 25,
        deadline: 'Sexta-feira',
        createdAt: now,
        steps: [
          {
            id: 'seed-step-1',
            title: 'Abrir o documento de trabalho e escrever apenas 2 hipóteses de pergunta',
            minutes: 3,
            done: false,
          },
          {
            id: 'seed-step-2',
            title: 'Confirmar na DGSI se há acórdãos recentes do STA sobre o subtema mais específico',
            minutes: 10,
            done: false,
          },
          {
            id: 'seed-step-3',
            title: 'Escolher a pergunta mais estreita e riscar a outra sem remorsos',
            minutes: 7,
            done: false,
          },
        ],
      },
      {
        id: 'seed-task-2',
        title: 'Ler e anotar 2 acórdãos do TJUE sobre o AI Act e fundamentação administrativa',
        effortMinutes: 45,
        deadline: 'Próx. semana',
        createdAt: now,
      },
      {
        id: 'seed-task-3',
        title: 'Uniformizar as notas de rodapé da secção 1 (norma NP 405)',
        effortMinutes: 10,
        createdAt: now,
      },
    ],
    activeTaskId: 'seed-task-1',
    topicSessions: [
      {
        id: 'seed-session-1',
        name: 'Dissertação — Direito Público & Digital',
        area: 'Direito Administrativo',
        createdAt: now,
        candidates: [
          {
            id: 'seed-topic-1',
            title: 'Decisão administrativa automatizada e o dever de fundamentação no CPA',
            researchQuestion:
              'Como compatibilizar a opacidade algorítmica com a exigência constitucional e legal de fundamentação expressa?',
            sourcesHint: 'CPA, Regulamento (UE) sobre IA, doutrina portuguesa de Direito Administrativo.',
            scores: { interest: 4, sources: 4, feasibility: 4 },
            scoredByUser: true,
          },
          {
            id: 'seed-topic-2',
            title: 'Contratação pública ecológica e margens de discricionariedade na adjudicação',
            researchQuestion:
              'Até que ponto o Código dos Contratos Públicos permite ponderar critérios ambientais sem distorcer a concorrência?',
            sourcesHint: 'CCP, Diretivas Europeias de Contratação Pública e acórdãos do STA na DGSI.',
            scores: { interest: 3, sources: 5, feasibility: 5 },
            scoredByUser: true,
          },
          {
            id: 'seed-topic-3',
            title: 'Responsabilidade civil do Estado por omissão de fiscalização regulatória',
            researchQuestion:
              'Quando existe ilicitude e nexo de causalidade na inércia de entidades reguladoras independentes?',
            sourcesHint: 'Regime da RCEE e jurisprudência do Supremo Tribunal Administrativo.',
            scores: { interest: 4, sources: 4, feasibility: 3 },
            scoredByUser: false,
          },
        ],
      },
    ],
    activeSessionId: 'seed-session-1',
    rouletteOptions: [
      { id: 'seed-opt-1', label: 'Começar pela doutrina nacional (manual de referência)' },
      { id: 'seed-opt-2', label: 'Começar por 2 sumários na DGSI para sentir o problema prático' },
      { id: 'seed-opt-3', label: 'Fazer primeiro o esquema provisório de 3 pontos' },
    ],
  };
}

export function createEmptyData(darkMode = false, tourCompleted = false): VereditoBackupData {
  return {
    version: 1,
    darkMode,
    tourCompleted,
    hasSeedExamples: false,
    tasks: [],
    completedTasks: [],
    activeTaskId: null,
    topicSessions: [],
    activeSessionId: null,
    rouletteOptions: [],
  };
}
