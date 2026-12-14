import type { Attachment, ChangelogEntry, Comment, Issue, Link, Person, Status, Transition } from '../domain/issue.js';
import { asText } from '../../shared/text.js';
import { adfToMarkdown } from '../domain/richtext/adfToMarkdown.js';
import type { AdfNode } from '../domain/richtext/adf.js';

/* Raw Jira REST shapes, typed loosely on purpose: the API is wide and we only read what we need. */
export interface RawUser {
  accountId: string;
  displayName: string;
  emailAddress?: string;
}
export interface RawStatus {
  name: string;
  statusCategory?: { name?: string; key?: string };
}
export interface RawIssue {
  id: string;
  key: string;
  fields: Record<string, unknown>;
  changelog?: { histories?: RawHistory[] };
}
export interface RawHistory {
  id: string;
  author: RawUser;
  created: string;
  items: { field: string; fromString?: string | null; toString?: string | null }[];
}
export interface RawComment {
  id: string;
  author: RawUser;
  created: string;
  updated: string;
  body: unknown;
}
export interface RawIssueLink {
  id: string;
  type: { name: string; inward: string; outward: string };
  inwardIssue?: { key: string; fields?: { summary?: string; status?: RawStatus } };
  outwardIssue?: { key: string; fields?: { summary?: string; status?: RawStatus } };
}
export interface RawAttachment {
  id: string;
  filename: string;
  size: number;
  mimeType: string;
  author: RawUser;
  created: string;
}
export interface RawTransition {
  id: string;
  name: string;
  to: RawStatus;
}

export const toPerson = (u: RawUser | null | undefined): Person | undefined =>
  u ? { accountId: u.accountId, displayName: u.displayName, ...(u.emailAddress ? { email: u.emailAddress } : {}) } : undefined;

const toStatus = (s: RawStatus | undefined): Status => ({ name: s?.name ?? 'Unknown', category: s?.statusCategory?.name ?? 'Unknown' });

const named = (v: unknown): string | undefined => (typeof v === 'object' && v !== null && 'name' in v ? String((v).name) : undefined);

const STANDARD = new Set(['summary', 'status', 'issuetype', 'priority', 'assignee', 'reporter', 'labels', 'created', 'updated', 'description', 'issuelinks', 'attachment']);

/** Simplifies common Jira field values so the JSON is readable; everything else passes through. */
const simplify = (v: unknown): unknown => {
  if (v === null || v === undefined) return v;
  if (Array.isArray(v)) return v.map(simplify);
  if (typeof v === 'object') {
    const o = v as Record<string, unknown>;
    if (o['type'] === 'doc') return adfToMarkdown(o as unknown as AdfNode).markdown;
    if ('accountId' in o) return toPerson(o as unknown as RawUser);
    if ('value' in o && Object.keys(o).length <= 3) return o['value'];
    if ('name' in o && Object.keys(o).length <= 5) return o['name'];
  }
  return v;
};

export const toIssue = (raw: RawIssue, siteUrl: string, nameOf: (id: string) => string): Issue => {
  const f = raw.fields;
  const extra: Record<string, unknown> = {};
  for (const [id, value] of Object.entries(f)) if (!STANDARD.has(id)) extra[nameOf(id)] = simplify(value);
  const desc = f['description'] !== null && f['description'] !== undefined ? adfToMarkdown(f['description'] as never).markdown : undefined;
  const assignee = toPerson(f['assignee'] as RawUser | null);
  const reporter = toPerson(f['reporter'] as RawUser | null);
  const priority = named(f['priority']);
  return {
    key: raw.key,
    id: raw.id,
    summary: asText(f['summary']),
    type: named(f['issuetype']) ?? 'Unknown',
    status: toStatus(f['status'] as RawStatus | undefined),
    ...(priority !== undefined ? { priority } : {}),
    ...(assignee ? { assignee } : {}),
    ...(reporter ? { reporter } : {}),
    labels: Array.isArray(f['labels']) ? f['labels'].map(String) : [],
    created: asText(f['created']),
    updated: asText(f['updated']),
    ...(desc !== undefined ? { description: desc } : {}),
    url: `${siteUrl}/browse/${raw.key}`,
    fields: extra,
  };
};

export const toChangelog = (raw: RawIssue): ChangelogEntry[] =>
  (raw.changelog?.histories ?? []).map((h) => ({
    id: h.id,
    author: toPerson(h.author) ?? { accountId: '', displayName: 'Unknown' },
    created: h.created,
    items: h.items.map((it) => ({ field: it.field, ...(it.fromString ? { from: it.fromString } : {}), ...(it.toString ? { to: it.toString } : {}) })),
  }));

export const toComment = (c: RawComment): Comment => ({
  id: c.id,
  author: toPerson(c.author) ?? { accountId: '', displayName: 'Unknown' },
  created: c.created,
  updated: c.updated,
  body: adfToMarkdown(c.body as never).markdown,
});

export const toLinks = (raw: RawIssueLink[]): Link[] =>
  raw.flatMap((l) => {
    const other = l.outwardIssue ?? l.inwardIssue;
    if (!other) return [];
    const direction: Link['direction'] = l.outwardIssue ? 'outward' : 'inward';
    return [
      {
        id: l.id,
        type: l.type.name,
        direction,
        relation: direction === 'outward' ? l.type.outward : l.type.inward,
        other: { key: other.key, summary: other.fields?.summary ?? '', status: other.fields?.status?.name ?? '' },
      },
    ];
  });

export const toAttachment = (a: RawAttachment): Attachment => ({
  id: a.id,
  filename: a.filename,
  size: a.size,
  mimeType: a.mimeType,
  author: toPerson(a.author) ?? { accountId: '', displayName: 'Unknown' },
  created: a.created,
});

export const toTransition = (t: RawTransition): Transition => ({ id: t.id, name: t.name, to: toStatus(t.to) });
