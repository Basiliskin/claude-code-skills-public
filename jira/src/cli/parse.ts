import { usageError } from '../shared/errors.js';
import type { RichTextInput } from '../tracking/application/richtext.js';

/** `--field "Story Points=5" --field "Labels=[\"a\"]"`: values that parse as JSON are JSON, else strings. */
export const parseFieldAssignments = (assignments: string[] | undefined): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const a of assignments ?? []) {
    const eq = a.indexOf('=');
    if (eq <= 0) throw usageError(`bad --field '${a}'`, 'expected "<Field Name>=<value>"');
    const name = a.slice(0, eq).trim();
    const raw = a.slice(eq + 1).trim();
    let value: unknown = raw;
    try {
      value = JSON.parse(raw);
    } catch {
      /* keep as string */
    }
    out[name] = value;
  }
  return out;
};

export const parseList = (v: string | undefined): string[] =>
  (v ?? '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);

export const richText = (opts: { body?: string | undefined; bodyFile?: string | undefined; rawAdf?: string | undefined }, read: (p: string) => string): RichTextInput | undefined => {
  if (opts.rawAdf !== undefined) return { rawAdf: opts.rawAdf };
  if (opts.bodyFile !== undefined) return { markdown: read(opts.bodyFile) };
  if (opts.body !== undefined) return { markdown: opts.body };
  return undefined;
};

export const requireRichText = (opts: { body?: string | undefined; bodyFile?: string | undefined; rawAdf?: string | undefined }, read: (p: string) => string): RichTextInput => {
  const r = richText(opts, read);
  if (!r) throw usageError('a body is required', 'use --body "<markdown>", --body-file <path>, or --raw-adf <json>');
  return r;
};

export const collect = (value: string, previous: string[] = []): string[] => [...previous, value];
