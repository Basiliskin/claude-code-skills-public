import { notFoundError, refusedError } from '../../shared/errors.js';
import type { Attachment } from '../domain/issue.js';
import { performWrite, type TrackingDeps, type WriteResult } from './context.js';
import { assertKey } from './issues.js';

export const DEFAULT_MAX_BYTES = 50 * 1024 * 1024;

export const listAttachments = (deps: TrackingDeps, key: string): Promise<Attachment[]> => deps.jira.listAttachments(assertKey(key));

export const uploadAttachments = async (deps: TrackingDeps, key: string, paths: string[], maxBytes = DEFAULT_MAX_BYTES): Promise<WriteResult<Attachment[]>> => {
  const k = assertKey(key);
  const files = await Promise.all(paths.map((p) => deps.fs.readFile(p)));
  const tooBig = files.filter((f) => f.bytes.byteLength > maxBytes);
  if (tooBig.length > 0) throw refusedError(`file exceeds ${maxBytes} bytes: ${tooBig.map((f) => f.filename).join(', ')}`, 'raise the cap with --max-bytes <n>');
  return performWrite(deps, { action: `attachment upload ${k}`, payload: files.map((f) => ({ filename: f.filename, size: f.bytes.byteLength })) }, () => deps.jira.uploadAttachments(k, files));
};

const findAttachment = async (deps: TrackingDeps, key: string, idOrName: string): Promise<Attachment> => {
  const list = await deps.jira.listAttachments(assertKey(key));
  const a = list.find((x) => x.id === idOrName) ?? list.find((x) => x.filename === idOrName);
  if (!a) throw notFoundError(`no attachment '${idOrName}' on ${key}`, `see: jira attachment list ${key}`);
  return a;
};

export const downloadAttachment = async (deps: TrackingDeps, key: string, idOrName: string, outDir: string, maxBytes = DEFAULT_MAX_BYTES): Promise<{ path: string; size: number }> => {
  const a = await findAttachment(deps, key, idOrName);
  if (a.size > maxBytes) throw refusedError(`attachment is ${a.size} bytes, above the ${maxBytes} byte cap`, 'raise the cap with --max-bytes <n>');
  const bytes = await deps.jira.downloadAttachment(a.id);
  const path = await deps.fs.writeFile(outDir, a.filename, bytes);
  return { path, size: bytes.byteLength };
};

export const deleteAttachment = async (deps: TrackingDeps, key: string, idOrName: string): Promise<WriteResult<{ deleted: Attachment }>> => {
  const a = await findAttachment(deps, key, idOrName);
  return performWrite(deps, { action: `attachment delete ${a.filename}`, payload: a, destructive: true }, async () => {
    await deps.jira.deleteAttachment(a.id);
    return { deleted: a };
  });
};
