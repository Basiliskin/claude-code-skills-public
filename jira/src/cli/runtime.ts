import { readFileSync } from 'node:fs';
import { Command } from 'commander';
import { FileProfileStore, defaultConfigDir } from '../access/infrastructure/fileProfileStore.js';
import { ProcessSelectionSources } from '../access/infrastructure/processSelectionSources.js';
import { resolveActiveProfile, type Resolved } from '../access/application/resolveActiveProfile.js';
import type { Profile } from '../access/domain/profile.js';
import type { TrackingDeps } from '../tracking/application/context.js';
import { FieldNameResolver } from '../tracking/domain/fieldNames.js';
import { FileFieldCache } from '../tracking/infrastructure/fileFieldCache.js';
import { JiraHttpClient } from '../tracking/infrastructure/httpClient.js';
import { HttpJiraGateway } from '../tracking/infrastructure/httpJiraGateway.js';
import { NodeFileSystem } from '../tracking/infrastructure/nodeFileSystem.js';
import { emit, emitError, warn, type OutputOptions } from './output.js';

export interface GlobalOptions {
  profile?: string;
  pretty?: boolean;
  dryRun?: boolean;
  yes?: boolean;
}

/** Composition root shared by every command: wires Access to Work Tracking and handles output. */
export class Runtime {
  readonly configDir = defaultConfigDir();
  readonly store = new FileProfileStore(this.configDir);
  readonly sources = new ProcessSelectionSources();
  private output: OutputOptions = { pretty: false, secrets: [] };

  constructor(private readonly program: Command) {}

  globals(): GlobalOptions {
    return this.program.opts<GlobalOptions>();
  }

  readText(path: string): string {
    return readFileSync(path, 'utf8');
  }

  gatewayFor(profile: Profile, nameOf?: (id: string) => string): HttpJiraGateway {
    return new HttpJiraGateway(new JiraHttpClient({ site: profile.site, email: profile.email, token: profile.token }), nameOf);
  }

  async resolve(): Promise<Resolved> {
    const r = await resolveActiveProfile({ store: this.store, sources: this.sources }, this.globals().profile);
    this.output.secrets.push(r.profile.token);
    return r;
  }

  async tracking(): Promise<TrackingDeps> {
    const { profile } = await this.resolve();
    const g = this.globals();
    const fieldCache = new FileFieldCache(this.configDir, profile.name);
    // Field Names for output come from the local cache; a cold cache simply shows raw ids until `field refresh`.
    const cached = await fieldCache.read();
    const resolver = cached ? new FieldNameResolver(cached) : undefined;
    const jira = this.gatewayFor(profile, (id) => resolver?.nameOf(id) ?? id);
    return {
      jira,
      fieldCache,
      fs: new NodeFileSystem(),
      actor: {
        profileName: profile.name,
        readOnly: profile.readOnly,
        ...(profile.defaultProject ? { defaultProject: profile.defaultProject } : {}),
        ...(profile.defaultIssueType ? { defaultIssueType: profile.defaultIssueType } : {}),
      },
      write: { dryRun: g.dryRun ?? false, yes: g.yes ?? false },
    };
  }

  /** Runs an action, prints its result, maps errors to exit codes. */
  async run(action: () => Promise<unknown>): Promise<void> {
    this.output = { ...this.output, pretty: this.globals().pretty ?? false };
    try {
      const result = await action();
      if (result !== undefined) emit(result, this.output);
    } catch (e) {
      process.exitCode = emitError(e, this.output);
    }
  }

  warn(message: string): void {
    warn(message, this.output);
  }
}
