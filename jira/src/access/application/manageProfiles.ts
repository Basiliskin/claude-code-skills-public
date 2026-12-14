import { configError } from '../../shared/errors.js';
import { ProfileSchema, summarize, type Profile, type ProfileSummary } from '../domain/profile.js';
import type { CredentialChecker, ProfileStore } from './ports.js';

export const addProfile = async (store: ProfileStore, input: unknown, makeDefault: boolean): Promise<ProfileSummary> => {
  const parsed = ProfileSchema.safeParse(input);
  if (!parsed.success) {
    throw configError('invalid profile', parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '));
  }
  await store.save(parsed.data);
  if (makeDefault || (await store.getDefaultName()) === undefined) await store.setDefaultName(parsed.data.name);
  return summarize(parsed.data);
};

export interface ProfileListing extends ProfileSummary {
  isDefault: boolean;
}

export const listProfiles = async (store: ProfileStore): Promise<ProfileListing[]> => {
  const def = await store.getDefaultName();
  const names = await store.list();
  const out: ProfileListing[] = [];
  for (const name of names) {
    const p = await store.load(name);
    if (p) out.push({ ...summarize(p), isDefault: p.name === def });
  }
  return out;
};

export const removeProfile = async (store: ProfileStore, name: string): Promise<void> => {
  if (!(await store.remove(name))) throw configError(`profile '${name}' not found`);
};

export const setDefaultProfile = async (store: ProfileStore, name: string): Promise<void> => {
  if (!(await store.load(name))) throw configError(`profile '${name}' not found`);
  await store.setDefaultName(name);
};

export interface DoctorReport extends ProfileSummary {
  ok: boolean;
  accountId?: string;
  displayName?: string;
  error?: string;
}

const check = async (checker: CredentialChecker, p: Profile): Promise<DoctorReport> => {
  try {
    const me = await checker.whoAmI(p);
    return { ...summarize(p), ok: true, ...me };
  } catch (e) {
    return { ...summarize(p), ok: false, error: e instanceof Error ? e.message : String(e) };
  }
};

/** Verifies credentials of one or all profiles without ever printing a token. */
export const doctor = async (
  store: ProfileStore,
  checker: CredentialChecker,
  only?: Profile,
): Promise<DoctorReport[]> => {
  if (only) return [await check(checker, only)];
  const profiles = (await Promise.all((await store.list()).map((n) => store.load(n)))).filter(
    (p): p is Profile => p !== undefined,
  );
  return Promise.all(profiles.map((p) => check(checker, p)));
};
