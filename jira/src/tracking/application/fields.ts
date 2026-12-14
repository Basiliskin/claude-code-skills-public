import { FieldNameResolver } from '../domain/fieldNames.js';
import type { FieldDefinition } from '../domain/issue.js';
import type { TrackingDeps } from './context.js';

export const loadFields = async (deps: TrackingDeps, refresh = false): Promise<FieldDefinition[]> => {
  if (!refresh) {
    const cached = await deps.fieldCache.read();
    if (cached) return cached;
  }
  const fresh = await deps.jira.listFields();
  await deps.fieldCache.write(fresh);
  return fresh;
};

export const fieldResolver = async (deps: TrackingDeps): Promise<FieldNameResolver> =>
  new FieldNameResolver(await loadFields(deps));

/** Converts a `{ "Field Name": value }` map to `{ fieldId: value }`. Retries once with a refreshed cache on unknown names. */
export const resolveFieldMap = async (deps: TrackingDeps, byName: Record<string, unknown>): Promise<Record<string, unknown>> => {
  const attempt = (resolver: FieldNameResolver): Record<string, unknown> =>
    Object.fromEntries(Object.entries(byName).map(([k, v]) => [resolver.resolve(k).id, v]));
  try {
    return attempt(await fieldResolver(deps));
  } catch (first) {
    const refreshed = new FieldNameResolver(await loadFields(deps, true));
    try {
      return attempt(refreshed);
    } catch {
      throw first;
    }
  }
};

/** Converts a list of field names/ids from --fields into ids. Unknown names pass through for Jira to reject. */
export const resolveFieldIds = async (deps: TrackingDeps, names: string[]): Promise<string[]> => {
  const resolver = await fieldResolver(deps);
  return names.map((n) => {
    try {
      return resolver.resolve(n).id;
    } catch {
      return n;
    }
  });
};
