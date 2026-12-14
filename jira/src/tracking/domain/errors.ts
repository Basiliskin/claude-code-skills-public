import { notFoundError, refusedError, usageError, type AppError } from '../../shared/errors.js';
import type { Person } from './issue.js';

export const ambiguousPerson = (query: string, candidates: Person[]): AppError =>
  usageError(
    `'${query}' matches ${candidates.length} people`,
    `choose one by email or exact name: ${candidates.map((c) => `${c.displayName}${c.email ? ` <${c.email}>` : ''}`).join('; ')}`,
  );

export const personNotFound = (query: string): AppError =>
  notFoundError(`no user matches '${query}'`, 'try the exact display name or the email address');

export const readOnlyProfile = (profileName: string): AppError =>
  refusedError(`profile '${profileName}' is read-only`, 'select a writable profile with --profile <name>');

export const confirmationRequired = (action: string): AppError =>
  refusedError(`'${action}' is destructive and requires --yes`, 'rerun with --yes, or preview with --dry-run');

export const invalidIssueKey = (s: string): AppError =>
  usageError(`'${s}' is not an issue key`, 'expected something like PROJ-123');
