import { describe, expect, it } from 'vitest';
import { resolvePerson } from '../../src/tracking/application/people.js';
import { AppError } from '../../src/shared/errors.js';
import { alice, bob, FakeGateway } from './fakes.js';

describe('resolvePerson', () => {
  const jira = () => new FakeGateway() as unknown as Parameters<typeof resolvePerson>[0];
  it('resolves me', async () => expect(await resolvePerson(jira(), 'me')).toEqual(alice));
  it('resolves by email', async () => expect(await resolvePerson(jira(), 'bob@example.test')).toEqual(bob));
  it('resolves a unique partial', async () => expect(await resolvePerson(jira(), 'ali')).toEqual(alice));
  it('never guesses between several matches', async () => {
    const g = new FakeGateway();
    g.users = [alice, { accountId: 'a2', displayName: 'Alice Smythe' }];
    await expect(resolvePerson(g as never, 'alice')).rejects.toMatchObject({ code: 'USAGE', hint: expect.stringContaining('Alice Smythe') });
  });
  it('fails on no match', async () => {
    await expect(resolvePerson(jira(), 'zed')).rejects.toBeInstanceOf(AppError);
  });
});
