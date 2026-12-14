import type { Profile } from '../domain/profile.js';
import type { CredentialChecker } from '../application/ports.js';

/** Access only needs "do these credentials work"; it asks the shared HTTP layer via a tiny function port. */
export class HttpCredentialChecker implements CredentialChecker {
  constructor(private readonly whoAmIWith: (p: Profile) => Promise<{ accountId: string; displayName: string }>) {}

  whoAmI(profile: Profile): Promise<{ accountId: string; displayName: string }> {
    return this.whoAmIWith(profile);
  }
}
