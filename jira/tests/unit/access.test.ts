import { mkdtemp, readFile, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { addProfile } from '../../src/access/application/manageProfiles.js';
import { resolveActiveProfile } from '../../src/access/application/resolveActiveProfile.js';
import { FileProfileStore, parseDotenv } from '../../src/access/infrastructure/fileProfileStore.js';
import { ProcessSelectionSources } from '../../src/access/infrastructure/processSelectionSources.js';

const base = { site: 'https://x.atlassian.net/', email: 'a@b.co', token: 'secret-token' };

describe('access', () => {
  it('saves profiles with mode 600 and strips trailing slash from site', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'jira-skill-'));
    const store = new FileProfileStore(dir);
    const summary = await addProfile(store, { name: 'work', ...base, readOnly: true }, false);
    expect(summary).not.toHaveProperty('token');
    expect(summary.site).toBe('https://x.atlassian.net');
    const mode = (await stat(join(dir, 'profiles', 'work.env'))).mode & 0o777;
    expect(mode).toBe(0o600);
    expect(await readFile(join(dir, 'profiles', 'work.env'), 'utf8')).toContain('JIRA_READ_ONLY=1');
    expect(await store.getDefaultName()).toBe('work');
    expect((await store.load('work'))?.readOnly).toBe(true);
  });

  it('rejects invalid profiles with field-level hints', async () => {
    const store = new FileProfileStore(await mkdtemp(join(tmpdir(), 'jira-skill-')));
    await expect(addProfile(store, { name: 'Bad Name', ...base }, false)).rejects.toMatchObject({ code: 'CONFIG', hint: expect.stringContaining('name') });
  });

  it('resolves in order: flag, env credentials, JIRA_PROFILE, directory, default', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'jira-skill-'));
    const store = new FileProfileStore(dir);
    await addProfile(store, { name: 'def', ...base }, true);
    await addProfile(store, { name: 'named', ...base }, false);
    await addProfile(store, { name: 'flagged', ...base }, false);
    const deps = (env: Record<string, string>, cwd = dir) => ({ store, sources: new ProcessSelectionSources(env, cwd) });

    expect((await resolveActiveProfile(deps({}), 'flagged')).via).toBe('flag');
    const viaEnv = await resolveActiveProfile(deps({ JIRA_SITE: base.site, JIRA_EMAIL: base.email, JIRA_TOKEN: 't', JIRA_READ_ONLY: 'true', JIRA_PROFILE: 'named' }));
    expect(viaEnv).toMatchObject({ via: 'env-credentials', profile: { name: 'env', readOnly: true } });
    expect((await resolveActiveProfile(deps({ JIRA_PROFILE: 'named' }))).profile.name).toBe('named');
    expect((await resolveActiveProfile(deps({}))).via).toBe('default');
    await expect(resolveActiveProfile(deps({ JIRA_PROFILE: 'ghost' }))).rejects.toMatchObject({ code: 'CONFIG', hint: expect.stringContaining('def, flagged, named') });
  });

  it('parses dotenv with quotes, comments and export', () => {
    expect(parseDotenv('# c\nexport A="x=y"\nB=\'z\'\nC=1\n')).toEqual({ A: 'x=y', B: 'z', C: '1' });
  });
});
