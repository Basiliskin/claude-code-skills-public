import { AppError, ExitCode } from '../shared/errors.js';
import { redact } from '../shared/redact.js';
import { asText } from '../shared/text.js';

export interface OutputOptions {
  pretty: boolean;
  secrets: string[];
}

const flat = (v: unknown): string => {
  if (v === null || v === undefined) return '';
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if ('displayName' in o) return String(o['displayName']);
    if ('name' in o && Object.keys(o).length <= 3) return String(o['name']);
    if (Array.isArray(v)) return v.map(flat).join(', ');
  }
  return asText(v);
};

const table = (rows: Record<string, unknown>[]): string => {
  if (rows.length === 0) return '(none)';
  const isScalarish = (v: unknown): boolean => typeof v !== 'object' || v === null || 'displayName' in v || 'name' in v;
  const cols = [...new Set(rows.flatMap((r) => Object.keys(r)))].filter((c) => rows.some((r) => isScalarish(r[c])));
  const cells = rows.map((r) => cols.map((c) => flat(r[c]).replace(/\s+/g, ' ').slice(0, 60)));
  const widths = cols.map((c, i) => Math.max(c.length, ...cells.map((row) => (row[i] ?? '').length)));
  const line = (vals: string[]): string => vals.map((v, i) => v.padEnd(widths[i] ?? 0)).join('  ');
  return [line(cols), line(widths.map((w) => '-'.repeat(w))), ...cells.map(line)].join('\n');
};

const prettyPrint = (data: unknown): string => {
  if (Array.isArray(data)) return data.every((d) => typeof d === 'object' && d !== null) ? table(data as Record<string, unknown>[]) : data.map(flat).join('\n');
  if (typeof data === 'object' && data !== null) {
    const o = data as Record<string, unknown>;
    if (Array.isArray(o['items'])) return prettyPrint(o['items']) + (o['total'] !== undefined ? `\n(${(o['items'] as unknown[]).length} of ${asText(o['total'])})` : '');
    return Object.entries(o)
      .map(([k, v]) => `${k}: ${typeof v === 'object' && v !== null && !('displayName' in v) ? '\n' + JSON.stringify(v, null, 2) : flat(v)}`)
      .join('\n');
  }
  return flat(data);
};

export const emit = (data: unknown, opts: OutputOptions): void => {
  const text = opts.pretty ? prettyPrint(data) : JSON.stringify(data);
  process.stdout.write(redact(text, opts.secrets) + '\n');
};

export const warn = (message: string, opts: OutputOptions): void => {
  process.stderr.write(redact(message, opts.secrets) + '\n');
};

export const emitError = (e: unknown, opts: OutputOptions): number => {
  const err = e instanceof AppError ? e : new AppError('REJECTED', e instanceof Error ? e.message : String(e));
  const body: Record<string, unknown> = { code: err.code, message: err.message };
  if (err.hint) body['hint'] = err.hint;
  if (err.details !== undefined) body['details'] = err.details;
  process.stderr.write(redact(JSON.stringify(body), opts.secrets) + '\n');
  return err.exitCode;
};

export { ExitCode };
