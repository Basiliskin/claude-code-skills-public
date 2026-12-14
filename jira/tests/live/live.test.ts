/**
 * Live suite. Runs only when JIRA_TEST_PROFILE names a profile marked `test: true`
 * and JIRA_TEST_PROJECT names a throwaway project on that site. Creates and cleans up its own issues.
 *
 *   JIRA_TEST_PROFILE=sandbox JIRA_TEST_PROJECT=SBX npm run test:live
 */
import { mkdtempSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { FileProfileStore } from '../../src/access/infrastructure/fileProfileStore.js';
import type { TrackingDeps, WriteResult } from '../../src/tracking/application/context.js';
import { addComment, deleteComment, listComments } from '../../src/tracking/application/comments.js';
import { createIssue, editIssue, getIssue, searchIssues, transitionIssue, listTransitions } from '../../src/tracking/application/issues.js';
import { addBlocker, listBlockers, removeBlocker } from '../../src/tracking/application/links.js';
import { deleteAttachment, downloadAttachment, listAttachments, uploadAttachments } from '../../src/tracking/application/attachments.js';
import { addWatcher, listWatchers, removeWatcher } from '../../src/tracking/application/watchers.js';
import { MemoryFieldCache } from '../unit/fakes.js';
import { JiraHttpClient } from '../../src/tracking/infrastructure/httpClient.js';
import { HttpJiraGateway } from '../../src/tracking/infrastructure/httpJiraGateway.js';
import { NodeFileSystem } from '../../src/tracking/infrastructure/nodeFileSystem.js';

const profileName = process.env['JIRA_TEST_PROFILE'];
const project = process.env['JIRA_TEST_PROJECT'];
const enabled = Boolean(profileName && project);

const isDry = (r: unknown): r is { dryRun: true } => typeof r === 'object' && r !== null && 'dryRun' in r;
const real = <T>(r: WriteResult<T>): T => {
  if (isDry(r)) throw new Error('unexpected dry run');
  return r;
};

describe.skipIf(!enabled)('live Jira', () => {
  let deps: TrackingDeps;
  const created: string[] = [];

  beforeAll(async () => {
    const profile = await new FileProfileStore().load(profileName as string);
    if (!profile) throw new Error(`profile ${profileName} not found`);
    if (!profile.test) throw new Error(`profile ${profileName} is not marked test=true; refusing to run live tests against it`);
    if (profile.readOnly) throw new Error('live tests need a writable test profile');
    const jira = new HttpJiraGateway(new JiraHttpClient({ site: profile.site, email: profile.email, token: profile.token }));
    deps = { jira, fieldCache: new MemoryFieldCache(), fs: new NodeFileSystem(), actor: { profileName: profile.name, readOnly: false, defaultProject: project as string, defaultIssueType: 'Task' }, write: { dryRun: false, yes: true } };
  });

  afterAll(async () => {
    // Jira has no undo; leave issues findable by label for manual cleanup, but close them.
    for (const key of created) {
      const ts = await listTransitions(deps, key).catch(() => []);
      const done = ts.find((t) => /done|closed|resolved/i.test(t.to.name));
      if (done) await transitionIssue(deps, key, { to: done.id, fields: {} }).catch(() => undefined);
    }
  });

  const make = async (summary: string): Promise<string> => {
    const r = real(await createIssue(deps, { summary, description: { markdown: `# live test\n\n- **bold** item\n\n\`\`\`ts\nconst a = 1;\n\`\`\`` }, fields: {}, labels: ['jira-skill-live-test'] }));
    created.push(r.key);
    return r.key;
  };

  it('creates, reads back Markdown, edits, searches', async () => {
    const key = await make('jira-skill live: issue');
    const { issue } = await getIssue(deps, key, [], false);
    expect(issue.description).toContain('**bold** item');
    expect(issue.description).toContain('```ts');
    await editIssue(deps, key, { summary: 'jira-skill live: issue (edited)', fields: {}, labelsAdd: ['edited'] });
    const again = await getIssue(deps, key, [], true);
    expect(again.issue.summary).toContain('(edited)');
    expect(again.issue.labels).toContain('edited');
    expect(again.changelog?.length).toBeGreaterThan(0);
    const found = await searchIssues(deps, { jql: `key = ${key}`, fields: [], limit: 10, all: false });
    expect(found.items.map((i) => i.key)).toEqual([key]);
  });

  it('comments: add with mention, list, delete', async () => {
    const key = await make('jira-skill live: comments');
    const me = await deps.jira.myself();
    const c = real(await addComment(deps, key, { markdown: `hello @[${me.displayName}] with \`code\`` }));
    const list = await listComments(deps, key);
    expect(list.map((x) => x.id)).toContain(c.id);
    expect(list.find((x) => x.id === c.id)?.body).toContain(`@[${me.displayName}]`);
    await deleteComment(deps, key, c.id);
    expect((await listComments(deps, key)).map((x) => x.id)).not.toContain(c.id);
  });

  it('blockers: add, list, remove', async () => {
    const a = await make('jira-skill live: blocked');
    const b = await make('jira-skill live: blocker');
    await addBlocker(deps, a, b);
    expect((await listBlockers(deps, a)).map((l) => l.other.key)).toEqual([b]);
    await removeBlocker(deps, a, b);
    expect(await listBlockers(deps, a)).toEqual([]);
  });

  it('attachments: upload, list, download, delete', async () => {
    const key = await make('jira-skill live: attachments');
    const dir = mkdtempSync(join(tmpdir(), 'jira-live-'));
    const src = join(dir, 'note.txt');
    writeFileSync(src, 'hello attachment');
    const up = real(await uploadAttachments(deps, key, [src]));
    expect(up).toHaveLength(1);
    expect((await listAttachments(deps, key)).map((a) => a.filename)).toContain('note.txt');
    const dl = await downloadAttachment(deps, key, 'note.txt', join(dir, 'out'));
    expect(dl.size).toBe(16);
    await deleteAttachment(deps, key, 'note.txt');
    expect(await listAttachments(deps, key)).toEqual([]);
  });

  it('watchers: add, list, remove', async () => {
    const key = await make('jira-skill live: watchers');
    const me = await deps.jira.myself();
    await removeWatcher(deps, key, 'me').catch(() => undefined);
    await addWatcher(deps, key, 'me');
    expect((await listWatchers(deps, key)).map((w) => w.accountId)).toContain(me.accountId);
    await removeWatcher(deps, key, 'me');
    expect((await listWatchers(deps, key)).map((w) => w.accountId)).not.toContain(me.accountId);
  });
});
