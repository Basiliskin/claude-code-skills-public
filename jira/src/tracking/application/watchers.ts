import type { Person } from '../domain/issue.js';
import { performWrite, type TrackingDeps, type WriteResult } from './context.js';
import { assertKey } from './issues.js';
import { resolvePerson } from './people.js';

export const listWatchers = (deps: TrackingDeps, key: string): Promise<Person[]> => deps.jira.listWatchers(assertKey(key));

export const addWatcher = async (deps: TrackingDeps, key: string, who: string): Promise<WriteResult<Person>> => {
  const k = assertKey(key);
  const p = await resolvePerson(deps.jira, who);
  return performWrite(deps, { action: `watcher add ${k}`, payload: p.displayName }, async () => {
    await deps.jira.addWatcher(k, p.accountId);
    return p;
  });
};

export const removeWatcher = async (deps: TrackingDeps, key: string, who: string): Promise<WriteResult<Person>> => {
  const k = assertKey(key);
  const p = await resolvePerson(deps.jira, who);
  return performWrite(deps, { action: `watcher remove ${k}`, payload: p.displayName }, async () => {
    await deps.jira.removeWatcher(k, p.accountId);
    return p;
  });
};
