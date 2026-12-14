import { z } from 'zod';

export const ProfileNameSchema = z
  .string()
  .regex(/^[a-z0-9][a-z0-9-_]{0,31}$/, 'profile name: lowercase letters, digits, - and _, max 32 chars');

export const SiteUrlSchema = z
  .string()
  .url()
  .transform((u) => u.replace(/\/+$/, ''));

export const ProfileSchema = z.object({
  name: ProfileNameSchema,
  site: SiteUrlSchema,
  email: z.string().email(),
  token: z.string().min(1),
  label: z.string().optional(),
  defaultProject: z.string().optional(),
  defaultIssueType: z.string().optional(),
  readOnly: z.boolean().default(false),
  test: z.boolean().default(false),
});

/** A named set of credentials and defaults for one Site. */
export type Profile = z.infer<typeof ProfileSchema>;

/** The special name of the profile assembled from JIRA_* environment variables. */
export const ENV_PROFILE_NAME = 'env';

/** Profile with the secret removed; safe to print. */
export type ProfileSummary = Omit<Profile, 'token'>;

export const summarize = (p: Profile): ProfileSummary => {
  const copy: Partial<Profile> = { ...p };
  delete copy.token;
  return copy as ProfileSummary;
};
