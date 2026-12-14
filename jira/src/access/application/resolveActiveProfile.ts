import { configError } from '../../shared/errors.js';
import type { Profile } from '../domain/profile.js';
import type { ProfileStore, SelectionSources } from './ports.js';

export interface ResolveDeps {
  store: ProfileStore;
  sources: SelectionSources;
}

export interface Resolved {
  profile: Profile;
  /** Where the selection came from; shown by `jira doctor` and in dry-run output. */
  via: 'flag' | 'env-credentials' | 'env-name' | 'directory' | 'default';
}

const loadNamed = async (store: ProfileStore, name: string, via: Resolved['via']): Promise<Resolved> => {
  const profile = await store.load(name);
  if (!profile) {
    const known = await store.list();
    throw configError(
      `profile '${name}' not found (selected via ${via})`,
      known.length > 0 ? `known profiles: ${known.join(', ')}` : 'create one with: jira profile add <name>',
    );
  }
  return { profile, via };
};

/**
 * Resolution order: --profile flag, env credentials, JIRA_PROFILE, .jira-profile file, default.
 */
export const resolveActiveProfile = async (deps: ResolveDeps, flag?: string): Promise<Resolved> => {
  if (flag) return loadNamed(deps.store, flag, 'flag');

  const fromEnv = deps.sources.envProfile();
  if (fromEnv) return { profile: fromEnv, via: 'env-credentials' };

  const envName = deps.sources.envProfileName();
  if (envName) return loadNamed(deps.store, envName, 'env-name');

  const dirName = await deps.sources.directoryProfileName();
  if (dirName) return loadNamed(deps.store, dirName, 'directory');

  const def = await deps.store.getDefaultName();
  if (def) return loadNamed(deps.store, def, 'default');

  throw configError(
    'no profile selected',
    'use --profile <name>, set JIRA_PROFILE, add a .jira-profile file, or run: jira profile default <name>',
  );
};
