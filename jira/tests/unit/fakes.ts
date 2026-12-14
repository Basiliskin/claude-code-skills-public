import type { Actor, TrackingDeps, WriteOptions } from '../../src/tracking/application/context.js';
import type { FieldCache, FileSystem, FileToUpload, JiraGateway } from '../../src/tracking/application/ports.js';
import type { FieldDefinition, Link, Person } from '../../src/tracking/domain/issue.js';

export const alice: Person = { accountId: 'a1', displayName: 'Alice Smith', email: 'alice@example.test' };
export const bob: Person = { accountId: 'b1', displayName: 'Bob Jones', email: 'bob@example.test' };

export const FIELDS: FieldDefinition[] = [
  { id: 'summary', name: 'Summary', custom: false },
  { id: 'customfield_10016', name: 'Story Points', custom: true, schemaType: 'number' },
  { id: 'customfield_10020', name: 'Sprint', custom: true },
];

export class FakeGateway implements Partial<JiraGateway> {
  readonly siteUrl = 'https://example.atlassian.net';
  calls: { method: string; args: unknown[] }[] = [];
  users: Person[] = [alice, bob];
  links: Link[] = [];
  fields: FieldDefinition[] = FIELDS;

  private rec<T>(method: string, args: unknown[], result: T): Promise<T> {
    this.calls.push({ method, args });
    return Promise.resolve(result);
  }
  myself(): Promise<Person> { return this.rec('myself', [], alice); }
  searchUsers(q: string): Promise<Person[]> {
    return this.rec('searchUsers', [q], this.users.filter((u) => u.displayName.toLowerCase().includes(q.toLowerCase()) || u.email === q));
  }
  listFields(): Promise<FieldDefinition[]> { return this.rec('listFields', [], this.fields); }
  listLinks(key: string): Promise<Link[]> { return this.rec('listLinks', [key], this.links); }
  listLinkTypes(): Promise<{ id: string; name: string; inward: string; outward: string }[]> {
    return this.rec('listLinkTypes', [], [{ id: '1', name: 'Blocks', inward: 'is blocked by', outward: 'blocks' }]);
  }
  deleteLink(id: string): Promise<void> { return this.rec('deleteLink', [id], undefined); }
  addLink(t: string, o: string, i: string): Promise<void> { return this.rec('addLink', [t, o, i], undefined); }
  deleteComment(k: string, id: string): Promise<void> { return this.rec('deleteComment', [k, id], undefined); }
  addComment(k: string, body: unknown): Promise<never> { return this.rec('addComment', [k, body], { id: 'c1' } as never); }
  assignIssue(k: string, id: string | null): Promise<void> { return this.rec('assignIssue', [k, id], undefined); }
  editIssue(k: string, body: unknown): Promise<void> { return this.rec('editIssue', [k, body], undefined); }
  requiredFieldsForCreate(): Promise<{ id: string; name: string; hasDefault: boolean }[]> {
    return this.rec('requiredFieldsForCreate', [], [{ id: 'customfield_10016', name: 'Story Points', hasDefault: false }]);
  }
  createIssue(input: unknown): Promise<{ key: string; id: string }> { return this.rec('createIssue', [input], { key: 'TT-1', id: '1' }); }
  searchIssues(q: { nextPageToken?: string; maxResults: number }): Promise<{ items: never[]; nextPageToken?: string; total: number }> {
    const page = q.nextPageToken ? 2 : 1;
    const items = Array.from({ length: q.maxResults }, (_, i) => ({ key: `TT-${page * 100 + i}` })) as never[];
    return this.rec('searchIssues', [q], page === 1 ? { items, nextPageToken: 'p2', total: 150 } : { items, total: 150 });
  }
}

export class MemoryFieldCache implements FieldCache {
  stored: FieldDefinition[] | undefined;
  read(): Promise<FieldDefinition[] | undefined> { return Promise.resolve(this.stored); }
  write(f: FieldDefinition[]): Promise<void> { this.stored = f; return Promise.resolve(); }
  clear(): Promise<void> { this.stored = undefined; return Promise.resolve(); }
}

export const fakeFs: FileSystem = {
  readFile: (p: string): Promise<FileToUpload> => Promise.resolve({ filename: p, bytes: new Uint8Array(10) }),
  writeFile: (dir: string, name: string): Promise<string> => Promise.resolve(`${dir}/${name}`),
};

export const makeDeps = (over: { actor?: Partial<Actor>; write?: Partial<WriteOptions>; jira?: FakeGateway } = {}): TrackingDeps & { jira: FakeGateway } => {
  const jira = over.jira ?? new FakeGateway();
  return {
    jira: jira as unknown as TrackingDeps['jira'] & FakeGateway,
    fieldCache: new MemoryFieldCache(),
    fs: fakeFs,
    actor: { profileName: 'test', readOnly: false, ...over.actor },
    write: { dryRun: false, yes: false, ...over.write },
  };
};
