import type { Command } from 'commander';
import { addComment, deleteComment, editComment, listComments } from '../../tracking/application/comments.js';
import { requireRichText } from '../parse.js';
import type { Runtime } from '../runtime.js';

type Body = { body?: string; bodyFile?: string; rawAdf?: string };

export const registerCommentCommands = (program: Command, rt: Runtime): void => {
  const comment = program.command('comment').description('Comments: list, add, edit, delete');
  const withBody = (c: Command): Command => c.option('--body <markdown>').option('--body-file <path>').option('--raw-adf <json>');

  comment.command('list <key>').description('All comments as Markdown, oldest first').action((key: string) => rt.run(async () => listComments(await rt.tracking(), key)));
  withBody(comment.command('add <key>').description('Add a comment. Mention people with @[Display Name].')).action((key: string, o: Body) =>
    rt.run(async () => addComment(await rt.tracking(), key, requireRichText(o, (p) => rt.readText(p)))),
  );
  withBody(comment.command('edit <key> <commentId>').description('Replace a comment body')).action((key: string, id: string, o: Body) =>
    rt.run(async () => editComment(await rt.tracking(), key, id, requireRichText(o, (p) => rt.readText(p)))),
  );
  comment.command('delete <key> <commentId>').description('Delete a comment (requires --yes)').action((key: string, id: string) => rt.run(async () => deleteComment(await rt.tracking(), key, id)));
};
