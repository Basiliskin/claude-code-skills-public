import type { Attachment, ChangelogEntry, Comment, FieldDefinition, Issue, IssueKey, Link, LinkType, Page, Person, Transition } from '../domain/issue.js';
import type { AdfDoc } from '../domain/richtext/adf.js';
import type { CreateIssueInput, FileToUpload, JiraGateway, RequiredField, SearchQuery } from '../application/ports.js';
import type { JiraHttpClient } from './httpClient.js';
import { toAttachment, toChangelog, toComment, toIssue, toLinks, toPerson, toTransition, type RawAttachment, type RawComment, type RawIssue, type RawIssueLink, type RawTransition, type RawUser } from './mappers.js';

const API = '/rest/api/3';

interface RawField {
  id: string;
  name: string;
  custom: boolean;
  schema?: { type?: string };
}

interface RawCreateMetaField {
  fieldId: string;
  name: string;
  required: boolean;
  hasDefaultValue?: boolean;
  allowedValues?: { name?: string; value?: string }[];
}

/** Jira Cloud REST v3 implementation of the gateway port. */
export class HttpJiraGateway implements JiraGateway {
  readonly siteUrl: string;

  constructor(
    private readonly http: JiraHttpClient,
    /** Field id -> Field Name, for readable output. Supplied lazily by the composition root. */
    private readonly nameOf: (id: string) => string = (id) => id,
  ) {
    this.siteUrl = http.creds.site;
  }

  async getIssue(key: IssueKey, fields: string[], expandChangelog: boolean): Promise<{ issue: Issue; changelog: ChangelogEntry[] }> {
    const raw = await this.http.json<RawIssue>({
      method: 'GET',
      path: `${API}/issue/${key}`,
      query: { fields: fields.join(','), ...(expandChangelog ? { expand: 'changelog' } : {}) },
      idempotent: true,
    });
    return { issue: toIssue(raw, this.siteUrl, this.nameOf), changelog: toChangelog(raw) };
  }

  async searchIssues(q: SearchQuery): Promise<Page<Issue>> {
    const raw = await this.http.json<{ issues?: RawIssue[]; nextPageToken?: string; total?: number }>({
      method: 'POST',
      path: `${API}/search/jql`,
      body: { jql: q.jql, fields: q.fields, maxResults: q.maxResults, ...(q.nextPageToken ? { nextPageToken: q.nextPageToken } : {}) },
      idempotent: true,
    });
    const page: Page<Issue> = { items: (raw.issues ?? []).map((i) => toIssue(i, this.siteUrl, this.nameOf)) };
    if (raw.nextPageToken) page.nextPageToken = raw.nextPageToken;
    if (raw.total !== undefined) page.total = raw.total;
    return page;
  }

  async createIssue(input: CreateIssueInput): Promise<{ key: IssueKey; id: string }> {
    const fields: Record<string, unknown> = {
      ...input.fields,
      project: { key: input.projectKey },
      issuetype: { name: input.issueType },
      summary: input.summary,
      ...(input.description ? { description: input.description } : {}),
    };
    return this.http.json<{ key: string; id: string }>({ method: 'POST', path: `${API}/issue`, body: { fields } });
  }

  async requiredFieldsForCreate(projectKey: string, issueType: string): Promise<RequiredField[]> {
    const types = await this.http.json<{ issueTypes?: { id: string; name: string }[] }>({ method: 'GET', path: `${API}/issue/createmeta/${projectKey}/issuetypes`, idempotent: true });
    const t = (types.issueTypes ?? []).find((x) => x.name.toLowerCase() === issueType.toLowerCase());
    if (!t) return [];
    const meta = await this.http.json<{ fields?: RawCreateMetaField[] }>({ method: 'GET', path: `${API}/issue/createmeta/${projectKey}/issuetypes/${t.id}`, query: { maxResults: 200 }, idempotent: true });
    return (meta.fields ?? [])
      .filter((f) => f.required)
      .map((f) => {
        const allowed = f.allowedValues?.map((v) => v.name ?? v.value ?? '').filter(Boolean);
        return { id: f.fieldId, name: f.name, hasDefault: f.hasDefaultValue ?? false, ...(allowed && allowed.length > 0 ? { allowedValues: allowed } : {}) };
      });
  }

  async editIssue(key: IssueKey, body: Record<string, unknown>): Promise<void> {
    await this.http.send({ method: 'PUT', path: `${API}/issue/${key}`, body });
  }

  async assignIssue(key: IssueKey, accountId: string | null): Promise<void> {
    await this.http.send({ method: 'PUT', path: `${API}/issue/${key}/assignee`, body: { accountId } });
  }

  async listTransitions(key: IssueKey): Promise<Transition[]> {
    const raw = await this.http.json<{ transitions?: RawTransition[] }>({ method: 'GET', path: `${API}/issue/${key}/transitions`, idempotent: true });
    return (raw.transitions ?? []).map(toTransition);
  }

  async transitionIssue(key: IssueKey, transitionId: string, fields: Record<string, unknown>, comment?: AdfDoc): Promise<void> {
    const body: Record<string, unknown> = { transition: { id: transitionId } };
    if (Object.keys(fields).length > 0) body['fields'] = fields;
    if (comment) body['update'] = { comment: [{ add: { body: comment } }] };
    await this.http.send({ method: 'POST', path: `${API}/issue/${key}/transitions`, body });
  }

  async listComments(key: IssueKey): Promise<Comment[]> {
    const out: Comment[] = [];
    let startAt = 0;
    for (;;) {
      const raw = await this.http.json<{ comments?: RawComment[]; total?: number }>({ method: 'GET', path: `${API}/issue/${key}/comment`, query: { startAt, maxResults: 100, orderBy: 'created' }, idempotent: true });
      out.push(...(raw.comments ?? []).map(toComment));
      startAt = out.length;
      if (!raw.comments?.length || out.length >= (raw.total ?? 0)) return out;
    }
  }

  async addComment(key: IssueKey, body: AdfDoc): Promise<Comment> {
    return toComment(await this.http.json<RawComment>({ method: 'POST', path: `${API}/issue/${key}/comment`, body: { body } }));
  }

  async editComment(key: IssueKey, commentId: string, body: AdfDoc): Promise<Comment> {
    return toComment(await this.http.json<RawComment>({ method: 'PUT', path: `${API}/issue/${key}/comment/${commentId}`, body: { body } }));
  }

  async deleteComment(key: IssueKey, commentId: string): Promise<void> {
    await this.http.send({ method: 'DELETE', path: `${API}/issue/${key}/comment/${commentId}` });
  }

  async listLinkTypes(): Promise<LinkType[]> {
    const raw = await this.http.json<{ issueLinkTypes?: LinkType[] }>({ method: 'GET', path: `${API}/issueLinkType`, idempotent: true });
    return raw.issueLinkTypes ?? [];
  }

  async listLinks(key: IssueKey): Promise<Link[]> {
    const raw = await this.http.json<RawIssue>({ method: 'GET', path: `${API}/issue/${key}`, query: { fields: 'issuelinks' }, idempotent: true });
    return toLinks((raw.fields['issuelinks'] as RawIssueLink[] | undefined) ?? []);
  }

  async addLink(typeName: string, outwardKey: IssueKey, inwardKey: IssueKey): Promise<void> {
    await this.http.send({ method: 'POST', path: `${API}/issueLink`, body: { type: { name: typeName }, outwardIssue: { key: outwardKey }, inwardIssue: { key: inwardKey } } });
  }

  async deleteLink(linkId: string): Promise<void> {
    await this.http.send({ method: 'DELETE', path: `${API}/issueLink/${linkId}` });
  }

  async listAttachments(key: IssueKey): Promise<Attachment[]> {
    const raw = await this.http.json<RawIssue>({ method: 'GET', path: `${API}/issue/${key}`, query: { fields: 'attachment' }, idempotent: true });
    return ((raw.fields['attachment'] as RawAttachment[] | undefined) ?? []).map(toAttachment);
  }

  async uploadAttachments(key: IssueKey, files: FileToUpload[]): Promise<Attachment[]> {
    const form = new FormData();
    for (const f of files) form.append('file', new Blob([f.bytes as unknown as ArrayBuffer], f.mimeType ? { type: f.mimeType } : {}), f.filename);
    const raw = await this.http.json<RawAttachment[]>({ method: 'POST', path: `${API}/issue/${key}/attachments`, form, headers: { 'X-Atlassian-Token': 'no-check' } });
    return raw.map(toAttachment);
  }

  async downloadAttachment(attachmentId: string): Promise<Uint8Array> {
    const res = await this.http.send({ method: 'GET', path: `${API}/attachment/content/${attachmentId}`, idempotent: true, headers: { Accept: '*/*' } });
    return new Uint8Array(await res.arrayBuffer());
  }

  async deleteAttachment(attachmentId: string): Promise<void> {
    await this.http.send({ method: 'DELETE', path: `${API}/attachment/${attachmentId}` });
  }

  async listWatchers(key: IssueKey): Promise<Person[]> {
    const raw = await this.http.json<{ watchers?: RawUser[] }>({ method: 'GET', path: `${API}/issue/${key}/watchers`, idempotent: true });
    return (raw.watchers ?? []).map((u) => toPerson(u)).filter((p): p is Person => p !== undefined);
  }

  async addWatcher(key: IssueKey, accountId: string): Promise<void> {
    await this.http.send({ method: 'POST', path: `${API}/issue/${key}/watchers`, body: accountId });
  }

  async removeWatcher(key: IssueKey, accountId: string): Promise<void> {
    await this.http.send({ method: 'DELETE', path: `${API}/issue/${key}/watchers`, query: { accountId } });
  }

  async listFields(): Promise<FieldDefinition[]> {
    const raw = await this.http.json<RawField[]>({ method: 'GET', path: `${API}/field`, idempotent: true });
    return raw.map((f) => ({ id: f.id, name: f.name, custom: f.custom, ...(f.schema?.type ? { schemaType: f.schema.type } : {}) }));
  }

  async searchUsers(query: string): Promise<Person[]> {
    const raw = await this.http.json<RawUser[]>({ method: 'GET', path: `${API}/user/search`, query: { query, maxResults: 20 }, idempotent: true });
    return raw.map((u) => toPerson(u)).filter((p): p is Person => p !== undefined);
  }

  async myself(): Promise<Person> {
    const raw = await this.http.json<RawUser>({ method: 'GET', path: `${API}/myself`, idempotent: true });
    return toPerson(raw) ?? { accountId: '', displayName: 'Unknown' };
  }
}
