import { z } from 'zod';
import { Type, type Schema } from '@google/genai';

export const EnergySchema = z.enum(['baixa', 'media', 'alta']);
export type EnergyLevel = z.infer<typeof EnergySchema>;

// 1. Breakdown
export const BreakdownRequestSchema = z.object({
  taskTitle: z.string().trim().min(2, 'Indica o título da tarefa (mínimo 2 caracteres).').max(240),
  context: z.string().trim().max(500).optional(),
  energy: EnergySchema.optional(),
  previousSteps: z.array(z.string().trim().max(220)).max(8).optional(),
});

export const BreakdownStepSchema = z.object({
  title: z.string().trim().min(2).max(200),
  minutes: z.number().int().min(1).max(30),
});

export const BreakdownPayloadSchema = z.object({
  encouragement: z.string().trim().min(4).max(280),
  steps: z.array(BreakdownStepSchema).min(3).max(5),
});

export type BreakdownRequest = z.infer<typeof BreakdownRequestSchema>;
export type BreakdownResponse = z.infer<typeof BreakdownPayloadSchema> & {
  source: 'gemini' | 'fallback';
  modelUsed?: string;
};

export const BreakdownGeminiSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    encouragement: {
      type: Type.STRING,
      description: 'Uma frase curta, calma e acolhedora em PT-PT para ajudar a começar sem pressão.',
    },
    steps: {
      type: Type.ARRAY,
      description: 'Entre 3 e 5 micro-passos concretos. O passo 1 tem de durar 2 a 3 minutos.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING, description: 'Ação concreta em PT-PT.' },
          minutes: { type: Type.INTEGER, description: 'Duração estimada em minutos (2-3 no passo 1, 5-15 nos seguintes).' },
        },
        required: ['title', 'minutes'],
      },
    },
  },
  required: ['encouragement', 'steps'],
};

// 2. Topics
export const TopicsRequestSchema = z.object({
  area: z.string().trim().min(2, 'Indica a área jurídica (mínimo 2 caracteres).').max(200),
  constraints: z.string().trim().max(400).optional(),
});

export const TopicProposalSchema = z.object({
  title: z.string().trim().min(4).max(200),
  researchQuestion: z.string().trim().min(8).max(320),
  sourcesHint: z.string().trim().min(6).max(320),
  suggestedScores: z.object({
    sources: z.number().int().min(1).max(5),
    feasibility: z.number().int().min(1).max(5),
  }),
});

export const TopicsPayloadSchema = z.object({
  proposals: z.array(TopicProposalSchema).length(4),
});

export type TopicsRequest = z.infer<typeof TopicsRequestSchema>;
export type TopicProposal = z.infer<typeof TopicProposalSchema>;
export type TopicsResponse = z.infer<typeof TopicsPayloadSchema> & {
  source: 'gemini' | 'fallback';
  modelUsed?: string;
};

export const TopicsGeminiSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    proposals: {
      type: Type.ARRAY,
      description: 'Exatamente 4 propostas bem delimitadas de temas de Mestrado em Direito em Portugal.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          researchQuestion: { type: Type.STRING },
          sourcesHint: { type: Type.STRING },
          suggestedScores: {
            type: Type.OBJECT,
            properties: {
              sources: { type: Type.INTEGER },
              feasibility: { type: Type.INTEGER },
            },
            required: ['sources', 'feasibility'],
          },
        },
        required: ['title', 'researchQuestion', 'sourcesHint', 'suggestedScores'],
      },
    },
  },
  required: ['proposals'],
};

// 3. Tiebreak
export const TiebreakRequestSchema = z.object({
  topicA: z.string().trim().min(2, 'Indica o tema A.').max(240),
  topicB: z.string().trim().min(2, 'Indica o tema B.').max(240),
  previousQuestions: z.array(z.string().trim().max(340)).max(12).optional(),
});

export const TiebreakPayloadSchema = z.object({
  decidingQuestion: z.string().trim().min(8).max(320),
  optionALean: z.string().trim().min(6).max(240),
  optionBLean: z.string().trim().min(6).max(240),
});

export type TiebreakRequest = z.infer<typeof TiebreakRequestSchema>;
export type TiebreakResponse = z.infer<typeof TiebreakPayloadSchema> & {
  source: 'gemini' | 'fallback';
  modelUsed?: string;
};

export const TiebreakGeminiSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    decidingQuestion: {
      type: Type.STRING,
      description: '1 única pergunta fechada e reveladora para desempatar entre A e B.',
    },
    optionALean: {
      type: Type.STRING,
      description: 'Indicação curta do que aponta para a Opção A.',
    },
    optionBLean: {
      type: Type.STRING,
      description: 'Indicação curta do que aponta para a Opção B.',
    },
  },
  required: ['decidingQuestion', 'optionALean', 'optionBLean'],
};

// 4. Pick Next
export const PickNextTaskItemSchema = z.object({
  id: z.string().min(1),
  title: z.string().trim().min(1).max(240),
  effortMinutes: z.number().int().min(1).max(240),
  deadline: z.string().trim().max(60).optional(),
});

export const PickNextRequestSchema = z.object({
  tasks: z.array(PickNextTaskItemSchema).min(1, 'A fila não tem tarefas disponíveis.').max(30),
  availableMinutes: z.number().int().min(5).max(240),
  energy: EnergySchema,
  rejectedTaskId: z.string().min(1).optional(),
  disagreementReason: z.string().trim().max(300).optional(),
});

export const PickNextPayloadSchema = z.object({
  chosenTaskId: z.string().min(1),
  reason: z.string().trim().min(6).max(260),
});

export type PickNextRequest = z.infer<typeof PickNextRequestSchema>;
export type PickNextResponse = z.infer<typeof PickNextPayloadSchema> & {
  source: 'gemini' | 'fallback';
  modelUsed?: string;
};

export const PickNextGeminiSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    chosenTaskId: {
      type: Type.STRING,
      description: 'O id exato de uma das tarefas recebidas.',
    },
    reason: {
      type: Type.STRING,
      description: 'Justificação calma de 1 frase em PT-PT explicando porque esta tarefa encaixa agora.',
    },
  },
  required: ['chosenTaskId', 'reason'],
};

// 5. Analyze Document (.md convertido no cliente)
export const AnalyzeDocGoalSchema = z.enum(['tema', 'tarefa', 'leitura']);
export type AnalyzeDocGoal = z.infer<typeof AnalyzeDocGoalSchema>;

export const AnalyzeDocRequestSchema = z.object({
  fileName: z.string().trim().min(1).max(180),
  markdownContent: z
    .string()
    .trim()
    .min(20, 'O documento parece vazio ou demasiado curto para analisar.')
    .max(35000),
  goal: AnalyzeDocGoalSchema.optional(),
});

export const AnalyzeDocPayloadSchema = z.object({
  shortSummary: z.string().trim().min(10).max(500),
  decisionAngle: z.string().trim().min(8).max(280),
  keyPoints: z.array(z.string().trim().min(4).max(200)).min(2).max(4),
  suggestedNextStep: z.string().trim().min(6).max(200),
  suggestedTopicTitle: z.string().trim().min(4).max(180).optional(),
});

export type AnalyzeDocRequest = z.infer<typeof AnalyzeDocRequestSchema>;
export type AnalyzeDocResponse = z.infer<typeof AnalyzeDocPayloadSchema> & {
  source: 'gemini' | 'fallback';
  modelUsed?: string;
};

export const AnalyzeDocGeminiSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    shortSummary: {
      type: Type.STRING,
      description: 'Resumo muito breve (2 a 3 frases diretas em PT-PT) focado no essencial do documento.',
    },
    decisionAngle: {
      type: Type.STRING,
      description: '1 frase objetiva a explicar como este documento ajuda a decidir ou avançar hoje.',
    },
    keyPoints: {
      type: Type.ARRAY,
      description: 'Entre 2 e 4 pontos-chave curtos e acionáveis.',
      items: { type: Type.STRING },
    },
    suggestedNextStep: {
      type: Type.STRING,
      description: '1 próximo passo concreto de 10-25 minutos para colocar no Modo Agora.',
    },
    suggestedTopicTitle: {
      type: Type.STRING,
      description: '1 título curto de tema jurídico caso a estudante queira levá-lo para o separador Temas.',
    },
  },
  required: ['shortSummary', 'decisionAngle', 'keyPoints', 'suggestedNextStep', 'suggestedTopicTitle'],
};

// 6. Decide Option (Sortear — Decidir por mim + Discordância)
export const DecideOptionItemSchema = z.object({
  id: z.string().min(1),
  label: z.string().trim().min(1).max(240),
});

export const DecideOptionRequestSchema = z.object({
  options: z.array(DecideOptionItemSchema).min(1, 'Adiciona pelo menos 1 opção.').max(20),
  previousOptionId: z.string().min(1).optional(),
  disagreementReason: z.string().trim().max(360).optional(),
});

export const DecideOptionPayloadSchema = z.object({
  chosenOptionId: z.string().nullable(),
  reason: z.string().trim().min(6).max(320),
  conclusion: z.string().trim().min(6).max(360),
});

export type DecideOptionRequest = z.infer<typeof DecideOptionRequestSchema>;
export type DecideOptionResponse = z.infer<typeof DecideOptionPayloadSchema> & {
  source: 'gemini' | 'fallback';
  modelUsed?: string;
};

export const DecideOptionGeminiSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    chosenOptionId: {
      type: Type.STRING,
      nullable: true,
      description: 'O id exato de uma das opções fornecidas, ou null se nenhuma fizer sentido após o motivo dado.',
    },
    reason: {
      type: Type.STRING,
      description: 'Breve resumo (1-2 frases em PT-PT) do porquê desta escolha ou da leitura do motivo.',
    },
    conclusion: {
      type: Type.STRING,
      description: 'Conclusão calma e prática em 1-2 frases para a utilizadora avançar sem dúvidas.',
    },
  },
  required: ['chosenOptionId', 'reason', 'conclusion'],
};

// 7. Review Steps (Desbloquear — Revisão dos micro-passos editados pela utilizadora)
export const ReviewStepsRequestSchema = z.object({
  taskTitle: z.string().trim().min(2).max(240),
  steps: z.array(BreakdownStepSchema).min(1, 'Adiciona pelo menos 1 passo para rever.').max(8),
  energy: EnergySchema.optional(),
});

export const ReviewStepsPayloadSchema = z.object({
  reviewNote: z.string().trim().min(6).max(320),
  steps: z.array(BreakdownStepSchema).min(1).max(8),
});

export type ReviewStepsRequest = z.infer<typeof ReviewStepsRequestSchema>;
export type ReviewStepsResponse = z.infer<typeof ReviewStepsPayloadSchema> & {
  source: 'gemini' | 'fallback';
  modelUsed?: string;
};

export const ReviewStepsGeminiSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    reviewNote: {
      type: Type.STRING,
      description: 'Comentário breve e encorajador (1-2 frases em PT-PT) sobre a revisão feita aos micro-passos.',
    },
    steps: {
      type: Type.ARRAY,
      description: 'Lista revista dos micro-passos, mantendo a intenção da utilizadora mas garantindo passo 1 de 2-3 min e passos concretos.',
      items: {
        type: Type.OBJECT,
        properties: {
          title: { type: Type.STRING },
          minutes: { type: Type.INTEGER },
        },
        required: ['title', 'minutes'],
      },
    },
  },
  required: ['reviewNote', 'steps'],
};
