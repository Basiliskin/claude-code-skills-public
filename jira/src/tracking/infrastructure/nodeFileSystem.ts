import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import { notFoundError } from '../../shared/errors.js';
import type { FileSystem, FileToUpload } from '../application/ports.js';

export class NodeFileSystem implements FileSystem {
  async readFile(path: string): Promise<FileToUpload> {
    try {
      return { filename: basename(path), bytes: new Uint8Array(await readFile(path)) };
    } catch {
      throw notFoundError(`cannot read file '${path}'`);
    }
  }

  async writeFile(dir: string, filename: string, bytes: Uint8Array): Promise<string> {
    await mkdir(dir, { recursive: true });
    const path = resolve(join(dir, basename(filename)));
    await writeFile(path, bytes);
    return path;
  }
}
