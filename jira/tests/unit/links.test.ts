import { describe, expect, it } from 'vitest';
import { listBlockers, removeBlocker, removeLink } from '../../src/tracking/application/links.js';
import { makeDeps } from './fakes.js';

const blocks = { id: 'L1', type: 'Blocks', direction: 'inward' as const, relation: 'is blocked by', other: { key: 'TT-2', summary: '', status: '' } };
const relates = { id: 'L2', type: 'Relates', direction: 'outward' as const, relation: 'relates to', other: { key: 'TT-2', summary: '', status: '' } };

describe('links', () => {
  it('lists only inward Blocks links as blockers', async () => {
    const deps = makeDeps();
    deps.jira.links = [blocks, relates, { ...blocks, id: 'L3', direction: 'outward', relation: 'blocks' }];
    expect((await listBlockers(deps, 'TT-1')).map((l) => l.id)).toEqual(['L1']);
  });

  it('removing a blocker deletes exactly the Blocks link', async () => {
    const deps = makeDeps({ write: { yes: true } });
    deps.jira.links = [blocks, relates];
    await removeBlocker(deps, 'TT-1', 'TT-2');
    expect(deps.jira.calls.filter((c) => c.method === 'deleteLink')).toEqual([{ method: 'deleteLink', args: ['L1'] }]);
  });

  it('demands --type when several links connect the two issues', async () => {
    const deps = makeDeps({ write: { yes: true } });
    deps.jira.links = [blocks, relates];
    await expect(removeLink(deps, 'TT-1', 'TT-2')).rejects.toMatchObject({ code: 'USAGE' });
  });

  it('reports a missing link as not found', async () => {
    await expect(removeLink(makeDeps({ write: { yes: true } }), 'TT-1', 'TT-9')).rejects.toMatchObject({ code: 'NOT_FOUND' });
  });
});
