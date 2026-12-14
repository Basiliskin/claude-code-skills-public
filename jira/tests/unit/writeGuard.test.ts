import { describe, expect, it } from 'vitest';
import { deleteComment } from '../../src/tracking/application/comments.js';
import { assignIssue } from '../../src/tracking/application/issues.js';
import { AppError } from '../../src/shared/errors.js';
import { makeDeps } from './fakes.js';

const codeOf = async (p: Promise<unknown>): Promise<string | undefined> => {
  try { await p; return undefined; } catch (e) { return e instanceof AppError ? e.code : 'other'; }
};

describe('write guard', () => {
  it('refuses writes under a read-only profile', async () => {
    const deps = makeDeps({ actor: { readOnly: true } });
    expect(await codeOf(assignIssue(deps, 'TT-1', 'me'))).toBe('REFUSED');
    expect(deps.jira.calls.map((c) => c.method)).not.toContain('assignIssue');
  });

  it('requires --yes for destructive commands', async () => {
    const deps = makeDeps();
    expect(await codeOf(deleteComment(deps, 'TT-1', '7'))).toBe('REFUSED');
    expect(deps.jira.calls).toHaveLength(0);
  });

  it('runs destructive commands with --yes', async () => {
    const deps = makeDeps({ write: { yes: true } });
    expect(await deleteComment(deps, 'TT-1', '7')).toEqual({ deleted: '7' });
    expect(deps.jira.calls[0]).toEqual({ method: 'deleteComment', args: ['TT-1', '7'] });
  });

  it('dry-run returns the plan and never calls the gateway, even without --yes', async () => {
    const deps = makeDeps({ write: { dryRun: true } });
    const r = await deleteComment(deps, 'TT-1', '7');
    expect(r).toMatchObject({ dryRun: true, action: 'comment delete TT-1/7' });
    expect(deps.jira.calls).toHaveLength(0);
  });

  it('rejects malformed issue keys before any network call', async () => {
    expect(await codeOf(assignIssue(makeDeps(), 'nope', 'me'))).toBe('USAGE');
  });
});
