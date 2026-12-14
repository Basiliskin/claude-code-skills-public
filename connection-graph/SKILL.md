---
name: connection-graph
description: Builds a rich connection/reference graph of the codebase with edge kinds, node metadata, dead-code detection, layer-violation checks, bidirectional indexes, and recursive per-folder graphs. Use whenever the user asks for a dependency graph, impact analysis, "what calls X", refactor planning, circular-dep detection, or cleanup of unused code. Pairs with codebase-mapper / PROJECT.md / per-folder CLAUDE.md files.
allowed-tools: Read, Grep, ListDir, Bash, Write, Edit
---

# Connection Graph Skill

## Purpose

Generate a precise, queryable code connection graph with three audiences in mind:

- **Humans skimming a folder** — Mermaid diagrams + short tables in `CONNECTIONS.md`.
- **Refactor work** — bidirectional inbound/outbound indexes, dead-code lists, impact radius, circular-dep detection.
- **Tooling** — a machine-readable `connections.json` consumable by IDE plugins, CI checks, or future Claude sessions.

Complements `CLAUDE.md` (per-folder narratives) and `PROJECT.md` (root inventory). Where `CLAUDE.md` describes intent, this skill describes wiring — and uses both files as primary inputs, not decoration (see next section).

## PROJECT.md and CLAUDE.md as primary inputs

When `PROJECT.md` exists at the project root, the skill uses it as the authoritative source of structure. When per-folder `CLAUDE.md` files exist, the skill uses them as parse hints and intent declarations. This is a real speedup, not a cosmetic touch.

### What PROJECT.md provides

- **Folder inventory.** PROJECT.md's "Folder Index" section enumerates every source folder. Use this list directly instead of walking the tree. The directory walk is replaced by parsing PROJECT.md and resolving each `lib/x/y` to an absolute path. Ignore-pattern matching is skipped — PROJECT.md by definition only lists folders the project considers source.
- **Hierarchy backbone for the root graph.** The folder nesting in PROJECT.md is the structure of the root Mermaid diagram; aggregated edges are layered on top, rather than re-derived from leaves.
- **Architecture pattern hints.** PROJECT.md often declares the pattern (e.g., "MVVM + GetIt DI") and the layer ordering. The skill maps this to the layer-rules config rather than requiring the user to write `layer-rules.yml` from scratch.

If PROJECT.md is missing or stale (folder it lists doesn't exist, or a source folder is missing from it), the skill falls back to a full directory walk and reports the discrepancy as a **finding** so the user can fix PROJECT.md.

### What CLAUDE.md provides (codebase-mapper format)

The companion `codebase-mapper` skill produces `CLAUDE.md` files with a `## File Map` section that declares per-file information. The skill parses each `### filename` block and extracts:

- **`**Purpose:**` line** — used as the Mermaid node label, so partial runs still produce meaningful diagrams.
- **`**Key elements:**` line** — pre-populates the `exports` field for each node before the source parser runs.
- **`**Relations:**` line** — parsed for backtick-quoted file/symbol references. Each `Calls \`X\`` and `used by \`Y\`` becomes a **claimed** edge that the actual graph then verifies. Mismatches surface as per-file drift findings:
  - *Claimed but absent* — Relations says "Calls `foo.ts`" but no edge exists in source.
  - *Present but unclaimed* — actual edge exists but Relations doesn't mention it.
- **`## Subfolders` section** — supplements PROJECT.md with per-folder hierarchy.
- **`Last updated`** — combined with file hashes for incremental parsing (below).

Per-file drift is sharper than per-folder drift; findings are pinpointed at the file level.

### Codebase-map JSON sidecar (preferred when present)

If `.codebase-map.json` exists at the project root, the skill loads it instead of parsing 30+ CLAUDE.md files. This is the cleanest split:

- `codebase-mapper` owns the **claims** — writes CLAUDE.md and sidecar.
- `connection-graph` owns the **verification** — reads sidecar, parses source, diffs.

The sidecar schema is documented in the `codebase-mapper` skill. When present, it is authoritative for declared purposes/exports/relations and CLAUDE.md parsing is skipped entirely.

### Precondition: missing maps

For folders without CLAUDE.md and no sidecar entry, the skill emits a warning:

> Folder `lib/services/xml` has no CLAUDE.md. Run `/map-folder lib/services/xml --recursive` (codebase-mapper skill) for richer drift detection.

The run continues — these folders are still graphed from source — but their files are marked `unmapped: true` and excluded from drift checks.

### Incremental parsing via hash cache

`.connection-graph/file-hashes.json` stores `{ path: sha256 }` for every parsed file. On rerun:

1. Compute current hash for each file in the inventory.
2. For files whose hash matches the cache, reuse the previous run's edges and exports from `last.json`.
3. Only re-parse files whose hash changed.
4. Rebuild the global graph by merging cached + freshly-parsed parts.

Combined with PROJECT.md's folder inventory, a no-op rerun on an unchanged repo touches zero source files — only PROJECT.md, the hash cache, and `last.json`. This is what makes `--auto` viable as a pre-commit hook on large repos.

### Findings unique to this integration

- **PROJECT.md drift** — folders listed in PROJECT.md that don't exist, or source folders missing from PROJECT.md.
- **CLAUDE.md drift** — folder imports something its CLAUDE.md doesn't declare, or declares dependencies it doesn't actually use.
- **Stale CLAUDE.md** — `Last updated` date older than the most recent file modification in the folder by > 30 days.

These are surfaced in the per-folder CONNECTIONS.md Findings section and aggregated at the root.

## Outputs

| File | Purpose |
|------|---------|
| `<folder>/CONNECTIONS.md` (recursive mode) | Human-readable graph for that folder |
| `CONNECTIONS.md` (root) | Project-level summary linking to per-folder docs |
| `connections.json` (root) | Full graph — nodes + edges with metadata |
| `.connection-graph/last-hash` | Content hash for diff mode |
| `.connection-graph/last.json` | Previous run's graph for diffing |
| `.connection-graph/file-hashes.json` | Per-file hashes for incremental parse |

If `CONNECTIONS.md` already exists, the previous hash is read first and a "Changes since last graph" block is prepended on regeneration.

---

## Commands

### `/build-graph [path] [--recursive] [--focus <name>] [--auto] [--no-json]`

- `path` — Folder to analyze. Defaults to project root inferred from `PROJECT.md` or cwd.
- `--recursive` — Walks the tree, emits a `CONNECTIONS.md` per source folder, plus a summary at the root. **See "Recursive mode" below for the algorithm and correctness checklist.**
- `--focus <name>` — Limit the graph to a single file or symbol and its first/second-degree neighbors.
- `--auto` — Silent run for hook integration. **See "Auto mode triggers" below.**
- `--no-json` — Skip `connections.json` emission (read-only previews).

### `/find-dead-code [path] [--min-size 10] [--include-tests]`

Surfaces:
- **Orphans** — files with zero incoming references, sorted by LOC desc, with a proposed safe-deletion order (leaves first).
- **Unused exports** — symbols exported but never imported externally.
- **Circular dependencies** — strongly-connected components with size ≥ 2.

By default ignores test files and entry points (`main.dart`, `index.ts`, `app.module.ts`, anything matched by `package.json` `bin`/`main` or `pubspec.yaml` entrypoints). `--include-tests` keeps them in scope.

### `/show-graph [target] [--depth 2] [--kind imports|calls|all]`

Renders a focused Mermaid graph around `target`. Use `--kind` to filter — e.g., `--kind calls` for the runtime call graph, ignoring type-only imports.

### `/diff-graph [path]`

Prints changes since last graph: new/removed nodes, new/removed edges, new orphans, newly-circular components, new layer violations. Reads `.connection-graph/last.json` and the current state.

### `/check-layers [path] [--config layer-rules.yml]`

Runs architectural rule checks only — exits non-zero if violations are found. Designed for CI.

---

## Recursive mode (the part that must work end-to-end)

When `--recursive` is set, the algorithm runs in five passes. Each pass must complete before the next begins; partial state is never written.

### Pass 1 — Discovery

**Preferred path: read PROJECT.md.** If `PROJECT.md` exists at `path` (or at the cwd), parse its "Folder Index" section and use the listed folders as the authoritative source-folder set. Resolve each entry to an absolute path; skip any that no longer exist (record as PROJECT.md drift).

**Fallback path: walk the tree.** If PROJECT.md is missing, walk depth-first. A folder is a "source folder" if it contains at least one file matching a registered language extension (see "Language detection"). Skip ignore patterns:

```
node_modules, .git, build, dist, .dart_tool, .next, coverage,
__pycache__, target, vendor, .venv, .idea, .vscode
```

Plus anything matched by the nearest `.gitignore`. Detect symlink loops via a visited-set keyed on `realpath`.

**Reconciliation.** Even when PROJECT.md is used, do a quick scan to find source folders not listed in it; report each as a PROJECT.md drift finding (don't silently exclude them — include them in the graph).

Output of pass 1: an ordered list of source folders, sorted leaves-first.

### Pass 2 — Parse (incremental)

For every source file under `path`:

1. **Hash check.** Compute SHA-256 of the file contents. If `.connection-graph/file-hashes.json` has the same hash for this path, reuse the file's nodes/edges/exports from `.connection-graph/last.json` — skip parsing.
2. **Otherwise, parse.** Extract:
   - Imports/requires (with resolved target paths — relative paths must be resolved to absolute)
   - Exports (named + default)
   - Function/method calls to imported symbols
   - Class `extends` / `implements` relationships
   - LOC, last-modified date (`git log -1 --format=%cI -- <file>`)
   - External package imports (anything not resolving inside `path`)
3. **Pre-seed labels and exports.** Once per project: load `.codebase-map.json` if present; otherwise parse each folder's `CLAUDE.md` `## File Map` section once. Build a per-file claims table:
   ```
   claims[path] = { purpose, key_elements, relations: { calls: [...], used_by: [...] } }
   ```
   Apply `purpose` as the node label and `key_elements` as the pre-seeded exports list before assembling the graph.

Build a single global graph in memory. Files that fail to parse are flagged with `parse_error: true` and skipped — the run continues. Update `.connection-graph/file-hashes.json` with the new hashes for any newly-parsed files.

On a fully cached rerun (no file changed), pass 2 touches zero source files.

### Pass 3 — Per-folder emission (bottom-up)

For each source folder, leaves first:

1. Compute the **intra-folder subgraph**: edges where both endpoints live in this folder.
2. Compute the **boundary**:
   - *Inbound boundary* — edges from outside this folder pointing in.
   - *Outbound boundary* — edges from this folder pointing out.
3. **Per-file drift check.** For every file in this folder with an entry in the claims table:
   - For each edge in `claims[path].relations.calls`, verify a matching edge exists in the actual graph. Missing → **claimed but absent**.
   - For each actual outbound edge, check whether it appears in `claims[path].relations.calls`. Missing from claims → **present but unclaimed**.
   - Same for `used_by` against inbound edges.
   Emit findings per file, not per folder.
4. **Stale-CLAUDE.md check.** Compare `Last updated` in CLAUDE.md against the folder's most-recent file mtime. If stale > 30 days, emit a stale-map finding.
5. Write `<folder>/CONNECTIONS.md` using the template at the bottom of this file.

Bottom-up order matters because the root `CONNECTIONS.md` (pass 4) summarizes children's findings; children must exist first.

### Pass 4 — Root emission

Write a top-level `CONNECTIONS.md` containing:

- A **folder-level Mermaid graph** structured around PROJECT.md's hierarchy (each subgraph = one folder from PROJECT.md, edges = aggregated cross-folder reference counts). When PROJECT.md is missing, fall back to a flat folder list. This is the only diagram at the root; everything finer-grained lives in per-folder docs.
- An **index** of all per-folder `CONNECTIONS.md` files with their orphan and violation counts as columns.
- **Project-wide findings**: cross-folder circular dependencies, layer violations, top-10 most-referenced files, PROJECT.md drift, aggregated CLAUDE.md drift.
- A pointer to `connections.json`.

### Pass 5 — JSON, hash, diff

1. Write `connections.json` at root (full graph; schema below).
2. Compute SHA-256 of the canonical graph payload (sorted nodes + sorted edges, stable serialization). Write to `.connection-graph/last-hash`.
3. Copy current graph to `.connection-graph/last.json` for next run's diff.
4. If a previous hash existed and differs, prepend a "Changes since last graph" block to the root `CONNECTIONS.md` (and to each per-folder file whose subgraph changed).

### Recursion correctness checklist

After a `--recursive` run, verify all of these and report any failure as a **partial** run:

- [ ] Number of source folders discovered (pass 1) equals number of `CONNECTIONS.md` files written (pass 3).
- [ ] Every per-folder file's boundary section reconciles with the root cross-folder graph (sum of outbound counts at folder X to folder Y = root edge weight X→Y).
- [ ] `connections.json` node count = sum of per-folder node counts (no file appears in zero or two graphs).
- [ ] All Mermaid blocks have balanced `subgraph`/`end` pairs and balanced brackets — count them programmatically; never emit a block that won't render.
- [ ] Reproducibility: re-running on unchanged source produces an identical hash.

Surface any failed check in the run summary. Do not silently emit a partial graph.

---

## Edge metadata

Every edge carries:

| Field | Meaning |
|-------|---------|
| `kind` | `imports` \| `calls` \| `extends` \| `implements` \| `instantiates` \| `injects` \| `subscribes` \| `emits` |
| `count` | Number of references (import statements, call sites, etc.) |
| `from`, `to` | Fully-qualified file paths |
| `symbols` | List of specific symbols carried by this edge |

In Mermaid, edges render with kind + count: `A -->|imports:5| B` or `A -.->|calls:12| B`. Line styles distinguish kinds — solid for `imports`, dashed for `calls`, thick for `extends`/`implements`. Drop the count from the label only when it would clutter; always keep counts visible for the top 20% busiest edges.

## Node metadata

Every node carries:

| Field | Meaning |
|-------|---------|
| `path` | File path |
| `loc` | Line count |
| `exports` | Number of exported symbols (with names in JSON) |
| `inbound_refs` | Total incoming reference count |
| `outbound_refs` | Total outgoing reference count |
| `last_modified` | ISO date from git |
| `key_exports` | Pulled from CLAUDE.md if present |
| `is_test` | Boolean |
| `package_deps` | External packages this file imports |

In Mermaid, render high-traffic nodes (top 10% inbound) with thicker stroke; render orphans (zero inbound) with `fill:#ffe5e5`. Include LOC and inbound count in the label when there's room: `llm_service.ts<br/>312 LOC · 47 in`.

---

## Architectural rule checks

Two layered systems are checked by default; both should be configurable in `layer-rules.yml`.

### Default Flutter layer rules

```yaml
layers:
  models:       { may_import: [] }
  core:         { may_import: [models] }
  services:     { may_import: [models, core] }
  controllers:  { may_import: [services, models, core] }
  widgets:      { may_import: [controllers, services, models, core] }
  pages:        { may_import: [controllers, services, models, core, widgets] }
```

### Default NestJS layer rules

```yaml
layers:
  "*.repository.ts": { may_import: [models, schemas] }
  "*.service.ts":    { may_import: ["*.repository.ts", "*.service.ts", models] }
  "*.controller.ts": { may_import: ["*.service.ts", dtos] }
  "*.module.ts":     { may_import: ["*.controller.ts", "*.service.ts", "*.repository.ts"] }
```

### Cross-boundary rule (Flutter ↔ NestJS)

Only files matching the configured whitelist may cross. Default:

```yaml
cross_boundary_whitelist:
  - "**/*backend_service.dart"
  - "**/nestjs_*.dart"
  - "**/auth_interceptor.dart"
```

Each violation entry includes the offending edge, the rule it violates, and a suggested fix (usually "introduce an interface" or "move logic behind a service").

---

## Bidirectional indexes

Every `CONNECTIONS.md` (per-folder and root) ends with two flat tables. These answer "what breaks if I change X" — Mermaid alone won't scale.

### Inbound index
| File | Inbound count | Top 5 importers |
|------|---------------|-----------------|
| `llm_service.dart` | 47 | `master_story_service.dart`, `codex_service.dart`, ... |

### Outbound index
| File | Outbound count | Top 5 dependencies |
|------|----------------|--------------------|
| `senior_editor_controller.dart` | 23 | `senior_editor_handler.dart`, ... |

---

## Diff mode

A diff section looks like:

```markdown
## Changes since last graph (hash: abc123 → def456)

**New nodes (3):** `lib/services/ai/persona_service.dart`, …
**Removed nodes (1):** `lib/legacy/old_editor.dart`
**New edges (12):** …
**Removed edges (4):** …
**New orphans (2):** …
**Newly circular (1 SCC):**
  `controllers/senior_editor_controller.dart` ↔ `services/ai/master_story_service.dart`
**New layer violations (1):**
  `models/section.model.dart` imports `controllers/draft_editor_controller.dart`
  (model → controller is reverse-direction)
```

If no prior hash exists: write `**Initial graph.**`

---

## Control vs. data flow

For modules that participate in pipelines (AI services, workflow engine), emit two diagrams instead of one:

- **Control flow** — who invokes whom (`calls`, `instantiates`, `injects`).
- **Data flow** — which models/types travel through (`BookDraft`, `Section`, `AiAssessment` → which services touch them).

Detection: a folder qualifies for split rendering if it has ≥ 5 nodes AND ≥ 2 model-typed parameters appearing in ≥ 3 different services. Otherwise emit a single combined diagram.

## Test overlay

In every per-folder graph, render test files (`*_test.dart`, `*.spec.ts`, `__tests__/**`) as separate nodes connected by dotted edges to the files they exercise. Untested hot nodes (top 10% inbound, zero test edges) are flagged in the Findings section.

---

## connections.json schema

```json
{
  "version": "1.0",
  "generated_at": "2026-04-28T10:00:00Z",
  "hash": "sha256:…",
  "root_path": "/path/to/project",
  "nodes": [
    {
      "id": "lib/services/ai/llm_service.dart",
      "loc": 312,
      "exports": ["LlmService", "LlmConfig"],
      "inbound_refs": 47,
      "outbound_refs": 8,
      "last_modified": "2026-04-15T08:23:00Z",
      "key_exports": "Main LLM facade for all providers",
      "is_test": false,
      "package_deps": ["package:http", "package:dio"]
    }
  ],
  "edges": [
    {
      "from": "lib/services/ai/master_story_service.dart",
      "to": "lib/services/ai/llm_service.dart",
      "kind": "imports",
      "count": 3,
      "symbols": ["LlmService", "LlmConfig"]
    }
  ],
  "findings": {
    "orphans": [],
    "unused_exports": [],
    "circular_deps": [],
    "layer_violations": [],
    "untested_hot_nodes": []
  }
}
```

Consumers treat unknown fields as additive (forward-compat). Bump `version` on breaking changes.

---

## Auto mode triggers

`--auto` runs silently and signals via exit code. Three intended integrations:

### Pre-commit hook
```bash
connection-graph build-graph --recursive --auto
# Exit 0: no new circular deps or layer violations since last hash
# Exit 1: regression introduced — diff written to stderr, commit blocked
```

### Post-merge hook
```bash
connection-graph build-graph --recursive --auto
# Always exit 0; regenerates and updates last-hash silently
```

### CI
```bash
connection-graph check-layers --auto
# Exit 0: clean. Exit 1: violations exist; machine-readable JSON to stdout.
```

In `--auto` mode: no banner, no progress bars, no Mermaid in stdout. On regression, only the diff summary on stderr.

---

## Language detection

Default extensions parsed:

- Dart: `.dart`
- TypeScript / JavaScript: `.ts`, `.tsx`, `.js`, `.jsx`, `.mts`, `.cts`
- Python: `.py`
- Go: `.go`
- Rust: `.rs`
- Java/Kotlin: `.java`, `.kt`
- Swift: `.swift`

Per-language import parsing lives in `references/parsers/<lang>.md`. Add a language by writing a parser doc and registering its extension in `references/parsers/index.yml`.

---

## Failure modes & guardrails

- **Mermaid block too dense.** If a single block would exceed ~80 nodes, split by sub-area or downgrade to folder-aggregate. Never emit a block that won't render.
- **Unparseable file.** Warn, skip, mark node as `parse_error: true` in JSON. Don't abort.
- **Symlink loops.** Visited-set keyed by realpath.
- **Generated code.** If a folder has a `// generated` / `// GENERATED` header in >50% of files, mark it `generated: true` and exclude from layer-violation checks (still include in graph).
- **Monorepos.** If multiple `package.json`/`pubspec.yaml` exist, treat each as a separate root, emit a `connections.json` per package plus a top-level `connections-monorepo.json`.
- **Stray Mermaid `end`.** Lint every emitted block before writing: count `subgraph` openings vs `end` closings; abort emission of that block on mismatch and log the file path.

---

## CONNECTIONS.md template (per folder)

````markdown
# Connection Graph — <folder>

> Auto-generated. Hash: `<sha7>` · Last: `<iso-date>`
> Files: <n> · Edges: <m> · Orphans: <k> · Violations: <v>

## Changes since last graph
<!-- Only present if hash differs from previous run -->

## Intra-folder graph
```mermaid
flowchart TD
  %% nodes carry LOC + inbound count
  %% edges carry kind:count
  ...
```

## Boundary

**Inbound from:**
- `lib/controllers/` — 12 edges (calls:8, imports:4)
- `lib/pages/` — 4 edges (imports:4)

**Outbound to:**
- `lib/models/` — 23 edges (imports:23)
- `lib/services/llm/` — 8 edges (calls:6, imports:2)

## Inbound index
| File | Inbound | Top importers |
|------|---------|---------------|

## Outbound index
| File | Outbound | Top dependencies |
|------|----------|------------------|

## Findings
- **Orphans (this folder):** …
- **Unused exports:** …
- **Layer violations:** …
- **Per-file drift:**
  - `master_story_service.dart` — Relations claims `Calls codex_service.dart` but no edge found
  - `llm_service.dart` — actual `Calls dio` not declared in Relations
- **Stale map:** CLAUDE.md last updated 47 days ago; 6 files modified since
- **Unmapped files:** 3 files have no claims-table entry (run `/map-folder`)
- **Untested hot nodes:** …
- **External packages used:** …

## Children
- [`./ai/CONNECTIONS.md`](./ai/CONNECTIONS.md) — orphans: 0, violations: 0
- [`./llm/CONNECTIONS.md`](./llm/CONNECTIONS.md) — orphans: 2, violations: 0
````

---

## Sanity checks before declaring done

After any `/build-graph --recursive` run, verify and report:

1. Source folders found (pass 1) == `CONNECTIONS.md` files written (pass 3).
2. `connections.json` validates against the schema above.
3. All Mermaid blocks have balanced `subgraph`/`end` pairs and brackets.
4. Re-running on unchanged source produces the same hash (idempotency).
5. Sum of per-folder boundary edge counts == cross-folder edges in root graph.

If any check fails, the run is reported as **partial** and the failing check is named in the summary.