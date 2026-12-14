import type { Profile } from '../domain/profile.js';

/** Persistent named profiles (files under the config directory). */
export interface ProfileStore {
  list(): Promise<string[]>;
  load(name: string): Promise<Profile | undefined>;
  save(profile: Profile): Promise<void>;
  remove(name: string): Promise<boolean>;
  getDefaultName(): Promise<string | undefined>;
  setDefaultName(name: string): Promise<void>;
}

/** Sources of the Active Profile selection, in resolution order. */
export interface SelectionSources {
  /** Profile assembled from JIRA_SITE / JIRA_EMAIL / JIRA_TOKEN, if all three are set. */
  envProfile(): Profile | undefined;
  /** Value of JIRA_PROFILE. */
  envProfileName(): string | undefined;
  /** Contents of the nearest .jira-profile file walking up from cwd. */
  directoryProfileName(): Promise<string | undefined>;
}

/** Verifies that a profile's credentials work. Implemented by the HTTP layer. */
export interface CredentialChecker {
  whoAmI(profile: Profile): Promise<{ accountId: string; displayName: string }>;
}
