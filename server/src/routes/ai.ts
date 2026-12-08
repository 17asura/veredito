import { Router, type Request, type Response } from 'express';
import { ZodError } from 'zod';
import { env } from '../config/env.js';
import {
  AnalyzeDocRequestSchema,
  BreakdownRequestSchema,
  DecideOptionRequestSchema,
  PickNextRequestSchema,
  ReviewStepsRequestSchema,
  TiebreakRequestSchema,
  TopicsRequestSchema,
} from '../schemas/aiSchemas.js';
import {
  generateAnalyzeDoc,
  generateBreakdown,
  generateDecideOption,
  generatePickNext,
  generateReviewSteps,
  generateTiebreak,
  generateTopics,
  getActiveFlashModel,
  testGeminiConnection,
} from '../services/geminiService.js';

export const aiRouter = Router();

function sendValidationError(res: Response, err: ZodError) {
  const firstIssue = err.issues[0];
  res.status(400).json({
    error: firstIssue?.message ?? 'Dados de entrada inválidos.',
    details: err.issues.map((i) => ({ path: i.path.join('.'), message: i.message })),
  });
}

aiRouter.get('/status', (_req: Request, res: Response) => {
  res.json({
    configured: env.isGeminiConfigured,
    model: getActiveFlashModel(),
    flashModels: env.geminiFlashModels,
  });
});

aiRouter.post('/test', async (_req: Request, res: Response) => {
  try {
    const result = await testGeminiConnection();
    res.json(result);
  } catch (err) {
    console.error('[Veredito AI] Erro inesperado em /test:', err);
    res.status(500).json({
      ok: false,
      configured: env.isGeminiConfigured,
      model: getActiveFlashModel(),
      flashModels: env.geminiFlashModels,
      message: 'Erro interno ao testar a ligação à IA.',
    });
  }
});

aiRouter.post('/breakdown', async (req: Request, res: Response) => {
  const parsed = BreakdownRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    sendValidationError(res, parsed.error);
    return;
  }

  try {
    const result = await generateBreakdown(parsed.data);
    res.json(result);
  } catch (err) {
    console.error('[Veredito AI] Erro em /breakdown:', err);
    res.status(500).json({ error: 'Não foi possível dividir a tarefa neste momento.' });
  }
});

aiRouter.post('/topics', async (req: Request, res: Response) => {
  const parsed = TopicsRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    sendValidationError(res, parsed.error);
    return;
  }

  try {
    const result = await generateTopics(parsed.data);
    res.json(result);
  } catch (err) {
    console.error('[Veredito AI] Erro em /topics:', err);
    res.status(500).json({ error: 'Não foi possível gerar propostas de temas neste momento.' });
  }
});

aiRouter.post('/tiebreak', async (req: Request, res: Response) => {
  const parsed = TiebreakRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    sendValidationError(res, parsed.error);
    return;
  }

  try {
    const result = await generateTiebreak(parsed.data);
    res.json(result);
  } catch (err) {
    console.error('[Veredito AI] Erro em /tiebreak:', err);
    res.status(500).json({ error: 'Não foi possível gerar a pergunta de desempate.' });
  }
});

aiRouter.post('/pick-next', async (req: Request, res: Response) => {
  const parsed = PickNextRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    sendValidationError(res, parsed.error);
    return;
  }

  try {
    const result = await generatePickNext(parsed.data);
    res.json(result);
  } catch (err) {
    console.error('[Veredito AI] Erro em /pick-next:', err);
    res.status(500).json({ error: 'Não foi possível selecionar a próxima tarefa.' });
  }
});

aiRouter.post('/analyze-doc', async (req: Request, res: Response) => {
  const parsed = AnalyzeDocRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    sendValidationError(res, parsed.error);
    return;
  }

  try {
    const result = await generateAnalyzeDoc(parsed.data);
    res.json(result);
  } catch (err) {
    console.error('[Veredito AI] Erro em /analyze-doc:', err);
    res.status(500).json({ error: 'Não foi possível analisar o documento neste momento.' });
  }
});

aiRouter.post('/decide-option', async (req: Request, res: Response) => {
  const parsed = DecideOptionRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    sendValidationError(res, parsed.error);
    return;
  }

  try {
    const result = await generateDecideOption(parsed.data);
    res.json(result);
  } catch (err) {
    console.error('[Veredito AI] Erro em /decide-option:', err);
    res.status(500).json({ error: 'Não foi possível decidir entre as opções neste momento.' });
  }
});

aiRouter.post('/review-steps', async (req: Request, res: Response) => {
  const parsed = ReviewStepsRequestSchema.safeParse(req.body);
  if (!parsed.success) {
    sendValidationError(res, parsed.error);
    return;
  }

  try {
    const result = await generateReviewSteps(parsed.data);
    res.json(result);
  } catch (err) {
    console.error('[Veredito AI] Erro em /review-steps:', err);
    res.status(500).json({ error: 'Não foi possível rever os micro-passos neste momento.' });
  }
});
