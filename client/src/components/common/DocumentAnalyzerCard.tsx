import { useRef, useState, type ChangeEvent, type DragEvent } from 'react';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Loader2,
  Scale,
  UploadCloud,
} from 'lucide-react';
import { api } from '../../services/api';
import type { AnalyzeDocGoal, AnalyzeDocResponse } from '../../types/veredito';
import { convertDocumentToMarkdown, type ConvertedMarkdownDoc } from '../../utils/docToMarkdown';
import { AiSourceBadge } from './AiSourceBadge';
import { playGentleChime } from './CelebrationBurst';

interface DocumentAnalyzerCardProps {
  defaultGoal?: AnalyzeDocGoal;
  onSendStepToAgora: (stepTitle: string) => void;
  onSendTopicToTemas: (topicTitle: string, summary: string) => void;
  onCelebrate: (label?: string) => void;
}

const GOAL_OPTIONS: Array<{ value: AnalyzeDocGoal; label: string }> = [
  { value: 'tarefa', label: 'Que tarefa fazer' },
  { value: 'tema', label: 'Escolher tema' },
  { value: 'leitura', label: 'Vale a pena ler?' },
];

export function DocumentAnalyzerCard({
  defaultGoal = 'tarefa',
  onSendStepToAgora,
  onSendTopicToTemas,
  onCelebrate,
}: DocumentAnalyzerCardProps) {
  const [goal, setGoal] = useState<AnalyzeDocGoal>(defaultGoal);
  const [isDragging, setIsDragging] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [statusLabel, setStatusLabel] = useState('');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [converted, setConverted] = useState<ConvertedMarkdownDoc | null>(null);
  const [analysis, setAnalysis] = useState<AnalyzeDocResponse | null>(null);
  const [showMarkdown, setShowMarkdown] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const processFile = async (file: File) => {
    setErrorMsg(null);
    setAnalysis(null);
    setConverted(null);
    setShowMarkdown(false);
    setProcessing(true);

    try {
      setStatusLabel('A converter documento para .md no teu navegador…');
      const mdDoc = await convertDocumentToMarkdown(file);
      setConverted(mdDoc);

      setStatusLabel('A preparar resumo breve para ajudar na escolha…');
      const res = await api.analyzeDocument({
        fileName: mdDoc.fileName,
        markdownContent: mdDoc.markdown,
        goal,
      });
      setAnalysis(res);
      playGentleChime();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Não foi possível converter ou analisar o documento.',
      );
    } finally {
      setProcessing(false);
      setStatusLabel('');
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      processFile(file);
    }
    e.target.value = '';
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      processFile(file);
    }
  };

  const handleDownloadMarkdown = () => {
    if (!converted) return;
    const blob = new Blob([converted.markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    const baseName = converted.fileName.replace(/\.[^.]+$/, '');
    a.href = url;
    a.download = `${baseName}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 animate-gentle">
      <div className="editorial-card rounded-3xl p-6 sm:p-8 space-y-5">
        <div className="text-center space-y-1.5">
          <p className="text-xs font-medium uppercase tracking-widest text-[var(--text-muted)]">
            Leitura Rápida para Decisão
          </p>
          <h2 className="font-editorial text-2xl font-medium sm:text-3xl">
            Analisar documento sem sobrecarga
          </h2>
          <p className="mx-auto max-w-md text-xs leading-relaxed text-[var(--text-muted)]">
            O documento é convertido em texto Markdown (<code>.md</code>) no teu navegador e resumido em poucas linhas apenas para te ajudar a escolher.
          </p>
        </div>

        {/* Objetivo da análise */}
        <div className="flex flex-wrap items-center justify-center gap-1.5">
          <span className="mr-1 text-xs text-[var(--text-muted)]">Para decidir:</span>
          {GOAL_OPTIONS.map((opt) => {
            const active = goal === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setGoal(opt.value)}
                className="btn-tactile rounded-full border px-3 py-1 text-xs font-medium cursor-pointer"
                style={{
                  borderColor: active ? 'var(--accent-primary)' : 'var(--border-subtle)',
                  backgroundColor: active ? 'var(--accent-primary)' : 'var(--bg-subtle)',
                  color: active ? 'var(--accent-primary-text)' : 'var(--text-main)',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>

        {/* Zona de upload / drag & drop */}
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          onClick={() => !processing && fileInputRef.current?.click()}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => {
            if ((e.key === 'Enter' || e.key === ' ') && !processing) {
              e.preventDefault();
              fileInputRef.current?.click();
            }
          }}
          className="flex flex-col items-center justify-center rounded-2xl border-2 border-dashed p-7 text-center transition-colors cursor-pointer"
          style={{
            borderColor: isDragging ? 'var(--accent-primary)' : 'var(--border-subtle)',
            backgroundColor: isDragging ? 'var(--bg-subtle)' : 'var(--bg-page)',
          }}
        >
          {processing ? (
            <>
              <Loader2 className="h-7 w-7 animate-spin text-[var(--accent-primary)]" />
              <p className="mt-3 text-sm font-medium">{statusLabel || 'A processar…'}</p>
            </>
          ) : (
            <>
              <UploadCloud className="h-7 w-7 text-[var(--accent-primary)]" />
              <p className="mt-2.5 text-sm font-medium">
                Clica para enviar ou larga um documento aqui
              </p>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                Suporta PDF, Word (.docx), Markdown (.md), Texto (.txt) e HTML
              </p>
            </>
          )}
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,.docx,.md,.markdown,.txt,.html,.htm,.rtf,.csv,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document,text/*"
            onChange={handleFileChange}
            className="hidden"
          />
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-red-300 bg-red-50 px-4 py-2.5 text-xs text-red-700 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-300">
            {errorMsg}
          </div>
        )}
      </div>

      {/* Resultado breve para decisão */}
      {analysis && converted && (
        <div className="editorial-card animate-spring-pop rounded-3xl p-6 sm:p-8 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs text-[var(--text-muted)]">
              <FileText className="h-4 w-4 text-[var(--accent-primary)]" />
              <span className="font-medium text-[var(--text-main)]">{converted.fileName}</span>
              <span>· {converted.wordCount} palavras em .md</span>
            </div>
            <AiSourceBadge source={analysis.source} modelUsed={analysis.modelUsed} />
          </div>

          <div className="space-y-2">
            <p className="font-editorial text-lg leading-relaxed">{analysis.shortSummary}</p>
            <p
              className="rounded-2xl px-4 py-2.5 text-xs leading-relaxed font-medium"
              style={{
                backgroundColor: 'var(--accent-secondary-soft)',
                color: 'var(--accent-secondary)',
              }}
            >
              Para a tua escolha: {analysis.decisionAngle}
            </p>
          </div>

          <ul className="space-y-2">
            {analysis.keyPoints.map((pt, idx) => (
              <li
                key={idx}
                style={{ animationDelay: `${idx * 70}ms` }}
                className="animate-step-cascade flex items-start gap-2.5 rounded-xl border border-[var(--border-subtle)] bg-[var(--bg-page)] px-3.5 py-2.5 text-xs leading-relaxed"
              >
                <span className="mt-0.5 font-semibold text-[var(--accent-primary)]">
                  {idx + 1}.
                </span>
                <span>{pt}</span>
              </li>
            ))}
          </ul>

          {/* Ações diretas */}
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            <button
              type="button"
              onClick={() => {
                playGentleChime();
                onCelebrate('Passo enviado para Agora!');
                onSendStepToAgora(analysis.suggestedNextStep);
              }}
              className="btn-tactile inline-flex items-center gap-2 rounded-full px-5 py-2.5 text-xs font-medium cursor-pointer"
              style={{
                backgroundColor: 'var(--accent-secondary)',
                color: '#FFFFFF',
              }}
            >
              <span>Enviar passo: “{analysis.suggestedNextStep}”</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </button>

            {analysis.suggestedTopicTitle && (
              <button
                type="button"
                onClick={() => {
                  playGentleChime();
                  onCelebrate('Tema adicionado!');
                  onSendTopicToTemas(analysis.suggestedTopicTitle!, analysis.shortSummary);
                }}
                className="btn-tactile inline-flex items-center gap-1.5 rounded-full border border-[var(--border-subtle)] bg-[var(--bg-card)] px-4 py-2.5 text-xs font-medium hover:border-[var(--accent-primary)] cursor-pointer"
              >
                <Scale className="h-3.5 w-3.5 text-[var(--accent-primary)]" />
                Levar para Temas
              </button>
            )}
          </div>

          {/* Pré-visualização discreta do .md convertido */}
          <div className="border-t border-[var(--border-subtle)] pt-3 flex flex-wrap items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => setShowMarkdown((v) => !v)}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
            >
              {showMarkdown ? (
                <ChevronUp className="h-3.5 w-3.5" />
              ) : (
                <ChevronDown className="h-3.5 w-3.5" />
              )}
              {showMarkdown ? 'Ocultar texto .md' : 'Ver texto convertido (.md)'}
            </button>

            <button
              type="button"
              onClick={handleDownloadMarkdown}
              className="inline-flex items-center gap-1.5 text-xs text-[var(--text-muted)] hover:text-[var(--text-main)] cursor-pointer"
            >
              <Download className="h-3.5 w-3.5" />
              Descarregar .md
            </button>
          </div>

          {showMarkdown && (
            <pre className="max-h-56 overflow-auto rounded-2xl border border-[var(--border-subtle)] bg-[var(--bg-page)] p-4 text-[11px] leading-relaxed whitespace-pre-wrap text-[var(--text-muted)]">
              {converted.markdown}
            </pre>
          )}
        </div>
      )}
    </div>
  );
}
