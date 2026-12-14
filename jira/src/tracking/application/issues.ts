import { usageError } from '../../shared/errors.js';
import { invalidIssueKey } from '../domain/errors.js';
import { isIssueKey, type ChangelogEntry, type Issue, type IssueKey, type Page, type Transition } from '../domain/issue.js';
import { performWrite, type TrackingDeps, type WriteResult } from './context.js';
import { resolveFieldIds, resolveFieldMap } from './fields.js';
import { resolvePerson } from './people.js';
import { toAdf, type RichTextInput } from './richtext.js';

export const DEFAULT_FIELDS = ['summary', 'status', 'issuetype', 'priority', 'assignee', 'reporter', 'labels', 'created', 'updated'];

export const assertKey = (s: string): IssueKey => {
  const k = s.trim().toUpperCase();
  if (!isIssueKey(k)) throw invalidIssueKey(s);
  return k;
};

export const getIssue = async (
  deps: TrackingDeps,
  key: string,
  extraFields: string[],
  withChangelog: boolean,
): Promise<{ issue: Issue; changelog?: ChangelogEntry[] }> => {
  const k = assertKey(key);
  const ids = await resolveFieldIds(deps, extraFields);
  const { issue, changelog } = await deps.jira.getIssue(k, [...DEFAULT_FIELDS, 'description', ...ids], withChangelog);
  return withChangelog ? { issue, changelog } : { issue };
};

export interface SearchOptions {
  jql: string;
  fields: string[];
  limit: number;
  all: boolean;
}

export const searchIssues = async (deps: TrackingDeps, opts: SearchOptions): Promise<Page<Issue>> => {
  const fields = [...DEFAULT_FIELDS, ...(await resolveFieldIds(deps, opts.fields))];
  const items: Issue[] = [];
  let token: string | undefined;
  let total: number | undefined;
  do {
    const page = await deps.jira.searchIssues({
      jql: opts.jql,
      fields,
      maxResults: Math.min(100, opts.all ? 100 : opts.limit - items.length),
      ...(token ? { nextPageToken: token } : {}),
    });
    items.push(...page.items);
    total = page.total ?? total;
    token = page.nextPageToken;
  } while (token && (opts.all || items.length < opts.limit));
  const result: Page<Issue> = { items: opts.all ? items : items.slice(0, opts.limit) };
  if (total !== undefined) result.total = total;
  if (token) result.nextPageToken = token;
  return result;
};

export interface CreateOptions {
  project?: string;
  type?: string;
  summary: string;
  description: RichTextInput;
  fields: Record<string, unknown>;
  assignee?: string;
  labels?: string[];
}

export const createIssue = async (deps: TrackingDeps, opts: CreateOptions): Promise<WriteResult<{ key: IssueKey; id: string; url: string }>> => {
  const projectKey = opts.project ?? deps.actor.defaultProject;
  const issueType = opts.type ?? deps.actor.defaultIssueType;
  if (!projectKey) throw usageError('project is required', 'pass --project <KEY> or set a default project on the profile');
  if (!issueType) throw usageError('issue type is required', 'pass --type <name> or set a default issue type on the profile');

  const fields = await resolveFieldMap(deps, opts.fields);
  if (opts.labels) fields['labels'] = opts.labels;
  if (opts.assignee) fields['assignee'] = { accountId: (await resolvePerson(deps.jira, opts.assignee)).accountId };

  // Pre-check required fields so the failure names Field Names, not Jira's raw error.
  const required = await deps.jira.requiredFieldsForCreate(projectKey, issueType);
  const provided = new Set(['summary', 'description', 'project', 'issuetype', ...Object.keys(fields)]);
  const missing = required.filter((r) => !r.hasDefault && !provided.has(r.id));
  if (missing.length > 0) {
    throw usageError(
      `missing required fields for ${projectKey}/${issueType}: ${missing.map((m) => m.name).join(', ')}`,
      `pass them with --field "<Name>=<value>"` +
        missing
          .filter((m) => m.allowedValues && m.allowedValues.length > 0)
          .map((m) => `; ${m.name} allows: ${(m.allowedValues ?? []).join(', ')}`)
          .join(''),
    );
  }

  const description = opts.description.markdown !== undefined || opts.description.rawAdf !== undefined ? await toAdf(deps.jira, opts.description) : undefined;
  const input = { projectKey, issueType, summary: opts.summary, ...(description ? { description } : {}), fields };
  return performWrite(deps, { action: 'issue create', payload: input }, async () => {
    const created = await deps.jira.createIssue(input);
    return { ...created, url: `${deps.jira.siteUrl}/browse/${created.key}` };
  });
};

export interface EditOptions {
  summary?: string;
  description?: RichTextInput;
  fields: Record<string, unknown>;
  labelsAdd?: string[];
  labelsRemove?: string[];
}

export const editIssue = async (deps: TrackingDeps, key: string, opts: EditOptions): Promise<WriteResult<{ key: IssueKey }>> => {
  const k = assertKey(key);
  const fields = await resolveFieldMap(deps, opts.fields);
  if (opts.summary !== undefined) fields['summary'] = opts.summary;
  if (opts.description) fields['description'] = await toAdf(deps.jira, opts.description);
  const update: Record<string, unknown> = {};
  if (opts.labelsAdd?.length || opts.labelsRemove?.length) {
    update['labels'] = [...(opts.labelsAdd ?? []).map((l) => ({ add: l })), ...(opts.labelsRemove ?? []).map((l) => ({ remove: l }))];
  }
  if (Object.keys(fields).length === 0 && Object.keys(update).length === 0) throw usageError('nothing to edit');
  const payload = { fields, update };
  return performWrite(deps, { action: `issue edit ${k}`, payload }, async () => {
    await deps.jira.editIssue(k, payload);
    return { key: k };
  });
};

export const assignIssue = async (deps: TrackingDeps, key: string, who: string): Promise<WriteResult<{ key: IssueKey; assignee: string | null }>> => {
  const k = assertKey(key);
  const person = who.toLowerCase() === 'unassigned' ? null : await resolvePerson(deps.jira, who);
  return performWrite(deps, { action: `issue assign ${k}`, payload: { assignee: person?.displayName ?? null } }, async () => {
    await deps.jira.assignIssue(k, person?.accountId ?? null);
    return { key: k, assignee: person?.displayName ?? null };
  });
};

export const listTransitions = (deps: TrackingDeps, key: string): Promise<Transition[]> => deps.jira.listTransitions(assertKey(key));

export interface TransitionOptions {
  to: string;
  resolution?: string;
  fields: Record<string, unknown>;
  comment?: RichTextInput;
}

export const transitionIssue = async (deps: TrackingDeps, key: string, opts: TransitionOptions): Promise<WriteResult<{ key: IssueKey; transition: string; status: string }>> => {
  const k = assertKey(key);
  const available = await deps.jira.listTransitions(k);
  const match = available.find((t) => t.name.toLowerCase() === opts.to.toLowerCase() || t.id === opts.to || t.to.name.toLowerCase() === opts.to.toLowerCase());
  if (!match) {
    throw usageError(`no transition '${opts.to}' from the current status`, `available: ${available.map((t) => `${t.name} -> ${t.to.name}`).join('; ')}`);
  }
  const fields = await resolveFieldMap(deps, opts.fields);
  if (opts.resolution) fields['resolution'] = { name: opts.resolution };
  const comment = opts.comment ? await toAdf(deps.jira, opts.comment) : undefined;
  const payload = { transition: match.name, to: match.to.name, fields, comment };
  return performWrite(deps, { action: `issue transition ${k}`, payload }, async () => {
    await deps.jira.transitionIssue(k, match.id, fields, comment);
    return { key: k, transition: match.name, status: match.to.name };
  });
};
