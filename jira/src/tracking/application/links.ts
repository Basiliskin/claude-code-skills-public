import { notFoundError, usageError } from '../../shared/errors.js';
import { BLOCKS_LINK_TYPE, type Link, type LinkType } from '../domain/issue.js';
import { performWrite, type TrackingDeps, type WriteResult } from './context.js';
import { assertKey } from './issues.js';

export const listLinkTypes = (deps: TrackingDeps): Promise<LinkType[]> => deps.jira.listLinkTypes();
export const listLinks = (deps: TrackingDeps, key: string): Promise<Link[]> => deps.jira.listLinks(assertKey(key));

const findType = async (deps: TrackingDeps, name: string): Promise<LinkType> => {
  const types = await deps.jira.listLinkTypes();
  const t = types.find((x) => x.name.toLowerCase() === name.toLowerCase());
  if (!t) throw usageError(`unknown link type '${name}'`, `available: ${types.map((x) => x.name).join(', ')}`);
  return t;
};

/** `from <type> to`: e.g. `link add A Blocks B` means A blocks B (A is outward). */
export const addLink = async (deps: TrackingDeps, from: string, typeName: string, to: string): Promise<WriteResult<{ from: string; type: string; to: string }>> => {
  const [f, t] = [assertKey(from), assertKey(to)];
  const type = await findType(deps, typeName);
  return performWrite(deps, { action: 'link add', payload: { from: f, type: type.name, to: t } }, async () => {
    await deps.jira.addLink(type.name, f, t);
    return { from: f, type: type.name, to: t };
  });
};

/** Removes the link of the given type between two issues, in either direction. */
export const removeLink = async (deps: TrackingDeps, key: string, other: string, typeName?: string): Promise<WriteResult<{ removed: Link[] }>> => {
  const [k, o] = [assertKey(key), assertKey(other)];
  const links = (await deps.jira.listLinks(k)).filter((l) => l.other.key === o && (!typeName || l.type.toLowerCase() === typeName.toLowerCase()));
  if (links.length === 0) throw notFoundError(`no ${typeName ?? ''} link between ${k} and ${o}`.replace(/\s+/g, ' '), `see: jira link list ${k}`);
  if (links.length > 1 && !typeName) throw usageError(`${links.length} links between ${k} and ${o}`, `narrow with --type: ${links.map((l) => l.type).join(', ')}`);
  return performWrite(deps, { action: `link remove ${k} <-> ${o}`, payload: links, destructive: true }, async () => {
    for (const l of links) await deps.jira.deleteLink(l.id);
    return { removed: links };
  });
};

/** Lists Blocking Links where `key` is blocked by something. */
export const listBlockers = async (deps: TrackingDeps, key: string): Promise<Link[]> =>
  (await listLinks(deps, key)).filter((l) => l.type === BLOCKS_LINK_TYPE && l.direction === 'inward');

/** Removing a blocker = deleting the Blocks link between the two issues. */
export const removeBlocker = (deps: TrackingDeps, key: string, blockerKey: string): Promise<WriteResult<{ removed: Link[] }>> =>
  removeLink(deps, key, blockerKey, BLOCKS_LINK_TYPE);

export const addBlocker = (deps: TrackingDeps, key: string, blockerKey: string): Promise<WriteResult<{ from: string; type: string; to: string }>> =>
  addLink(deps, blockerKey, BLOCKS_LINK_TYPE, key);
