import { Sparkles, Cpu } from 'lucide-react';
import type { AiSource } from '../../types/veredito';

interface AiSourceBadgeProps {
  source: AiSource;
  modelUsed?: string;
}

export function AiSourceBadge({ source, modelUsed }: AiSourceBadgeProps) {
  const isGemini = source === 'gemini';
  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium"
      style={{
        backgroundColor: isGemini ? 'var(--accent-secondary-soft)' : 'var(--bg-subtle)',
        color: isGemini ? 'var(--accent-secondary)' : 'var(--text-muted)',
        border: '1px solid var(--border-subtle)',
      }}
      title={
        isGemini
          ? `Resposta estruturada via Google Gemini (${modelUsed ?? 'Flash'})`
          : 'Resposta gerada localmente (sem ligação ou chave Gemini)'
      }
    >
      {isGemini ? <Sparkles className="h-3 w-3" /> : <Cpu className="h-3 w-3" />}
      {isGemini
        ? modelUsed
          ? `IA · ${modelUsed}`
          : 'Orientador IA (Gemini)'
        : 'Sugestão local (fallback)'}
    </span>
  );
}
