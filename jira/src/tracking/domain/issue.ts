export type IssueKey = string;

export const ISSUE_KEY_RE = /^[A-Z][A-Z0-9_]+-\d+$/;

export const isIssueKey = (s: string): s is IssueKey => ISSUE_KEY_RE.test(s);

export interface Person {
  accountId: string;
  displayName: string;
  email?: string;
}

export interface Status {
  name: string;
  category: string;
}

/** Compact view of an Issue. Extra fields requested with --fields appear under `fields` by Field Name. */
export interface Issue {
  key: IssueKey;
  id: string;
  summary: string;
  type: string;
  status: Status;
  priority?: string;
  assignee?: Person;
  reporter?: Person;
  labels: string[];
  created: string;
  updated: string;
  /** Markdown rendering of the description. */
  description?: string;
  url: string;
  fields: Record<string, unknown>;
}

export interface Transition {
  id: string;
  name: string;
  to: Status;
}

export interface Comment {
  id: string;
  author: Person;
  created: string;
  updated: string;
  /** Markdown */
  body: string;
}

export interface LinkType {
  id: string;
  name: string;
  inward: string;
  outward: string;
}

/** A typed, directed relationship between two Issues as seen from one of them. */
export interface Link {
  id: string;
  type: string;
  /** Direction as seen from the issue being inspected: "outward" means this issue <type> other. */
  direction: 'inward' | 'outward';
  /** Phrase to read, e.g. "blocks" or "is blocked by". */
  relation: string;
  other: { key: IssueKey; summary: string; status: string };
}

export const BLOCKS_LINK_TYPE = 'Blocks';

export interface Attachment {
  id: string;
  filename: string;
  size: number;
  mimeType: string;
  author: Person;
  created: string;
}

export interface ChangelogEntry {
  id: string;
  author: Person;
  created: string;
  items: { field: string; from?: string; to?: string }[];
}

export interface FieldDefinition {
  id: string;
  name: string;
  custom: boolean;
  schemaType?: string;
}

export interface Page<T> {
  items: T[];
  total?: number;
  nextPageToken?: string;
}
