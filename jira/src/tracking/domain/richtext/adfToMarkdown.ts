import type { AdfNode } from './adf.js';
import { asText } from '../../../shared/text.js';

export interface MarkdownResult {
  markdown: string;
  /** ADF node types that were degraded to plain text. */
  degraded: string[];
}

const wrap = (node: AdfNode, inner: string): string => {
  let s = inner;
  for (const mark of node.marks ?? []) {
    switch (mark.type) {
      case 'strong':
        s = `**${s}**`;
        break;
      case 'em':
        s = `_${s}_`;
        break;
      case 'code':
        s = `\`${s}\``;
        break;
      case 'strike':
        s = `~~${s}~~`;
        break;
      case 'link': {
        const href = asText(mark.attrs?.['href']);
        s = href === s ? s : `[${s}](${href})`;
        break;
      }
      default:
        break;
    }
  }
  return s;
};

const inline = (nodes: AdfNode[] | undefined, degraded: string[]): string =>
  (nodes ?? [])
    .map((n) => {
      switch (n.type) {
        case 'text':
          return wrap(n, n.text ?? '');
        case 'mention':
          return `@[${asText(n.attrs?.['text']).replace(/^@/, '')}]`;
        case 'hardBreak':
          return '\n';
        case 'emoji':
          return asText(n.attrs?.['text'] ?? n.attrs?.['shortName']);
        case 'inlineCard':
          return asText(n.attrs?.['url']);
        case 'status':
          return `[${asText(n.attrs?.['text'])}]`;
        case 'date':
          return new Date(Number(n.attrs?.['timestamp'] ?? 0)).toISOString().slice(0, 10);
        default:
          degraded.push(n.type);
          return inline(n.content, degraded);
      }
    })
    .join('');

const cellText = (cell: AdfNode, degraded: string[]): string =>
  (cell.content ?? [])
    .map((p) => inline(p.content, degraded))
    .join(' ')
    .replace(/\|/g, '\\|');

const tableToMd = (node: AdfNode, degraded: string[]): string => {
  const rows = (node.content ?? []).map((r) => (r.content ?? []).map((c) => cellText(c, degraded)));
  const [head, ...body] = rows;
  if (!head) return '';
  const line = (cells: string[]): string => `| ${cells.join(' | ')} |`;
  return [line(head), line(head.map(() => '---')), ...body.map(line)].join('\n');
};

const block = (node: AdfNode, degraded: string[], indent = ''): string => {
  switch (node.type) {
    case 'paragraph':
      return indent + inline(node.content, degraded);
    case 'heading':
      return `${'#'.repeat(Number(node.attrs?.['level'] ?? 1))} ${inline(node.content, degraded)}`;
    case 'codeBlock': {
      const lang = asText(node.attrs?.['language']);
      return `\`\`\`${lang}\n${(node.content ?? []).map((t) => t.text ?? '').join('')}\n\`\`\``;
    }
    case 'bulletList':
      return (node.content ?? []).map((li) => `${indent}- ${blocks(li.content, degraded, indent + '  ').trimStart()}`).join('\n');
    case 'orderedList':
      return (node.content ?? []).map((li, idx) => `${indent}${idx + 1}. ${blocks(li.content, degraded, indent + '   ').trimStart()}`).join('\n');
    case 'blockquote':
      return blocks(node.content, degraded)
        .split('\n')
        .map((l) => `> ${l}`)
        .join('\n');
    case 'rule':
      return '---';
    case 'table':
      return tableToMd(node, degraded);
    case 'panel':
    case 'expand':
    case 'nestedExpand':
    case 'layoutSection':
    case 'layoutColumn':
      degraded.push(node.type);
      return blocks(node.content, degraded, indent);
    case 'mediaSingle':
    case 'mediaGroup':
    case 'media':
      degraded.push(node.type);
      return `${indent}[attachment]`;
    default:
      degraded.push(node.type);
      return indent + inline(node.content, degraded);
  }
};

const blocks = (nodes: AdfNode[] | undefined, degraded: string[], indent = ''): string =>
  (nodes ?? [])
    .map((n) => block(n, degraded, indent))
    .filter((s) => s.length > 0)
    .join('\n\n');

/** Converts ADF to Markdown. Unsupported nodes are flattened to their text and reported in `degraded`. */
export const adfToMarkdown = (doc: AdfNode | string | null | undefined): MarkdownResult => {
  if (doc === null || doc === undefined) return { markdown: '', degraded: [] };
  if (typeof doc === 'string') return { markdown: doc, degraded: [] };
  const degraded: string[] = [];
  const markdown = blocks(doc.content, degraded);
  return { markdown, degraded: [...new Set(degraded)] };
};
