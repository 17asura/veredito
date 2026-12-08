import mammoth from 'mammoth';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export interface ConvertedMarkdownDoc {
  fileName: string;
  markdown: string;
  truncated: boolean;
  wordCount: number;
}

const MAX_MD_CHARS = 32000;

function htmlElementToMarkdown(node: Node): string {
  if (node.nodeType === Node.TEXT_NODE) {
    return node.textContent ?? '';
  }
  if (node.nodeType !== Node.ELEMENT_NODE) {
    return '';
  }

  const el = node as HTMLElement;
  const tag = el.tagName.toLowerCase();
  const inner = Array.from(el.childNodes).map(htmlElementToMarkdown).join('');
  const trimmed = inner.trim();

  if (!trimmed && tag !== 'br' && tag !== 'hr') {
    return '';
  }

  switch (tag) {
    case 'h1':
      return `\n# ${trimmed}\n\n`;
    case 'h2':
      return `\n## ${trimmed}\n\n`;
    case 'h3':
      return `\n### ${trimmed}\n\n`;
    case 'h4':
    case 'h5':
    case 'h6':
      return `\n#### ${trimmed}\n\n`;
    case 'p':
      return `${trimmed}\n\n`;
    case 'br':
      return '\n';
    case 'hr':
      return '\n---\n\n';
    case 'strong':
    case 'b':
      return `**${trimmed}**`;
    case 'em':
    case 'i':
      return `*${trimmed}*`;
    case 'code':
      return `\`${trimmed}\``;
    case 'blockquote':
      return `\n> ${trimmed.replace(/\n+/g, '\n> ')}\n\n`;
    case 'ul':
    case 'ol':
      return `\n${inner.trim()}\n\n`;
    case 'li': {
      const parentTag = el.parentElement?.tagName.toLowerCase();
      if (parentTag === 'ol') {
        const siblings = Array.from(el.parentElement?.children ?? []);
        const idx = siblings.indexOf(el) + 1;
        return `${idx}. ${trimmed}\n`;
      }
      return `- ${trimmed}\n`;
    }
    case 'script':
    case 'style':
      return '';
    default:
      return inner;
  }
}

function htmlToMarkdown(html: string): string {
  const doc = new DOMParser().parseFromString(html, 'text/html');
  const raw = htmlElementToMarkdown(doc.body);
  return normalizeMarkdown(raw);
}

function rtfToText(rtf: string): string {
  return rtf
    .replace(/\\par[d]?/g, '\n\n')
    .replace(/\\tab/g, '  ')
    .replace(/\\'[0-9a-fA-F]{2}/g, ' ')
    .replace(/\\[a-z]+-?\d* ?/g, '')
    .replace(/[{}]/g, '')
    .trim();
}

function plainTextToMarkdown(text: string, fileName: string): string {
  const clean = text.replace(/\r\n/g, '\n').trim();
  if (!clean) return '';
  const hasHeadings = /^#{1,6}\s+/m.test(clean);
  if (hasHeadings) {
    return normalizeMarkdown(clean);
  }
  const title = fileName.replace(/\.[^.]+$/, '');
  return normalizeMarkdown(`# ${title}\n\n${clean}`);
}

function normalizeMarkdown(md: string): string {
  return md
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function pdfToMarkdown(file: File): Promise<string> {
  const buffer = await file.arrayBuffer();
  const loadingTask = pdfjsLib.getDocument({ data: buffer });
  const pdf = await loadingTask.promise;
  const title = file.name.replace(/\.[^.]+$/, '');
  const parts: string[] = [`# ${title}`];

  const maxPages = Math.min(pdf.numPages, 40);
  for (let pageNum = 1; pageNum <= maxPages; pageNum++) {
    const page = await pdf.getPage(pageNum);
    const content = await page.getTextContent();
    const lines: string[] = [];
    let currentLine = '';

    for (const item of content.items) {
      if ('str' in item) {
        currentLine += item.str;
        if (item.hasEOL) {
          if (currentLine.trim()) lines.push(currentLine.trim());
          currentLine = '';
        } else {
          currentLine += ' ';
        }
      }
    }
    if (currentLine.trim()) lines.push(currentLine.trim());

    const pageText = lines.join('\n').trim();
    if (pageText) {
      parts.push(`## Página ${pageNum}\n\n${pageText}`);
    }
  }

  if (pdf.numPages > maxPages) {
    parts.push(`> Nota: Documento extenso; convertidas as primeiras ${maxPages} de ${pdf.numPages} páginas.`);
  }

  return normalizeMarkdown(parts.join('\n\n'));
}

async function docxToMarkdown(file: File): Promise<string> {
  const arrayBuffer = await file.arrayBuffer();
  const result = await mammoth.convertToHtml({ arrayBuffer });
  const title = file.name.replace(/\.[^.]+$/, '');
  const bodyMd = htmlToMarkdown(result.value);
  if (!bodyMd) return '';
  return /^#\s+/.test(bodyMd) ? bodyMd : normalizeMarkdown(`# ${title}\n\n${bodyMd}`);
}

export async function convertDocumentToMarkdown(file: File): Promise<ConvertedMarkdownDoc> {
  const ext = file.name.split('.').pop()?.toLowerCase() ?? '';
  let markdown = '';

  if (ext === 'pdf') {
    markdown = await pdfToMarkdown(file);
  } else if (ext === 'docx') {
    markdown = await docxToMarkdown(file);
  } else if (ext === 'html' || ext === 'htm') {
    const html = await file.text();
    markdown = htmlToMarkdown(html);
  } else if (ext === 'rtf') {
    const raw = await file.text();
    markdown = plainTextToMarkdown(rtfToText(raw), file.name);
  } else if (ext === 'md' || ext === 'markdown' || ext === 'txt' || ext === 'csv' || file.type.startsWith('text/')) {
    const raw = await file.text();
    markdown = plainTextToMarkdown(raw, file.name);
  } else {
    throw new Error(
      'Formato não suportado. Envia um ficheiro PDF, Word (.docx), Markdown (.md), Texto (.txt) ou HTML.',
    );
  }

  if (!markdown || markdown.length < 20) {
    throw new Error(
      'Não foi possível extrair texto suficiente deste documento (se for PDF digitalizado apenas com imagem, converte para texto primeiro).',
    );
  }

  const truncated = markdown.length > MAX_MD_CHARS;
  const finalMarkdown = truncated ? markdown.slice(0, MAX_MD_CHARS) : markdown;
  const wordCount = finalMarkdown.split(/\s+/).filter(Boolean).length;

  return {
    fileName: file.name,
    markdown: finalMarkdown,
    truncated,
    wordCount,
  };
}
