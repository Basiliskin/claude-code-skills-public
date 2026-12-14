import type {
  Attachment,
  ChangelogEntry,
  Comment,
  FieldDefinition,
  Issue,
  IssueKey,
  Link,
  LinkType,
  Page,
  Person,
  Transition,
} from '../domain/issue.js';
import type { AdfDoc } from '../domain/richtext/adf.js';

export interface SearchQuery {
  jql: string;
  fields: string[];
  maxResults: number;
  nextPageToken?: string;
}

export interface CreateIssueInput {
  projectKey: string;
  issueType: string;
  summary: string;
  description?: AdfDoc;
  /** Already resolved to field ids. */
  fields: Record<string, unknown>;
}

export interface RequiredField {
  id: string;
  name: string;
  hasDefault: boolean;
  allowedValues?: string[];
}

export interface FileToUpload {
  filename: string;
  bytes: Uint8Array;
  mimeType?: string;
}

/** Everything the Work Tracking context needs from a Jira Site. Implemented over HTTP. */
export interface JiraGateway {
  readonly siteUrl: string;

  getIssue(key: IssueKey, fields: string[], expandChangelog: boolean): Promise<{ issue: Issue; changelog: ChangelogEntry[] }>;
  searchIssues(q: SearchQuery): Promise<Page<Issue>>;
  createIssue(input: CreateIssueInput): Promise<{ key: IssueKey; id: string }>;
  requiredFieldsForCreate(projectKey: string, issueType: string): Promise<RequiredField[]>;
  editIssue(key: IssueKey, fields: Record<string, unknown>): Promise<void>;
  assignIssue(key: IssueKey, accountId: string | null): Promise<void>;

  listTransitions(key: IssueKey): Promise<Transition[]>;
  transitionIssue(key: IssueKey, transitionId: string, fields: Record<string, unknown>, comment?: AdfDoc): Promise<void>;

  listComments(key: IssueKey): Promise<Comment[]>;
  addComment(key: IssueKey, body: AdfDoc): Promise<Comment>;
  editComment(key: IssueKey, commentId: string, body: AdfDoc): Promise<Comment>;
  deleteComment(key: IssueKey, commentId: string): Promise<void>;

  listLinkTypes(): Promise<LinkType[]>;
  listLinks(key: IssueKey): Promise<Link[]>;
  addLink(typeName: string, outwardKey: IssueKey, inwardKey: IssueKey): Promise<void>;
  deleteLink(linkId: string): Promise<void>;

  listAttachments(key: IssueKey): Promise<Attachment[]>;
  uploadAttachments(key: IssueKey, files: FileToUpload[]): Promise<Attachment[]>;
  downloadAttachment(attachmentId: string): Promise<Uint8Array>;
  deleteAttachment(attachmentId: string): Promise<void>;

  listWatchers(key: IssueKey): Promise<Person[]>;
  addWatcher(key: IssueKey, accountId: string): Promise<void>;
  removeWatcher(key: IssueKey, accountId: string): Promise<void>;

  listFields(): Promise<FieldDefinition[]>;
  searchUsers(query: string): Promise<Person[]>;
  myself(): Promise<Person>;
}

/** Per-profile cache of field definitions. */
export interface FieldCache {
  read(): Promise<FieldDefinition[] | undefined>;
  write(fields: FieldDefinition[]): Promise<void>;
  clear(): Promise<void>;
}

/** Local filesystem access for attachments. */
export interface FileSystem {
  readFile(path: string): Promise<FileToUpload>;
  writeFile(dir: string, filename: string, bytes: Uint8Array): Promise<string>;
}
