import type { Command } from 'commander';
import { DEFAULT_MAX_BYTES, deleteAttachment, downloadAttachment, listAttachments, uploadAttachments } from '../../tracking/application/attachments.js';
import type { Runtime } from '../runtime.js';

const cap = (v: string | undefined): number => (v ? Number(v) : DEFAULT_MAX_BYTES);

export const registerAttachmentCommands = (program: Command, rt: Runtime): void => {
  const att = program.command('attachment').description('Attachments: list, upload, download, delete');
  att.command('list <key>').action((key: string) => rt.run(async () => listAttachments(await rt.tracking(), key)));
  att
    .command('upload <key> <paths...>')
    .option('--max-bytes <n>', `size cap per file, default ${DEFAULT_MAX_BYTES}`)
    .action((key: string, paths: string[], o: { maxBytes?: string }) => rt.run(async () => uploadAttachments(await rt.tracking(), key, paths, cap(o.maxBytes))));
  att
    .command('download <key> <idOrName>')
    .option('--out <dir>', 'destination directory', '.')
    .option('--max-bytes <n>')
    .action((key: string, id: string, o: { out: string; maxBytes?: string }) => rt.run(async () => downloadAttachment(await rt.tracking(), key, id, o.out, cap(o.maxBytes))));
  att.command('delete <key> <idOrName>').description('Delete an attachment (requires --yes)').action((key: string, id: string) => rt.run(async () => deleteAttachment(await rt.tracking(), key, id)));
};
