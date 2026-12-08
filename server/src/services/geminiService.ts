import { GoogleGenAI, Type, type Schema } from '@google/genai';
import { z } from 'zod';
import { env } from '../config/env.js';
import {
  AnalyzeDocGeminiSchema,
  AnalyzeDocPayloadSchema,
  type AnalyzeDocRequest,
  type AnalyzeDocResponse,
  BreakdownGeminiSchema,
  BreakdownPayloadSchema,
  type BreakdownRequest,
  type BreakdownResponse,
  DecideOptionGeminiSchema,
  DecideOptionPayloadSchema,
  type DecideOptionRequest,
  type DecideOptionResponse,
  PickNextGeminiSchema,
  PickNextPayloadSchema,
  type PickNextRequest,
  type PickNextResponse,
  ReviewStepsGeminiSchema,
  ReviewStepsPayloadSchema,
  type ReviewStepsRequest,
  type ReviewStepsResponse,
  TiebreakGeminiSchema,
  TiebreakPayloadSchema,
  type TiebreakRequest,
  type TiebreakResponse,
  TopicsGeminiSchema,
  TopicsPayloadSchema,
  type TopicsRequest,
  type TopicsResponse,
} from '../schemas/aiSchemas.js';
import {
  fallbackAnalyzeDoc,
  fallbackBreakdown,
  fallbackDecideOption,
  fallbackPickNext,
  fallbackReviewSteps,
  fallbackTiebreak,
  fallbackTopics,
} from './fallbackService.js';

const SYSTEM_INSTRUCTION_PT = [
  'És um orientador académico calmo de Mestrado em Direito em Portugal.',
  'Escreve sempre em Português Europeu (PT-PT), com tom adulto, acolhedor, claro e sem paternalismo.',
  'As tuas respostas devem ser curtas, diretas, acionáveis e desenhadas para reduzir a paralisia de decisão, sem introduções nem floreados.',
  'Nunca inventes números de acórdãos, processos ou citações jurisprudenciais fictícias.',
  'Responde estritamente no formato JSON pedido pelo esquema.',
].join(' ');

const PER_MODEL_TIMEOUT_MS = 9000;

let clientInstance: GoogleGenAI | null = null;
let lastHealthyModel: string | null = null;
const modelCooldownUntil = new Map<string, number>();
const modelsWithoutThinking = new Set<string>();

function getClient(): GoogleGenAI | null {
  if (!env.isGeminiConfigured) {
    return null;
  }
  if (!clientInstance) {
    clientInstance = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return clientInstance;
}

export function getActiveFlashModel(): string {
  return lastHealthyModel ?? env.geminiModel;
}

function getOrderedFlashModels(): string[] {
  const now = Date.now();
  const available = env.geminiFlashModels.filter((m) => {
    const until = modelCooldownUntil.get(m);
    return !until || until <= now;
  });

  const pool = available.length > 0 ? available : [...env.geminiFlashModels];
  if (lastHealthyModel && pool.includes(lastHealthyModel)) {
    return [lastHealthyModel, ...pool.filter((m) => m !== lastHealthyModel)];
  }
  return pool;
}

function isInvalidKeyError(msg: string): boolean {
  const lower = msg.toLowerCase();
  return (
    lower.includes('api_key_invalid') ||
    lower.includes('api key not valid') ||
    lower.includes('permission_denied') ||
    lower.includes('401') ||
    lower.includes('403')
  );
}

function isThinkingUnsupportedError(msg: string): boolean {
  const lower = msg.toLowerCase();
  return lower.includes('thinking') && (lower.includes('400') || lower.includes('not support') || lower.includes('invalid'));
}

function recordModelFailure(model: string, errMsg: string) {
  const lower = errMsg.toLowerCase();
  const now = Date.now();

  if (lower.includes('404') || lower.includes('not_found') || lower.includes('not found')) {
    modelCooldownUntil.set(model, now + 30 * 60 * 1000); // 30 min se modelo não existir
  } else if (lower.includes('429') || lower.includes('quota') || lower.includes('rate') || lower.includes('resource_exhausted')) {
    modelCooldownUntil.set(model, now + 60 * 1000); // 60s em rate limit
  } else {
    modelCooldownUntil.set(model, now + 20 * 1000); // 20s em erro transitório / timeout
  }

  if (lastHealthyModel === model) {
    lastHealthyModel = null;
  }
}

async function generateWithTimeout(
  client: GoogleGenAI,
  model: string,
  prompt: string,
  responseSchema: Schema,
  temperature: number,
  useThinkingZero: boolean,
): Promise<string> {
  const config: Record<string, unknown> = {
    systemInstruction: SYSTEM_INSTRUCTION_PT,
    responseMimeType: 'application/json',
    responseSchema,
    temperature,
    maxOutputTokens: 1024,
    httpOptions: { timeout: PER_MODEL_TIMEOUT_MS },
  };

  if (useThinkingZero && !modelsWithoutThinking.has(model) && !model.includes('2.0')) {
    config.thinkingConfig = { thinkingBudget: 0 };
  }

  const callPromise = client.models.generateContent({
    model,
    contents: prompt,
    config,
  });

  const timeoutPromise = new Promise<never>((_, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`TIMEOUT_AFTER_${PER_MODEL_TIMEOUT_MS}MS`));
    }, PER_MODEL_TIMEOUT_MS + 500);
    timer.unref?.();
  });

  const response = await Promise.race([callPromise, timeoutPromise]);
  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('EMPTY_GEMINI_RESPONSE');
  }
  return rawText;
}

async function callStructuredGemini<T>(
  prompt: string,
  responseSchema: Schema,
  zodSchema: z.ZodType<T>,
  temperature = 0.25,
): Promise<{ data: T; model: string }> {
  const client = getClient();
  if (!client) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }

  const candidates = getOrderedFlashModels();
  let lastError: unknown;

  for (const model of candidates) {
    try {
      let rawText: string;
      try {
        rawText = await generateWithTimeout(client, model, prompt, responseSchema, temperature, true);
      } catch (innerErr) {
        const innerMsg = innerErr instanceof Error ? innerErr.message : String(innerErr);
        if (isThinkingUnsupportedError(innerMsg)) {
          modelsWithoutThinking.add(model);
          rawText = await generateWithTimeout(client, model, prompt, responseSchema, temperature, false);
        } else {
          throw innerErr;
        }
      }

      const parsedJson: unknown = JSON.parse(rawText);
      const data = zodSchema.parse(parsedJson);

      lastHealthyModel = model;
      modelCooldownUntil.delete(model);
      return { data, model };
    } catch (err) {
      lastError = err;
      const msg = err instanceof Error ? err.message : String(err);
      console.warn(`[Veredito AI] Falha no modelo "${model}": ${msg}`);

      if (isInvalidKeyError(msg)) {
        throw err;
      }

      recordModelFailure(model, msg);
    }
  }

  throw lastError instanceof Error ? lastError : new Error('ALL_FLASH_MODELS_FAILED');
}

export async function testGeminiConnection(): Promise<{
  ok: boolean;
  configured: boolean;
  model: string;
  flashModels: string[];
  message: string;
  latencyMs?: number;
}> {
  if (!env.isGeminiConfigured) {
    return {
      ok: false,
      configured: false,
      model: getActiveFlashModel(),
      flashModels: env.geminiFlashModels,
      message: 'Chave API Gemini não configurada no servidor. O modo de fallback local está ativo.',
    };
  }

  const startedAt = Date.now();
  try {
    const pingSchema: Schema = {
      type: Type.OBJECT,
      properties: {
        status: { type: Type.STRING },
      },
      required: ['status'],
    };

    const pingZod = z.object({ status: z.string().min(1) });
    const result = await callStructuredGemini(
      'Responde apenas com status "ok" em JSON.',
      pingSchema,
      pingZod,
      0,
    );

    return {
      ok: true,
      configured: true,
      model: result.model,
      flashModels: env.geminiFlashModels,
      latencyMs: Date.now() - startedAt,
      message: `Ligação validada com ${result.model}. Retry ativo em ${env.geminiFlashModels.length} modelos Flash.`,
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    const isQuota =
      message.includes('429') ||
      message.toLowerCase().includes('quota') ||
      message.toLowerCase().includes('rate');
    return {
      ok: false,
      configured: true,
      model: getActiveFlashModel(),
      flashModels: env.geminiFlashModels,
      latencyMs: Date.now() - startedAt,
      message: isQuota
        ? 'Limite de pedidos (429) atingido nos modelos Flash. O fallback local mantém a app funcional.'
        : 'Nenhum dos modelos Flash respondeu com esta chave. O fallback local mantém a app funcional.',
    };
  }
}

export async function generateBreakdown(input: BreakdownRequest): Promise<BreakdownResponse> {
  if (!env.isGeminiConfigured) {
    return fallbackBreakdown(input);
  }

  const energyNote = input.energy ? `Energia atual da estudante: ${input.energy}.` : 'Energia atual: média.';
  const contextNote = input.context ? `Contexto adicional: ${input.context}.` : '';
  const avoidPreviousNote =
    input.previousSteps && input.previousSteps.length > 0
      ? `IMPORTANTE: Já sugeriste estes passos antes (${input.previousSteps.join(' | ')}). Propõe agora uma abordagem e passos DIFERENTES e frescos.`
      : '';

  const prompt = [
    `Tarefa específica a desbloquear: "${input.taskTitle}".`,
    contextNote,
    energyNote,
    avoidPreviousNote,
    'Gera entre 3 e 5 micro-passos concretos de 5 a 15 minutos especificamente adaptados a esta tarefa de Mestrado em Direito (evita passos genéricos repetidos).',
    'REGRA OBRIGATÓRIA: O Passo 1 tem de ser ridiculamente fácil e durar apenas 2 ou 3 minutos para quebrar a inércia inicial.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const { data, model } = await callStructuredGemini(
      prompt,
      BreakdownGeminiSchema,
      BreakdownPayloadSchema,
      0.55,
    );
    return {
      source: 'gemini',
      modelUsed: model,
      encouragement: data.encouragement,
      steps: data.steps,
    };
  } catch (err) {
    console.warn('[Veredito AI] Fallback em /breakdown:', err instanceof Error ? err.message : err);
    return fallbackBreakdown(input);
  }
}

export async function generateTopics(input: TopicsRequest): Promise<TopicsResponse> {
  if (!env.isGeminiConfigured) {
    return fallbackTopics(input);
  }

  const constraintsNote = input.constraints ? `Restrições ou formato: ${input.constraints}.` : '';
  const prompt = [
    `Área jurídica: "${input.area}".`,
    constraintsNote,
    'Gera exatamente 4 propostas bem delimitadas de temas para trabalho ou dissertação de Mestrado em Direito em Portugal (contexto jurídico português e/ou europeu).',
    'Em sourcesHint, refere fontes realistas (ex.: DGSI, Tribunal Constitucional, TJUE, doutrina portuguesa aplicável) SEM inventar números de acórdãos fictícios.',
    'suggestedScores.sources e suggestedScores.feasibility devem ser inteiros entre 1 e 5.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const { data, model } = await callStructuredGemini(
      prompt,
      TopicsGeminiSchema,
      TopicsPayloadSchema,
    );
    return {
      source: 'gemini',
      modelUsed: model,
      proposals: data.proposals,
    };
  } catch (err) {
    console.warn('[Veredito AI] Fallback em /topics:', err instanceof Error ? err.message : err);
    return fallbackTopics(input);
  }
}

export async function generateTiebreak(input: TiebreakRequest): Promise<TiebreakResponse> {
  if (!env.isGeminiConfigured) {
    return fallbackTiebreak(input);
  }

  const avoidNote =
    input.previousQuestions && input.previousQuestions.length > 0
      ? `NÃO repitas nem parafraseies nenhuma destas perguntas anteriores:\n- ${input.previousQuestions.join('\n- ')}`
      : '';

  const prompt = [
    `Tema A: "${input.topicA}"`,
    `Tema B: "${input.topicB}"`,
    avoidNote,
    'Gera 1 única pergunta fechada, específica aos dois temas acima (ex.: foco em fontes DGSI/TJUE, delimitação, interesse de defesa oral, ou aplicabilidade prática) que ajude a desempatar sem análise excessiva.',
    'Inclui optionALean (quando a resposta aponta para A) e optionBLean (quando aponta para B).',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const { data, model } = await callStructuredGemini(
      prompt,
      TiebreakGeminiSchema,
      TiebreakPayloadSchema,
      0.65,
    );
    return {
      source: 'gemini',
      modelUsed: model,
      decidingQuestion: data.decidingQuestion,
      optionALean: data.optionALean,
      optionBLean: data.optionBLean,
    };
  } catch (err) {
    console.warn('[Veredito AI] Fallback em /tiebreak:', err instanceof Error ? err.message : err);
    return fallbackTiebreak(input);
  }
}

export async function generatePickNext(input: PickNextRequest): Promise<PickNextResponse> {
  if (!env.isGeminiConfigured) {
    return fallbackPickNext(input);
  }

  const candidateTasks =
    input.rejectedTaskId && input.tasks.length > 1
      ? input.tasks.filter((t) => t.id !== input.rejectedTaskId)
      : input.tasks;

  const taskListText = candidateTasks
    .map(
      (t) =>
        `- id="${t.id}" | título="${t.title}" | esforço=${t.effortMinutes}m${t.deadline ? ` | prazo="${t.deadline}"` : ''}`,
    )
    .join('\n');

  const disagreementNote = input.disagreementReason
    ? `A estudante discordou da sugestão anterior pelo seguinte motivo: "${input.disagreementReason}". Respeita esse motivo ao escolher uma alternativa e responde com empatia.`
    : '';

  const prompt = [
    `Tempo disponível agora: ${input.availableMinutes} minutos.`,
    `Nível de energia atual: ${input.energy}.`,
    disagreementNote,
    'Lista de tarefas candidatas:',
    taskListText,
    'Escolhe exatamente 1 tarefa da lista acima (usa o id exato) adequada ao tempo, energia e feedback atuais, e escreve 1 frase calma a justificar.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const { data, model } = await callStructuredGemini(
      prompt,
      PickNextGeminiSchema,
      PickNextPayloadSchema,
    );
    const exists = candidateTasks.some((t) => t.id === data.chosenTaskId);
    if (!exists) {
      return fallbackPickNext(input);
    }
    return {
      source: 'gemini',
      modelUsed: model,
      chosenTaskId: data.chosenTaskId,
      reason: data.reason,
    };
  } catch (err) {
    console.warn('[Veredito AI] Fallback em /pick-next:', err instanceof Error ? err.message : err);
    return fallbackPickNext(input);
  }
}

export async function generateAnalyzeDoc(input: AnalyzeDocRequest): Promise<AnalyzeDocResponse> {
  if (!env.isGeminiConfigured) {
    return fallbackAnalyzeDoc(input);
  }

  const goalLabel =
    input.goal === 'tema'
      ? 'escolher ou delimitar um tema de investigação'
      : input.goal === 'leitura'
        ? 'decidir se vale a pena ler o documento agora ou guardar para depois'
        : 'decidir que tarefa concreta fazer a seguir';

  const prompt = [
    `Documento enviado (convertido para Markdown): "${input.fileName}".`,
    `Objetivo da estudante com este documento: ${goalLabel}.`,
    'REGRA OBRIGATÓRIA: Faz um resumo MUITO BREVE (2 a 3 frases diretas no máximo) e 2 a 4 pontos curtos. O foco não é resumir tudo ao pormenor, mas sim ajudar a estudante a escolher e avançar sem sobrecarga.',
    '--- CONTEÚDO MARKDOWN ---',
    input.markdownContent.slice(0, 28000),
  ].join('\n\n');

  try {
    const { data, model } = await callStructuredGemini(
      prompt,
      AnalyzeDocGeminiSchema,
      AnalyzeDocPayloadSchema,
    );
    return {
      source: 'gemini',
      modelUsed: model,
      shortSummary: data.shortSummary,
      decisionAngle: data.decisionAngle,
      keyPoints: data.keyPoints,
      suggestedNextStep: data.suggestedNextStep,
      suggestedTopicTitle: data.suggestedTopicTitle,
    };
  } catch (err) {
    console.warn('[Veredito AI] Fallback em /analyze-doc:', err instanceof Error ? err.message : err);
    return fallbackAnalyzeDoc(input);
  }
}

export async function generateDecideOption(input: DecideOptionRequest): Promise<DecideOptionResponse> {
  if (!env.isGeminiConfigured) {
    return fallbackDecideOption(input);
  }

  const hasDisagreement = Boolean(input.disagreementReason && input.disagreementReason.trim().length > 0);
  const pool =
    input.previousOptionId && input.options.length > 1
      ? input.options.filter((o) => o.id !== input.previousOptionId)
      : input.options;

  const optionsText = pool.map((o) => `- id="${o.id}" | "${o.label}"`).join('\n');

  const prompt = hasDisagreement
    ? [
        'A estudante pediu para decidir entre opções do dia a dia, mas DISCORDOU da sugestão anterior.',
        `Motivo dado pela estudante: "${input.disagreementReason}".`,
        'Opções disponíveis:',
        optionsText,
        'Analisa com calma e empatia o motivo que ela deu. Se uma das opções restantes responder bem ao que ela sente, escolhe esse id; se nenhuma fizer sentido para o estado atual dela, devolve chosenOptionId=null e propõe uma conclusão prática (ex.: pausa curta ou ajuste).',
        'Escreve um breve resumo (reason) e uma conclusão clara (conclusion).',
      ].join('\n')
    : [
        'A estudante está indecisa entre estas opções e pediu "Decidir por mim":',
        optionsText,
        'Escolhe exatamente 1 opção (usa o id exato) e escreve um breve resumo (reason, 1-2 frases) explicando o porquê da escolha, mais uma conclusão curta e tranquilizadora (conclusion).',
      ].join('\n');

  try {
    const { data, model } = await callStructuredGemini(
      prompt,
      DecideOptionGeminiSchema,
      DecideOptionPayloadSchema,
    );
    const validId =
      data.chosenOptionId === null || pool.some((o) => o.id === data.chosenOptionId);
    if (!validId) {
      return fallbackDecideOption(input);
    }
    return {
      source: 'gemini',
      modelUsed: model,
      chosenOptionId: data.chosenOptionId,
      reason: data.reason,
      conclusion: data.conclusion,
    };
  } catch (err) {
    console.warn('[Veredito AI] Fallback em /decide-option:', err instanceof Error ? err.message : err);
    return fallbackDecideOption(input);
  }
}

export async function generateReviewSteps(input: ReviewStepsRequest): Promise<ReviewStepsResponse> {
  if (!env.isGeminiConfigured) {
    return fallbackReviewSteps(input);
  }

  const stepsText = input.steps
    .map((s, idx) => `${idx + 1}. "${s.title}" (${s.minutes} min)`)
    .join('\n');

  const prompt = [
    `Tarefa principal: "${input.taskTitle}".`,
    input.energy ? `Energia atual: ${input.energy}.` : '',
    'A estudante editou os micro-passos abaixo e pede a tua revisão ativa:',
    stepsText,
    'Revê estes micro-passos preservando a intenção dela: torna ações vagas em gestos concretos de Mestrado em Direito, divide ou reduz passos acima de 15 minutos, garante que o Passo 1 dura 2-3 minutos sem atrito e aperfeiçoa a ordem lógica se fizer sentido.',
    'Em reviewNote, explica em 1-2 frases exatamente o que afinaste ou validaste.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const { data, model } = await callStructuredGemini(
      prompt,
      ReviewStepsGeminiSchema,
      ReviewStepsPayloadSchema,
      0.4,
    );
    return {
      source: 'gemini',
      modelUsed: model,
      reviewNote: data.reviewNote,
      steps: data.steps,
    };
  } catch (err) {
    console.warn('[Veredito AI] Fallback em /review-steps:', err instanceof Error ? err.message : err);
    return fallbackReviewSteps(input);
  }
}
