import { notFoundError, usageError, type AppError } from '../../shared/errors.js';
import type { FieldDefinition } from './issue.js';

const norm = (s: string): string => s.trim().toLowerCase();

/** Maps human Field Names to Site-specific field identifiers. Pure; built from a field listing. */
export class FieldNameResolver {
  private readonly byName = new Map<string, FieldDefinition[]>();
  private readonly byId = new Map<string, FieldDefinition>();

  constructor(fields: readonly FieldDefinition[]) {
    for (const f of fields) {
      this.byId.set(f.id, f);
      const list = this.byName.get(norm(f.name)) ?? [];
      list.push(f);
      this.byName.set(norm(f.name), list);
    }
  }

  /** Accepts a Field Name or a raw id (customfield_123, summary). */
  resolve(nameOrId: string): FieldDefinition {
    const direct = this.byId.get(nameOrId);
    if (direct) return direct;
    const matches = this.byName.get(norm(nameOrId)) ?? [];
    if (matches.length === 1) return matches[0] as FieldDefinition;
    if (matches.length > 1) throw this.ambiguous(nameOrId, matches);
    throw this.unknown(nameOrId);
  }

  nameOf(id: string): string {
    return this.byId.get(id)?.name ?? id;
  }

  private ambiguous(name: string, matches: FieldDefinition[]): AppError {
    return usageError(`field name '${name}' is ambiguous`, `use an id: ${matches.map((m) => m.id).join(', ')}`);
  }

  private unknown(name: string): AppError {
    return notFoundError(`unknown field '${name}'`, 'list fields with: jira field list; refresh with: jira field refresh');
  }
}
