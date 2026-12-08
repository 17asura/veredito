import dotenv from 'dotenv';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Procura .env na raiz do projeto (../../.. a partir de server/src/config ou server/dist/config) ou em server/
const candidateEnvPaths = [
  path.resolve(__dirname, '../../../.env'),
  path.resolve(__dirname, '../../.env'),
  path.resolve(process.cwd(), '.env'),
  path.resolve(process.cwd(), '../.env'),
];

for (const envPath of candidateEnvPaths) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath });
    break;
  }
}

const PLACEHOLDER_KEY = 'coloca_aqui_a_tua_chave_do_google_ai_studio';

const rawApiKey = (process.env.GEMINI_API_KEY ?? '').trim();
const isValidKey = rawApiKey.length > 0 && rawApiKey !== PLACEHOLDER_KEY;

const DEFAULT_FLASH_MODELS = [
  'gemini-3.8-flash',
  'gemini-3.5-flash-lite',
  'gemini-3.6-flash',
  'gemini-2.5-flash-lite',
  'gemini-2.5-flash',
  'gemini-2.0-flash',
];

const primaryModel = (process.env.GEMINI_MODEL ?? 'gemini-3.8-flash').trim() || 'gemini-3.8-flash';
const customFlashList = (process.env.GEMINI_FLASH_MODELS ?? '')
  .split(',')
  .map((m) => m.trim())
  .filter(Boolean);

const geminiFlashModels = Array.from(
  new Set([
    ...(customFlashList.length > 0 ? customFlashList : [primaryModel]),
    ...DEFAULT_FLASH_MODELS,
  ]),
);

export const env = {
  port: Number(process.env.PORT) || 3001,
  geminiApiKey: isValidKey ? rawApiKey : '',
  geminiModel: geminiFlashModels[0],
  geminiFlashModels,
  isGeminiConfigured: isValidKey,
  nodeEnv: process.env.NODE_ENV ?? 'development',
};
