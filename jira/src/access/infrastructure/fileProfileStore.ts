import { chmod, mkdir, readdir, readFile, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { configError } from '../../shared/errors.js';
import { ProfileSchema, type Profile } from '../domain/profile.js';
import type { ProfileStore } from '../application/ports.js';

export const defaultConfigDir = (): string =>
  process.env['JIRA_SKILL_CONFIG_DIR'] ?? join(process.env['XDG_CONFIG_HOME'] ?? join(homedir(), '.config'), 'jira-skill');

/** Maps dotenv keys to Profile fields. The file format is deliberately `direnv`-compatible. */
const KEYS = {
  JIRA_SITE: 'site',
  JIRA_EMAIL: 'email',
  JIRA_TOKEN: 'token',
  JIRA_LABEL: 'label',
  JIRA_DEFAULT_PROJECT: 'defaultProject',
  JIRA_DEFAULT_ISSUE_TYPE: 'defaultIssueType',
  JIRA_READ_ONLY: 'readOnly',
  JIRA_TEST: 'test',
} as const;

const BOOL_KEYS = new Set(['readOnly', 'test']);

export const parseDotenv = (text: string): Record<string, string> => {
  const out: Record<string, string> = {};
  for (const raw of text.split('\n')) {
    const line = raw.trim();
    if (!line || line.startsWith('#')) continue;
    const eq = line.indexOf('=');
    if (eq < 0) continue;
    const key = line.slice(0, eq).trim().replace(/^export\s+/, '');
    let value = line.slice(eq + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
};

export const envToProfile = (name: string, env: Record<string, string | undefined>): Profile | undefined => {
  const obj: Record<string, unknown> = { name };
  for (const [envKey, field] of Object.entries(KEYS)) {
    const v = env[envKey];
    if (v === undefined || v === '') continue;
    obj[field] = BOOL_KEYS.has(field) ? ['1', 'true', 'yes'].includes(v.toLowerCase()) : v;
  }
  const parsed = ProfileSchema.safeParse(obj);
  if (!parsed.success) {
    throw configError(
      `profile '${name}' is invalid`,
      parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
    );
  }
  return parsed.data;
};

const profileToDotenv = (p: Profile): string => {
  const lines = ['# Jira skill profile. Keep this file private (mode 600).'];
  for (const [envKey, field] of Object.entries(KEYS)) {
    const v = p[field];
    if (v === undefined || v === false) continue;
    lines.push(`${envKey}=${typeof v === 'boolean' ? '1' : v}`);
  }
  return lines.join('\n') + '\n';
};

export class FileProfileStore implements ProfileStore {
  constructor(private readonly dir: string = defaultConfigDir()) {}

  private get profilesDir(): string {
    return join(this.dir, 'profiles');
  }

  private pathOf(name: string): string {
    return join(this.profilesDir, `${name}.env`);
  }

  async list(): Promise<string[]> {
    try {
      return (await readdir(this.profilesDir))
        .filter((f) => f.endsWith('.env'))
        .map((f) => f.slice(0, -4))
        .sort();
    } catch {
      return [];
    }
  }

  async load(name: string): Promise<Profile | undefined> {
    let text: string;
    try {
      text = await readFile(this.pathOf(name), 'utf8');
    } catch {
      return undefined;
    }
    return envToProfile(name, parseDotenv(text));
  }

  async save(profile: Profile): Promise<void> {
    await mkdir(this.profilesDir, { recursive: true, mode: 0o700 });
    const path = this.pathOf(profile.name);
    await writeFile(path, profileToDotenv(profile), { mode: 0o600 });
    await chmod(path, 0o600);
  }

  async remove(name: string): Promise<boolean> {
    try {
      await rm(this.pathOf(name));
      if ((await this.getDefaultName()) === name) await rm(join(this.dir, 'default'), { force: true });
      return true;
    } catch {
      return false;
    }
  }

  async getDefaultName(): Promise<string | undefined> {
    try {
      const v = (await readFile(join(this.dir, 'default'), 'utf8')).trim();
      return v || undefined;
    } catch {
      return undefined;
    }
  }

  async setDefaultName(name: string): Promise<void> {
    await mkdir(this.dir, { recursive: true, mode: 0o700 });
    await writeFile(join(this.dir, 'default'), name + '\n', { mode: 0o600 });
  }
}
