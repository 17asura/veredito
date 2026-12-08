# Veredito

Aplicação web *full-stack* de baixa carga cognitiva desenhada para uma estudante de **Mestrado em Direito** em Portugal que enfrenta paralisia de decisão.

## Estrutura

- `client/` — React + TypeScript + Vite + Tailwind CSS + Lucide Icons
- `server/` — Node.js + TypeScript (`tsx`) + Express + Zod + `@google/genai`

## Arranque em desenvolvimento

1. Instala as dependências:
   ```bash
   npm run install:all
   ```
2. (Opcional) Copia `.env.example` para `.env` na raiz e coloca a tua chave `GEMINI_API_KEY` do Google AI Studio:
   ```bash
   cp .env.example .env
   ```
   > Se `GEMINI_API_KEY` não estiver configurada, o servidor ativa automaticamente o **Fallback Local Inteligente** (`source: "fallback"`), mantendo todas as funcionalidades operacionais.
3. Inicia o servidor e o frontend em paralelo:
   ```bash
   npm run dev
   ```
   - Frontend: `http://localhost:5173` (proxy `/api` -> `http://localhost:3001`)
   - Backend: `http://localhost:3001`

## Produção & Docker

```bash
npm run build
npm start
```

Ou com Docker (build multi-stage numa única porta `3001`):

```bash
docker build -t veredito .
docker run -p 3001:3001 -e GEMINI_API_KEY=... veredito
```
