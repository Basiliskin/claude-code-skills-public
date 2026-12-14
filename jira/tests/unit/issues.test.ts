import { describe, expect, it } from 'vitest';
import { createIssue, editIssue, searchIssues } from '../../src/tracking/application/issues.js';
import { makeDeps } from './fakes.js';

describe('issues', () => {
  it('create fails with Field Names when required fields are missing', async () => {
    await expect(createIssue(makeDeps(), { project: 'T', type: 'Task', summary: 's', description: {}, fields: {} })).rejects.toMatchObject({
      code: 'USAGE',
      message: expect.stringContaining('Story Points'),
    });
  });

  it('create resolves Field Names to ids', async () => {
    const deps = makeDeps();
    const r = await createIssue(deps, { project: 'T', type: 'Task', summary: 's', description: { markdown: 'hi' }, fields: { 'story points': 5 } });
    expect(r).toEqual({ key: 'TT-1', id: '1', url: 'https://example.atlassian.net/browse/TT-1' });
    const call = deps.jira.calls.find((c) => c.method === 'createIssue');
    expect(call?.args[0]).toMatchObject({ fields: { customfield_10016: 5 }, description: { type: 'doc' } });
  });

  it('create uses profile defaults for project and type', async () => {
    const deps = makeDeps({ actor: { defaultProject: 'T', defaultIssueType: 'Bug' } });
    await createIssue(deps, { summary: 's', description: {}, fields: { 'Story Points': 1 } });
    expect(deps.jira.calls.find((c) => c.method === 'createIssue')?.args[0]).toMatchObject({ projectKey: 'T', issueType: 'Bug' });
  });

  it('edit refuses an empty edit', async () => {
    await expect(editIssue(makeDeps(), 'TT-1', { fields: {} })).rejects.toMatchObject({ code: 'USAGE' });
  });

  it('search respects --limit and drains with --all', async () => {
    const limited = await searchIssues(makeDeps(), { jql: 'x', fields: [], limit: 30, all: false });
    expect(limited.items).toHaveLength(30);
    expect(limited.nextPageToken).toBe('p2');
    const all = await searchIssues(makeDeps(), { jql: 'x', fields: [], limit: 50, all: true });
    expect(all.items).toHaveLength(200);
    expect(all.nextPageToken).toBeUndefined();
  });
});
