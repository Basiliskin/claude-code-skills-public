import { emptyDoc, type AdfDoc, type AdfMark, type AdfNode } from './adf.js';

/** Mention syntax in Markdown is `@[Display Name]`. The id is filled in by the application layer. */
export const UNRESOLVED_MENTION_ID = '';

const text = (value: string, marks?: AdfMark[]): AdfNode => (marks && marks.length > 0 ? { type: 'text', text: value, marks } : { type: 'text', text: value });

// ---- inline ----

const INLINE_RE = /(`[^`]+`)|(\*\*[^*]+\*\*)|(\*[^*\s][^*]*\*|_[^_\s][^_]*_)|(\[[^\]]+\]\([^)\s]+\))|(@\[[^\]]+\])|(https?:\/\/[^\s<>()]+)/g;

export const parseInline = (src: string, marks: AdfMark[] = []): AdfNode[] => {
  const out: AdfNode[] = [];
  let last = 0;
  for (const m of src.matchAll(INLINE_RE)) {
    const idx = m.index;
    if (idx > last) out.push(text(src.slice(last, idx), marks));
    const [whole, code, bold, italic, link, mention, bareUrl] = m;
    if (code) out.push(text(code.slice(1, -1), [...marks, { type: 'code' }]));
    else if (bold) out.push(...parseInline(bold.slice(2, -2), [...marks, { type: 'strong' }]));
    else if (italic) out.push(...parseInline(italic.slice(1, -1), [...marks, { type: 'em' }]));
    else if (link) {
      const lm = /^\[([^\]]+)\]\(([^)\s]+)\)$/.exec(link);
      if (lm) out.push(text(lm[1] ?? '', [...marks, { type: 'link', attrs: { href: lm[2] } }]));
    } else if (mention) {
      out.push({ type: 'mention', attrs: { id: UNRESOLVED_MENTION_ID, text: `@${mention.slice(2, -1)}` } });
    } else if (bareUrl) out.push(text(bareUrl, [...marks, { type: 'link', attrs: { href: bareUrl } }]));
    last = idx + whole.length;
  }
  if (last < src.length) out.push(text(src.slice(last), marks));
  return out;
};

// ---- blocks ----

const paragraph = (lines: string[]): AdfNode => ({ type: 'paragraph', content: parseInline(lines.join(' ')) });

const HEADING_RE = /^(#{1,6})\s+(.*)$/;
const FENCE_OPEN_RE = /^```\s*([\w+-]*)\s*$/;
const FENCE_CLOSE_RE = /^```\s*$/;
const BULLET_RE = /^\s*[-*]\s+(.*)$/;
const ORDERED_RE = /^\s*\d+[.)]\s+(.*)$/;
const QUOTE_RE = /^>\s?(.*)$/;
const TABLE_ROW_RE = /^\|.*\|\s*$/;
const TABLE_SEP_RE = /^\|(\s*:?-+:?\s*\|)+\s*$/;

const at = (lines: string[], i: number): string => lines[i] ?? '';

/** Consumes consecutive lines matching `re` starting at `i`; returns the captured groups and the next index. */
const takeWhile = (lines: string[], i: number, re: RegExp): { matches: RegExpExecArray[]; next: number } => {
  const matches: RegExpExecArray[] = [];
  while (i < lines.length) {
    const m = re.exec(at(lines, i));
    if (!m) break;
    matches.push(m);
    i++;
  }
  return { matches, next: i };
};

interface BlockParser {
  /** Does a block of this kind start at line `i`? */
  starts(lines: string[], i: number): boolean;
  /** Parse the block; return the node and the index of the first line after it. */
  parse(lines: string[], i: number): { node: AdfNode; next: number };
}

const codeBlock: BlockParser = {
  starts: (lines, i) => FENCE_OPEN_RE.test(at(lines, i)),
  parse: (lines, i) => {
    const lang = FENCE_OPEN_RE.exec(at(lines, i))?.[1] ?? '';
    const body: string[] = [];
    let j = i + 1;
    while (j < lines.length && !FENCE_CLOSE_RE.test(at(lines, j))) body.push(at(lines, j++));
    const node: AdfNode = { type: 'codeBlock', content: [{ type: 'text', text: body.join('\n') }] };
    if (lang) node.attrs = { language: lang };
    return { node, next: j + 1 };
  },
};

const heading: BlockParser = {
  starts: (lines, i) => HEADING_RE.test(at(lines, i)),
  parse: (lines, i) => {
    const m = HEADING_RE.exec(at(lines, i));
    return { node: { type: 'heading', attrs: { level: (m?.[1] ?? '#').length }, content: parseInline(m?.[2] ?? '') }, next: i + 1 };
  },
};

const list = (type: 'bulletList' | 'orderedList', re: RegExp): BlockParser => ({
  starts: (lines, i) => re.test(at(lines, i)),
  parse: (lines, i) => {
    const { matches, next } = takeWhile(lines, i, re);
    return { node: { type, content: matches.map((m) => ({ type: 'listItem', content: [paragraph([m[1] ?? ''])] })) }, next };
  },
});

const blockquote: BlockParser = {
  starts: (lines, i) => QUOTE_RE.test(at(lines, i)),
  parse: (lines, i) => {
    const { matches, next } = takeWhile(lines, i, QUOTE_RE);
    return { node: { type: 'blockquote', content: [paragraph(matches.map((m) => m[1] ?? ''))] }, next };
  },
};

const splitRow = (row: string): string[] =>
  row
    .trim()
    .replace(/^\|/, '')
    .replace(/\|$/, '')
    .split('|')
    .map((c) => c.trim());

const table: BlockParser = {
  starts: (lines, i) => TABLE_ROW_RE.test(at(lines, i)) && TABLE_SEP_RE.test(at(lines, i + 1)),
  parse: (lines, i) => {
    const { matches, next } = takeWhile(lines, i, TABLE_ROW_RE);
    const [header, , ...body] = matches.map((m) => m[0]);
    const row = (type: 'tableHeader' | 'tableCell', r: string): AdfNode => ({ type: 'tableRow', content: splitRow(r).map((c) => ({ type, content: [paragraph([c])] })) });
    return {
      node: { type: 'table', attrs: { isNumberColumnEnabled: false, layout: 'default' }, content: [row('tableHeader', header ?? ''), ...body.map((r) => row('tableCell', r))] },
      next,
    };
  },
};

/** Order matters: the first parser whose `starts` matches wins. Paragraph is the fallback. */
const BLOCK_PARSERS: readonly BlockParser[] = [codeBlock, heading, list('orderedList', ORDERED_RE), list('bulletList', BULLET_RE), blockquote, table];

/**
 * Converts a bounded Markdown subset to ADF: headings, paragraphs, bold, italic, inline code,
 * fenced code blocks, bullet and numbered lists (one level), block quotes, links, mentions, tables.
 */
export const markdownToAdf = (markdown: string): AdfDoc => {
  const doc = emptyDoc();
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  let para: string[] = [];
  const flush = (): void => {
    if (para.length > 0) doc.content.push(paragraph(para));
    para = [];
  };

  let i = 0;
  while (i < lines.length) {
    const parser = BLOCK_PARSERS.find((p) => p.starts(lines, i));
    if (parser) {
      flush();
      const { node, next } = parser.parse(lines, i);
      doc.content.push(node);
      i = next;
      continue;
    }
    const line = at(lines, i).trim();
    if (line === '') flush();
    else para.push(line);
    i++;
  }
  flush();
  return doc;
};
