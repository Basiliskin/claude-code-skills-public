import { ambiguousPerson, personNotFound } from '../domain/errors.js';
import type { Person } from '../domain/issue.js';
import type { JiraGateway } from './ports.js';

const sameish = (a: string, b: string): boolean => a.trim().toLowerCase() === b.trim().toLowerCase();

/**
 * Resolves `me`, an email, an exact display name, or a unique partial name to a Person.
 * Never guesses: multiple matches fail with the candidate list.
 */
export const resolvePerson = async (jira: JiraGateway, query: string): Promise<Person> => {
  if (sameish(query, 'me')) return jira.myself();
  const found = await jira.searchUsers(query);
  if (found.length === 0) throw personNotFound(query);
  const exact = found.filter((p) => sameish(p.displayName, query) || (p.email !== undefined && sameish(p.email, query)));
  if (exact.length === 1) return exact[0] as Person;
  if (found.length === 1) return found[0] as Person;
  throw ambiguousPerson(query, exact.length > 1 ? exact : found);
};
