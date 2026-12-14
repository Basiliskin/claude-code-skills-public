/** Minimal Atlassian Document Format shape. Only what the converter needs. */
export interface AdfMark {
  type: string;
  attrs?: Record<string, unknown>;
}

export interface AdfNode {
  type: string;
  attrs?: Record<string, unknown>;
  content?: AdfNode[];
  text?: string;
  marks?: AdfMark[];
}

export interface AdfDoc extends AdfNode {
  type: 'doc';
  version: 1;
  content: AdfNode[];
}

export const emptyDoc = (): AdfDoc => ({ type: 'doc', version: 1, content: [] });

export const isAdfDoc = (v: unknown): v is AdfDoc =>
  typeof v === 'object' && v !== null && (v as { type?: unknown }).type === 'doc' && Array.isArray((v as { content?: unknown }).content);

/** Depth-first walk; returns every node satisfying the predicate. */
export const findNodes = (node: AdfNode, pred: (n: AdfNode) => boolean, out: AdfNode[] = []): AdfNode[] => {
  if (pred(node)) out.push(node);
  for (const c of node.content ?? []) findNodes(c, pred, out);
  return out;
};
