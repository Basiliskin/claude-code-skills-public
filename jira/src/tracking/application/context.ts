import { confirmationRequired, readOnlyProfile } from '../domain/errors.js';
import type { FieldCache, FileSystem, JiraGateway } from './ports.js';

/** What the Access context hands over: no credentials, only the policy bits Work Tracking needs. */
export interface Actor {
  profileName: string;
  readOnly: boolean;
  defaultProject?: string;
  defaultIssueType?: string;
}

export interface WriteOptions {
  dryRun: boolean;
  yes: boolean;
}

export interface TrackingDeps {
  jira: JiraGateway;
  fieldCache: FieldCache;
  fs: FileSystem;
  actor: Actor;
  write: WriteOptions;
}

export interface DryRunResult {
  dryRun: true;
  action: string;
  payload: unknown;
}

export type WriteResult<T> = T | DryRunResult;

/**
 * Single choke point for every Write Command: read-only refusal, destructive confirmation, dry run.
 * `plan` describes the intended call; `exec` performs it.
 */
export const performWrite = async <T>(
  deps: TrackingDeps,
  plan: { action: string; payload: unknown; destructive?: boolean },
  exec: () => Promise<T>,
): Promise<WriteResult<T>> => {
  if (deps.actor.readOnly) throw readOnlyProfile(deps.actor.profileName);
  if (plan.destructive && !deps.write.yes && !deps.write.dryRun) throw confirmationRequired(plan.action);
  if (deps.write.dryRun) return { dryRun: true, action: plan.action, payload: plan.payload };
  return exec();
};
