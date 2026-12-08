import cors from 'cors';
import express, { type NextFunction, type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { env } from './config/env.js';
import { aiRouter } from './routes/ai.js';
import { authRouter } from './routes/auth.js';
import { requireAuth } from './services/authService.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();

app.use(
  cors({
    origin: true,
    credentials: true,
  }),
);
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true, service: 'veredito-api' });
});

app.use('/api/auth', authRouter);
app.use('/api/ai', requireAuth, aiRouter);

// Em produção, servir o build estático do frontend (client/dist)
const clientDistCandidates = [
  path.resolve(__dirname, '../../client/dist'),
  path.resolve(__dirname, '../../../client/dist'),
];

const clientDistPath = clientDistCandidates.find((p) => fs.existsSync(p));

if (env.nodeEnv === 'production' && clientDistPath) {
  app.use(express.static(clientDistPath));
  app.get('*', (req: Request, res: Response, next: NextFunction) => {
    if (req.path.startsWith('/api')) {
      next();
      return;
    }
    res.sendFile(path.join(clientDistPath, 'index.html'));
  });
}

app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
  console.error('[Veredito Server] Erro não tratado:', err);
  res.status(500).json({ error: 'Ocorreu um erro interno no servidor.' });
});

app.listen(env.port, () => {
  const aiMode = env.isGeminiConfigured
    ? `Gemini ativo (${env.geminiModel})`
    : 'Fallback local ativo (sem GEMINI_API_KEY)';
  console.log(`[Veredito API] A correr em http://localhost:${env.port} — ${aiMode}`);
});
