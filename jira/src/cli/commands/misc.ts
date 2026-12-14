import type { Command } from 'commander';
import { loadFields } from '../../tracking/application/fields.js';
import { addWatcher, listWatchers, removeWatcher } from '../../tracking/application/watchers.js';
import { resolvePerson } from '../../tracking/application/people.js';
import type { Runtime } from '../runtime.js';

export const registerMiscCommands = (program: Command, rt: Runtime): void => {
  const watcher = program.command('watcher').description('Watchers: list, add, remove');
  watcher.command('list <key>').action((key: string) => rt.run(async () => listWatchers(await rt.tracking(), key)));
  watcher.command('add <key> <who>').action((key: string, who: string) => rt.run(async () => addWatcher(await rt.tracking(), key, who)));
  watcher.command('remove <key> <who>').action((key: string, who: string) => rt.run(async () => removeWatcher(await rt.tracking(), key, who)));

  const field = program.command('field').description('Field Names of the active site');
  field
    .command('list')
    .option('--custom', 'only custom fields')
    .action((o: { custom?: boolean }) => rt.run(async () => (await loadFields(await rt.tracking())).filter((f) => !o.custom || f.custom)));
  field.command('refresh').description('Drop and rebuild the field cache').action(() => rt.run(async () => ({ fields: (await loadFields(await rt.tracking(), true)).length })));

  program
    .command('user <query>')
    .description('Resolve a person by name, email, or "me"')
    .action((q: string) => rt.run(async () => resolvePerson((await rt.tracking()).jira, q)));
};
