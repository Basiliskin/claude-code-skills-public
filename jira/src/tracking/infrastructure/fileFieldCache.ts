import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { FieldDefinition } from '../domain/issue.js';
import type { FieldCache } from '../application/ports.js';

const TTL_MS = 24 * 60 * 60 * 1000;

export class FileFieldCache implements FieldCache {
  constructor(
    private readonly dir: string,
    private readonly profileName: string,
  ) {}

  private get path(): string {
    return join(this.dir, 'cache', `${this.profileName}-fields.json`);
  }

  async read(): Promise<FieldDefinition[] | undefined> {
    try {
      const parsed = JSON.parse(await readFile(this.path, 'utf8')) as { at: number; fields: FieldDefinition[] };
      return Date.now() - parsed.at < TTL_MS ? parsed.fields : undefined;
    } catch {
      return undefined;
    }
  }

  async write(fields: FieldDefinition[]): Promise<void> {
    await mkdir(join(this.dir, 'cache'), { recursive: true, mode: 0o700 });
    await writeFile(this.path, JSON.stringify({ at: Date.now(), fields }), { mode: 0o600 });
  }

  async clear(): Promise<void> {
    await rm(this.path, { force: true });
  }
}
