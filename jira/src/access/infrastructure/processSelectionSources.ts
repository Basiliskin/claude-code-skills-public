import { readFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { ENV_PROFILE_NAME, type Profile } from '../domain/profile.js';
import type { SelectionSources } from '../application/ports.js';
import { envToProfile } from './fileProfileStore.js';

const MARKER = '.jira-profile';

export class ProcessSelectionSources implements SelectionSources {
  constructor(
    private readonly env: Record<string, string | undefined> = process.env,
    private readonly cwd: string = process.cwd(),
  ) {}

  envProfile(): Profile | undefined {
    const { JIRA_SITE, JIRA_EMAIL, JIRA_TOKEN } = this.env;
    if (!JIRA_SITE || !JIRA_EMAIL || !JIRA_TOKEN) return undefined;
    return envToProfile(ENV_PROFILE_NAME, this.env);
  }

  envProfileName(): string | undefined {
    return this.env['JIRA_PROFILE'] || undefined;
  }

  async directoryProfileName(): Promise<string | undefined> {
    let dir = this.cwd;
    for (;;) {
      try {
        const v = (await readFile(join(dir, MARKER), 'utf8')).trim();
        if (v) return v;
      } catch {
        /* not here, walk up */
      }
      const parent = dirname(dir);
      if (parent === dir) return undefined;
      dir = parent;
    }
  }
}
