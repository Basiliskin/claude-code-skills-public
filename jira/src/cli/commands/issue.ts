import type { Command } from 'commander';
import { assignIssue, createIssue, editIssue, getIssue, listTransitions, searchIssues, transitionIssue } from '../../tracking/application/issues.js';
import { collect, parseFieldAssignments, parseList, richText } from '../parse.js';
import type { Runtime } from '../runtime.js';

type Opts = Record<string, string | string[] | boolean | undefined>;
const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);
const arr = (v: unknown): string[] | undefined => (Array.isArray(v) ? (v as string[]) : undefined);

export const registerIssueCommands = (program: Command, rt: Runtime): void => {
  const issue = program.command('issue').description('Issues: get, search, create, edit, assign, transition');

  issue
    .command('get <key>')
    .description('Fetch one issue. Description is returned as Markdown.')
    .option('--fields <list>', 'extra Field Names or ids, comma separated')
    .option('--changelog', 'include history')
    .action((key: string, o: Opts) => rt.run(async () => getIssue(await rt.tracking(), key, parseList(str(o['fields'])), o['changelog'] === true)));

  issue
    .command('search <jql>')
    .description('JQL search with pagination')
    .option('--fields <list>', 'extra Field Names, comma separated')
    .option('--limit <n>', 'max issues', '50')
    .option('--all', 'drain every page')
    .action((jql: string, o: Opts) => rt.run(async () => searchIssues(await rt.tracking(), { jql, fields: parseList(str(o['fields'])), limit: Number(o['limit'] ?? 50), all: o['all'] === true })));

  issue
    .command('create')
    .description('Create an issue. Required fields are pre-checked and reported by Field Name.')
    .requiredOption('--summary <text>')
    .option('--project <key>', 'defaults to the profile default')
    .option('--type <name>', 'issue type, defaults to the profile default')
    .option('--body <markdown>', 'description')
    .option('--body-file <path>')
    .option('--raw-adf <json>')
    .option('--field <assignment>', '"<Field Name>=<value>", repeatable', collect)
    .option('--assignee <who>', 'display name, email, or me')
    .option('--labels <list>', 'comma separated')
    .action((o: Opts) =>
      rt.run(async () =>
        createIssue(await rt.tracking(), {
          ...(str(o['project']) ? { project: str(o['project']) as string } : {}),
          ...(str(o['type']) ? { type: str(o['type']) as string } : {}),
          summary: str(o['summary']) ?? '',
          description: richText({ body: str(o['body']), bodyFile: str(o['bodyFile']), rawAdf: str(o['rawAdf']) }, (p) => rt.readText(p)) ?? {},
          fields: parseFieldAssignments(arr(o['field'])),
          ...(str(o['assignee']) ? { assignee: str(o['assignee']) as string } : {}),
          ...(str(o['labels']) ? { labels: parseList(str(o['labels'])) } : {}),
        }),
      ),
    );

  issue
    .command('edit <key>')
    .description('Edit fields by Field Name')
    .option('--summary <text>')
    .option('--body <markdown>', 'replace description')
    .option('--body-file <path>')
    .option('--raw-adf <json>')
    .option('--field <assignment>', '"<Field Name>=<value>", repeatable', collect)
    .option('--add-labels <list>')
    .option('--remove-labels <list>')
    .action((key: string, o: Opts) =>
      rt.run(async () => {
        const description = richText({ body: str(o['body']), bodyFile: str(o['bodyFile']), rawAdf: str(o['rawAdf']) }, (p) => rt.readText(p));
        return editIssue(await rt.tracking(), key, {
          ...(str(o['summary']) !== undefined ? { summary: str(o['summary']) as string } : {}),
          ...(description ? { description } : {}),
          fields: parseFieldAssignments(arr(o['field'])),
          labelsAdd: parseList(str(o['addLabels'])),
          labelsRemove: parseList(str(o['removeLabels'])),
        });
      }),
    );

  issue
    .command('assign <key> <who>')
    .description('Assign to a display name, email, "me", or "unassigned"')
    .action((key: string, who: string) => rt.run(async () => assignIssue(await rt.tracking(), key, who)));

  issue.command('transitions <key>').description('List available transitions').action((key: string) => rt.run(async () => listTransitions(await rt.tracking(), key)));

  issue
    .command('transition <key> <to>')
    .description('Move an issue; <to> is a transition name, id, or target status')
    .option('--resolution <name>')
    .option('--field <assignment>', 'repeatable', collect)
    .option('--comment <markdown>')
    .action((key: string, to: string, o: Opts) =>
      rt.run(async () =>
        transitionIssue(await rt.tracking(), key, {
          to,
          ...(str(o['resolution']) ? { resolution: str(o['resolution']) as string } : {}),
          fields: parseFieldAssignments(arr(o['field'])),
          ...(str(o['comment']) !== undefined ? { comment: { markdown: str(o['comment']) as string } } : {}),
        }),
      ),
    );
};
