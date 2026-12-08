import { GoogleGenAI, type Schema } from '@google/genai';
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
  PickNextGeminiSchema,
  PickNextPayloadSchema,
  type PickNextRequest,
  type PickNextResponse,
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
  fallbackPickNext,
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

let clientInstance: GoogleGenAI | null = null;

function getClient(): GoogleGenAI | null {
  if (!env.isGeminiConfigured) {
    return null;
  }
  if (!clientInstance) {
    clientInstance = new GoogleGenAI({ apiKey: env.geminiApiKey });
  }
  return clientInstance;
}

async function callStructuredGemini<T>(
  prompt: string,
  responseSchema: Schema,
  zodSchema: z.ZodType<T>,
): Promise<T> {
  const client = getClient();
  if (!client) {
    throw new Error('GEMINI_NOT_CONFIGURED');
  }

  const response = await client.models.generateContent({
    model: env.geminiModel,
    contents: prompt,
    config: {
      systemInstruction: SYSTEM_INSTRUCTION_PT,
      responseMimeType: 'application/json',
      responseSchema,
      temperature: 0.35,
    },
  });

  const rawText = response.text?.trim();
  if (!rawText) {
    throw new Error('EMPTY_GEMINI_RESPONSE');
  }

  const parsedJson: unknown = JSON.parse(rawText);
  return zodSchema.parse(parsedJson);
}

export async function testGeminiConnection(): Promise<{
  ok: boolean;
  configured: boolean;
  model: string;
  message: string;
  latencyMs?: number;
}> {
  if (!env.isGeminiConfigured) {
    return {
      ok: false,
      configured: false,
      model: env.geminiModel,
      message: 'Chave API Gemini não configurada no servidor. O modo de fallback local está ativo.',
    };
  }

  const startedAt = Date.now();
  try {
    const client = getClient();
    if (!client) {
      throw new Error('Cliente não inicializado.');
    }

    const pingSchema = {
      type: BreakdownGeminiSchema.type,
      properties: {
        status: { type: BreakdownGeminiSchema.properties!.encouragement.type },
      },
      required: ['status'],
    } as Schema;

    await client.models.generateContent({
      model: env.geminiModel,
      contents: 'Responde apenas com status "ok" em JSON.',
      config: {
        systemInstruction: SYSTEM_INSTRUCTION_PT,
        responseMimeType: 'application/json',
        responseSchema: pingSchema,
        temperature: 0,
      },
    });

    return {
      ok: true,
      configured: true,
      model: env.geminiModel,
      latencyMs: Date.now() - startedAt,
      message: 'Ligação à API Gemini validada com sucesso.',
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Erro desconhecido';
    const isQuota = message.includes('429') || message.toLowerCase().includes('quota') || message.toLowerCase().includes('rate');
    return {
      ok: false,
      configured: true,
      model: env.geminiModel,
      latencyMs: Date.now() - startedAt,
      message: isQuota
        ? 'Limite de pedidos (429) atingido na API Gemini. O fallback local mantém a app funcional.'
        : `Não foi possível validar o modelo "${env.geminiModel}". O fallback local mantém a app funcional.`,
    };
  }
}

export async function generateBreakdown(input: BreakdownRequest): Promise<BreakdownResponse> {
  if (!env.isGeminiConfigured) {
    return fallbackBreakdown(input);
  }

  const energyNote = input.energy ? `Energia atual da estudante: ${input.energy}.` : 'Energia atual: média.';
  const contextNote = input.context ? `Contexto adicional: ${input.context}.` : '';

  const prompt = [
    `Tarefa a desbloquear: "${input.taskTitle}".`,
    contextNote,
    energyNote,
    'Gera entre 3 e 5 micro-passos concretos de 5 a 15 minutos adequados a uma estudante de Mestrado em Direito.',
    'REGRA OBRIGATÓRIA: O Passo 1 tem de ser ridiculamente fácil e durar apenas 2 ou 3 minutos (ex.: abrir o documento e escrever só o título) para quebrar a inércia inicial.',
  ]
    .filter(Boolean)
    .join('\n');

  try {
    const data = await callStructuredGemini(prompt, BreakdownGeminiSchema, BreakdownPayloadSchema);
    return {
      source: 'gemini',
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
    const data = await callStructuredGemini(prompt, TopicsGeminiSchema, TopicsPayloadSchema);
    return {
      source: 'gemini',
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

  const prompt = [
    `Tema A: "${input.topicA}"`,
    `Tema B: "${input.topicB}"`,
    'Gera 1 única pergunta fechada e reveladora que ajude a estudante a desempatar entre os dois temas finalistas sem entrar em análise excessiva.',
    'Inclui optionALean (quando a resposta aponta para A) e optionBLean (quando aponta para B).',
  ].join('\n');

  try {
    const data = await callStructuredGemini(prompt, TiebreakGeminiSchema, TiebreakPayloadSchema);
    return {
      source: 'gemini',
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

  const taskListText = input.tasks
    .map(
      (t) =>
        `- id="${t.id}" | título="${t.title}" | esforço=${t.effortMinutes}m${t.deadline ? ` | prazo="${t.deadline}"` : ''}`,
    )
    .join('\n');

  const prompt = [
    `Tempo disponível agora: ${input.availableMinutes} minutos.`,
    `Nível de energia atual: ${input.energy}.`,
    'Lista de tarefas candidatas:',
    taskListText,
    'Escolhe exatamente 1 tarefa da lista acima (usa o id exato) adequada ao tempo e energia atuais, e escreve 1 frase calma a justificar.',
  ].join('\n');

  try {
    const data = await callStructuredGemini(prompt, PickNextGeminiSchema, PickNextPayloadSchema);
    const exists = input.tasks.some((t) => t.id === data.chosenTaskId);
    if (!exists) {
      return fallbackPickNext(input);
    }
    return {
      source: 'gemini',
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
    const data = await callStructuredGemini(prompt, AnalyzeDocGeminiSchema, AnalyzeDocPayloadSchema);
    return {
      source: 'gemini',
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
