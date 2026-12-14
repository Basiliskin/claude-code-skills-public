import type { Command } from 'commander';
import { addBlocker, addLink, listBlockers, listLinks, listLinkTypes, removeBlocker, removeLink } from '../../tracking/application/links.js';
import type { Runtime } from '../runtime.js';

export const registerLinkCommands = (program: Command, rt: Runtime): void => {
  const link = program.command('link').description('Issue links, including blockers');
  link.command('types').description('List link types on this site').action(() => rt.run(async () => listLinkTypes(await rt.tracking())));
  link.command('list <key>').description('Links of an issue, with direction and relation').action((key: string) => rt.run(async () => listLinks(await rt.tracking(), key)));
  link
    .command('add <from> <type> <to>')
    .description('Create a link: "<from> <type> <to>", e.g. link add A-1 Blocks B-2')
    .action((from: string, type: string, to: string) => rt.run(async () => addLink(await rt.tracking(), from, type, to)));
  link
    .command('remove <key> <other>')
    .description('Delete the link between two issues (requires --yes)')
    .option('--type <name>', 'needed when several link types connect the two')
    .action((key: string, other: string, o: { type?: string }) => rt.run(async () => removeLink(await rt.tracking(), key, other, o.type)));

  const blocker = program.command('blocker').description('Blocking Links: what blocks an issue');
  blocker.command('list <key>').description('Issues that block <key>').action((key: string) => rt.run(async () => listBlockers(await rt.tracking(), key)));
  blocker.command('add <key> <blockerKey>').description('Record that <blockerKey> blocks <key>').action((key: string, b: string) => rt.run(async () => addBlocker(await rt.tracking(), key, b)));
  blocker
    .command('remove <key> <blockerKey>')
    .description('Remove the Blocks link so <blockerKey> no longer blocks <key> (requires --yes)')
    .action((key: string, b: string) => rt.run(async () => removeBlocker(await rt.tracking(), key, b)));
};
