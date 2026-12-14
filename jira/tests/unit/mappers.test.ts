import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { toIssue, toLinks } from '../../src/tracking/infrastructure/mappers.js';

const fixture = JSON.parse(readFileSync(new URL('../fixtures/issue.json', import.meta.url), 'utf8'));

describe('mappers', () => {
  it('maps a raw issue to the compact shape with Markdown description and named custom fields', () => {
    const issue = toIssue(fixture, 'https://example.atlassian.net', (id) => (id === 'customfield_10016' ? 'Story Points' : id));
    expect(issue).toMatchObject({ key: 'DEMO-1', summary: 'Fix login', type: 'Bug', status: { name: 'In Progress', category: 'In Progress' }, assignee: { displayName: 'Alice Smith' }, labels: ['auth'] });
    expect(issue.description).toBe('Steps:\n\n- open page\n- click **login**');
    expect(issue.fields).toEqual({ 'Story Points': 3, customfield_10099: 'High' });
    expect(issue.url).toBe('https://example.atlassian.net/browse/DEMO-1');
  });

  it('maps links with direction and relation', () => {
    const links = toLinks(fixture.fields.issuelinks);
    expect(links).toEqual([
      { id: '501', type: 'Blocks', direction: 'inward', relation: 'is blocked by', other: { key: 'DEMO-2', summary: 'Upstream', status: 'To Do' } },
      { id: '502', type: 'Relates', direction: 'outward', relation: 'relates to', other: { key: 'DEMO-3', summary: 'Docs', status: 'Done' } },
    ]);
  });
});
