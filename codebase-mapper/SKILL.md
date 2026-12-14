---
name: codebase-mapper
description: Generates CLAUDE.md files (flat or nested/recursive) and maintains root PROJECT.md. Supports targeted updates after changes. Emits a machine-readable .codebase-map.json sidecar consumed by the connection-graph skill.
---

# Codebase Mapper Skill

## Purpose

Generate and maintain navigation/orientation docs for a codebase:

- **Per-folder `CLAUDE.md`** — human-readable file map with purpose, key elements, and relations for every file.
- **Root `PROJECT.md`** — folder index with one-line descriptions and pattern declarations.
- **`.codebase-map.json` (root)** — machine-readable sidecar containing the same claims, consumed by the `connection-graph` skill for verification.

The split: codebase-mapper owns the **claims** about what each file is for and how it relates to others. Connection-graph owns the **verification** — does the source actually match the claims? This works only if claims are written in a parseable form. See the "Relations format" section below.

## Commands

### `/map-folder <relative-path> [--recursive] [--force] [--auto] [--max-depth N]`

- **Default behavior (no flag)**: Flat mapping — describes direct files in the folder. Subfolders mentioned briefly (e.g., "Contains subfolders: auth, utils").
- **`--recursive` / `--nested`**: Creates/updates `CLAUDE.md` in the target folder and recursively in subfolders. Each `CLAUDE.md` remains a clean map of its own level. Stops at `--max-depth` (default 6).
- **`--force`**: Regenerate even if the folder hasn't changed since `Last updated`.
- **`--auto`**: Silent run, suitable for hooks. Always emits/refreshes `.codebase-map.json`.

**Examples:**
- `/map-folder src` → flat only.
- `/map-folder src --recursive` → maps `src/` + all subfolders.
- `/map-folder . --recursive --force --auto` → full project map; emits `.codebase-map.json` at root.

### `/update-project-md`

Refreshes the root `PROJECT.md` from the current set of CLAUDE.md files. Detects new folders, removed folders, and stale descriptions.

### `/sync-sidecar`

Regenerates `.codebase-map.json` from existing CLAUDE.md files without re-mapping. Useful after manual CLAUDE.md edits.

---

## CLAUDE.md template

```markdown
# CLAUDE.md — [Folder Name]

**Last updated:** YYYY-MM-DD
**Mode:** Flat | Recursive (with subfolder maps)

## Overview
One-paragraph description of this folder's responsibility.

## File Map

### file1.ts
- **Purpose:** What this file does, in one sentence.
- **Key elements:** `MainExport`, `helperFn`, `SomeType`
- **Relations:** Calls `../services/api.ts:request`, `./utils.ts:format`. Used by `controllers/login.ts`, `pages/Home.tsx`.

### file2.tsx
- **Purpose:** …
- **Key elements:** …
- **Relations:** …

## Subfolders
- `auth/` → see [CLAUDE.md](./auth/CLAUDE.md)
- `utils/` → see [CLAUDE.md](./utils/CLAUDE.md)

## Notes / Patterns
Folder-specific conventions, gotchas, tech details.
```

---

## Relations format (the parseable bit)

The `**Relations:**` line must use **backtick-quoted** references for any file or symbol it names. This is what makes connection-graph's drift detection work without ambiguous prose-matching.

### Grammar

```
Relations: <verb> `<ref>`[, `<ref>`]…[. <verb> `<ref>`[, `<ref>`]…]…
```

**Verbs (recognized):**
- `Calls` — runtime invocation of a function/method.
- `Used by` — inbound reference; another file calls/imports this one.
- `Imports` — type-only or symbol import without runtime call.
- `Extends` / `Implements` — class/interface relationship.
- `Instantiates` — creates instances of a class from another file.

**Reference forms:**
- File-only: `` `path/to/file.ts` `` — relative to the folder containing this CLAUDE.md, or repo-root-relative if it starts with `lib/`, `src/`, etc.
- File + symbol: `` `path/to/file.ts:SymbolName` `` — preferred when the relation is to a specific export.
- Symbol-only: `` `SymbolName` `` — only allowed when the symbol is exported from a sibling file in `## File Map` and there's no ambiguity.

### Good examples

```
**Relations:** Calls `../llm/llm_service.ts:LlmService`, `./prompt_builder.ts`. Used by `controllers/story_architect_controller.dart`.
```

```
**Relations:** Implements `interfaces/IBlueprintController.dart`. Instantiates `BlueprintCoordinator`. Used by `pages/draft_editor_page.dart`.
```

### Bad examples (won't parse)

```
**Relations:** Calls the LLM service, used in the architect flow.
```
*Reason: no backticks, no resolvable references.*

```
**Relations:** Calls makeRequest, format, dispatch.
```
*Reason: bare symbols with no file qualifier — ambiguous which `makeRequest`.*

When in doubt: **always include the file path** in backticks. Symbol-only references should be the exception.

---

## .codebase-map.json sidecar

When run with `--recursive`, codebase-mapper emits `.codebase-map.json` at the project root. This is the source of truth for downstream tools.

### Schema

```json
{
  "version": "1.0",
  "generated_at": "2026-04-28T10:00:00Z",
  "root_path": "/path/to/project",
  "project": {
    "pattern": "MVVM + GetIt DI",
    "storage": "Hive",
    "routing": "GoRouter"
  },
  "folders": [
    {
      "path": "lib/services/ai",
      "last_updated": "2026-04-15",
      "overview": "AI orchestration, sessions, prompts.",
      "subfolders": ["llm_models"],
      "files": [
        {
          "name": "master_story_service.dart",
          "purpose": "Top-level orchestrator for full-book story generation.",
          "key_elements": ["MasterStoryService", "generateStory", "StoryPlan"],
          "relations": {
            "calls": [
              { "ref": "lib/services/ai/codex_service.dart", "symbol": null },
              { "ref": "lib/services/ai/llm_service.dart", "symbol": "LlmService" }
            ],
            "used_by": [
              { "ref": "lib/controllers/features/story_architect_controller.dart", "symbol": null }
            ],
            "imports": [],
            "extends": [],
            "implements": [],
            "instantiates": []
          },
          "notes": null
        }
      ]
    }
  ]
}
```

### Generation rules

- Every `### filename` block in any CLAUDE.md becomes one `files[]` entry.
- Backtick refs in `**Relations:**` are parsed into `{ ref, symbol }` pairs.
- Refs are normalized to repo-root-relative paths during emission, regardless of how they were written in CLAUDE.md.
- Refs that don't resolve to an existing file are kept in the JSON but flagged with `unresolved: true` and listed in a top-level `unresolved_refs` array. Down-stream tools can decide how to handle them.
- The `project` object is populated from PROJECT.md's "Overview" section using a small set of recognized keys (Pattern, Storage, Routing, etc.). Unknown keys are preserved verbatim.

### Versioning

Consumers must treat unknown fields as additive. Bump `version` only on breaking schema changes. Connection-graph reads `version` and warns if it's newer than what it understands.

---

## PROJECT.md maintenance

`PROJECT.md` at the project root is regenerated whenever:

- `--recursive` runs at root.
- `/update-project-md` is invoked.
- `--auto` runs detect a new or removed folder.

The template:

```markdown
# PROJECT.md — <Project Name>

**Last updated:** YYYY-MM-DD

## Overview
One-paragraph description. Pattern: <pattern>. Storage: <storage>. Routing: <routing>.

Full architecture reference: `docs/ARCHITECTURE.md` (if present)

## Folder Index

### lib/foo
- One-line description (pulled from CLAUDE.md `## Overview`)
- [CLAUDE.md](lib/foo/CLAUDE.md)

…
```

The "Folder Index" descriptions are pulled verbatim from each folder's CLAUDE.md `## Overview` section (first sentence). If a folder has no CLAUDE.md, the entry is added with a `TODO: run /map-folder` placeholder.

---

## Interaction with connection-graph

The `connection-graph` skill expects either:

1. `.codebase-map.json` at root (preferred — single read), **or**
2. CLAUDE.md files in each folder (fallback — parses File Map sections).

If neither is present, connection-graph still runs but skips drift detection and produces a warning recommending `/map-folder . --recursive` first.

When you regenerate maps, `.codebase-map.json` should be updated atomically (write to `.codebase-map.json.tmp`, then rename) so concurrent connection-graph runs don't read a partial sidecar.

---

## Failure modes & guardrails

- **Unparseable Relations line.** If backticks are missing or refs don't resolve, the file's entry is still emitted but with `relations.parse_warnings` listing the offending text. The CLAUDE.md is not modified.
- **Conflicting symbol-only ref.** A bare `` `SymbolName` `` that resolves to multiple files is flagged as `ambiguous: true` in the sidecar; the user is asked to add a file qualifier on next interactive run.
- **Folder with no source files** (e.g., a folder of only assets). Skipped; not added to PROJECT.md as a source folder.
- **Stale CLAUDE.md** (file mods > 30 days newer than `Last updated`). On `--recursive` runs without `--force`, these are surfaced in the run summary; the CLAUDE.md is not auto-regenerated unless `--force` is set or the user opts in.
- **Generated folders.** Folders containing files with `// generated` headers in >50% of files are mapped once and then ignored on subsequent runs unless `--force`.

---

## Sanity checks before declaring done

After any `--recursive` run:

1. Every folder listed in PROJECT.md has a CLAUDE.md.
2. `.codebase-map.json` validates against the schema.
3. Every `files[]` entry has at minimum a `purpose`. Empty entries are flagged.
4. Sum of unresolved refs is reported in the run summary.
5. Re-running on an unchanged tree produces a byte-identical `.codebase-map.json` (idempotency).