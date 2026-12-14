import type { Command } from 'commander';
import { addProfile, doctor, listProfiles, removeProfile, setDefaultProfile } from '../../access/application/manageProfiles.js';
import { HttpCredentialChecker } from '../../access/infrastructure/httpCredentialChecker.js';
import type { Runtime } from '../runtime.js';

export const registerProfileCommands = (program: Command, rt: Runtime): void => {
  const profile = program.command('profile').description('Manage named profiles (credentials live under ~/.config/jira-skill)');

  profile
    .command('add <name>')
    .description('Create or replace a profile. Token is read from --token or the JIRA_TOKEN_INPUT env var.')
    .requiredOption('--site <url>', 'https://your-site.atlassian.net')
    .requiredOption('--email <email>')
    .option('--token <token>', 'API token (prefer JIRA_TOKEN_INPUT to keep it out of shell history)')
    .option('--label <text>')
    .option('--project <key>', 'default project key')
    .option('--type <name>', 'default issue type')
    .option('--read-only', 'refuse every write under this profile')
    .option('--test', 'mark as a throwaway site usable by the live test suite')
    .option('--default', 'make this the default profile')
    .action((name: string, o: Record<string, string | boolean | undefined>) =>
      rt.run(() =>
        addProfile(
          rt.store,
          {
            name,
            site: o['site'],
            email: o['email'],
            token: o['token'] ?? process.env['JIRA_TOKEN_INPUT'],
            label: o['label'],
            defaultProject: o['project'],
            defaultIssueType: o['type'],
            readOnly: o['readOnly'] ?? false,
            test: o['test'] ?? false,
          },
          o['default'] === true,
        ),
      ),
    );

  profile.command('list').description('List profiles (never prints tokens)').action(() => rt.run(() => listProfiles(rt.store)));
  profile.command('remove <name>').description('Delete a profile file').action((name: string) => rt.run(async () => (await removeProfile(rt.store, name), { removed: name })));
  profile.command('default <name>').description('Set the default profile').action((name: string) => rt.run(async () => (await setDefaultProfile(rt.store, name), { default: name })));
  profile
    .command('current')
    .description('Show which profile would be used and why')
    .action(() =>
      rt.run(async () => {
        const { profile: p, via } = await rt.resolve();
        return { name: p.name, site: p.site, email: p.email, readOnly: p.readOnly, via };
      }),
    );

  program
    .command('doctor')
    .description('Verify credentials for the active profile, or --all profiles')
    .option('--all')
    .action((o: { all?: boolean }) =>
      rt.run(async () => {
        const checker = new HttpCredentialChecker((p) => rt.gatewayFor(p).myself());
        if (o.all) return doctor(rt.store, checker);
        const { profile: p } = await rt.resolve();
        return doctor(rt.store, checker, p);
      }),
    );
};
