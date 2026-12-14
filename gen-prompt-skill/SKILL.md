---
name: gen-prompt-skill
description: Generate the interactive-mode code-generation prompt (the same artifact produced by `scripts/generate-prompt.ts --interactive`) from one or more folder/file paths plus a task description. Invocation contract (AC1): pass one or more folder/file paths AND a task description; the skill uses Claude for the judgment steps (relevance scoring, task-description refinement, work-item/AssistantConfig generation, prompt assembly, task-mode classification) and shells out to the bundled TS/Dart compression utilities and import-dependency-resolution utility for the deterministic steps (AC4 hybrid). The deliverable is the assembled interactive prompt saved to `./storage/assistant/<YYYY-MM-DD>/<sessionId>/final-prompt.md` (relative to the invocation cwd), with the saved absolute path reported to the user (AC3). Example: invoke with `paths: services/mbox-importer/ utils/`, `task: Fix the "X" bug in the mbox importer — return clean dates only`. Trigger on "generate prompt for", "build interactive prompt", "create final-prompt for files X", "run --interactive via skill". Not for non-interactive prompt generation flows, for running the consuming pipeline against an LLM, or for refactoring the host codebase's existing generate-prompt.ts pipeline.
---

# gen-prompt-skill — interactive prompt generation, hybrid Claude + bundled utilities

Converts the interactive-mode code-generation workflow (formerly launched via the VS Code launch
config that ran `scripts/generate-prompt.ts --interactive`) into a Claude Code skill. The skill
combines Claude's judgment with the bundled deterministic utilities and writes the assembled
interactive prompt to a file under the invocation cwd.

## Hard rules — apply to every invocation (read BEFORE step 0)

These four rules are pinned at the top so the executor cannot quietly violate them. If any
criterion below cannot be satisfied, the skill **aborts** — it does not partially run.

1. **AC1 — invocation contract.** The skill accepts **one or more folder/file paths** AND a
   **task description**. Single path, multiple paths, mixed folder+file paths are all valid.
   Folder paths are scanned recursively; file paths are included as-is. Paths are resolved
   against the invocation cwd (relative paths expand from cwd; absolute paths are used as-is).
   Failure: missing task description, empty path list, or any path that does not exist on disk
   after resolution. See [§Invocation contract (AC1)](#invocation-contract-ac1) for the full
   validation rules.
2. **AC4 — hybrid execution.** Five Claude judgment steps (relevance scoring, task-description
   refinement, work-item/AssistantConfig generation, confidential-score check, task-mode
   classification) are the only places Claude emits structured content. All file compression
   passes through the bundled `compress-files.ts` and all import-dependency resolution passes
   through the bundled `resolve-context.ts`. If a shell-out fails, the run **aborts** — Claude
   does not fall back to inline compression or hand-rolled file enumeration.
   See [§Pipeline (hybrid execution — AC4)](#pipeline-hybrid-execution--ac4) for the per-step
   ownership table.
3. **AC2 — final-prompt fidelity.** The saved prompt is assembled in the exact seven-section
   order from `references/templates.md` §A. The `<non_negotiable>` block is preserved verbatim
   in spirit. The AP/SEARCH-REPLACE patch-format template is **NOT** included in interactive
   mode. File-context code fences use `` ```typescript `` unconditionally, even for Dart files.
4. **AC3 — save and report.** The skill writes the assembled prompt to
   `./storage/assistant/<YYYY-MM-DD>/<sessionId>/final-prompt.md` (resolved relative to the
   invocation cwd) and reports the absolute saved path to the user. The skill does not stop at
   printing the prompt, and the path is always reported — never implicit.
5. **No-roadmap-run rule.** The skill only assembles and saves the interactive prompt. It
   **never** runs the interactive roadmap conversation itself — that is the consuming LLM's
   job when the user pastes the prompt.

---

## Invocation contract (AC1)

The skill accepts **one or more folder/file paths** AND a **task description** as invocation args.

### Argument shape

| Argument | Required | Cardinality | Example |
|---|---|---|---|
| `paths` | yes | one or more (folder OR file) | `services/mbox-importer/ utils/email-parser.ts` |
| `task` | yes | one (non-empty) | `Fix the "X" bug in the mbox importer — return clean dates only` |

The skill reads names from whichever invocation channel the user used — the Skill tool
(`/gen-prompt-skill paths: ... task: ...`), the frontmatter description, or free-text — and
parses them into the two arguments above before doing any other work.

### Validation rules (fail fast before any context enumeration)

The skill **must** apply every rule below. A failure at any rule aborts the run with a clear
message naming the offending input — the executor does not silently retry or substitute a
default.

| # | Rule | Failure message format |
|---|---|---|
| V1 | `task` is present and non-empty (after trim). | `Missing required argument: task description.` |
| V2 | `paths` is a non-empty array of strings. | `Missing required argument: at least one folder or file path.` |
| V3 | Each path resolves to an existing entry on disk (relative paths expanded from the invocation cwd). | `Path not found: <path> (resolved from invocation cwd <cwd>).` |
| V4 | Each path stays inside the invocation cwd (no `..` escapes) — `storage/`, `data/`, `logs/`, `node_modules/`, and the skill's own output directory are explicitly disallowed. Paths supplied as explicit absolute paths are permitted; relative paths must not escape the cwd. | `Path is outside the invocation cwd or in an excluded directory: <path>.` |
| V5 | At least one path resolves to a file ending in `.ts`, `.tsx`, `.js`, `.jsx`, or `.dart`. (A pure `.md` invocation has no code to compress and is rejected.) | `At least one code file (.ts/.tsx/.js/.jsx/.dart) is required.` |

Validation is a **mandatory pre-step** before any context enumeration (step 1 of the pipeline
below). The skill does not "see what happens" by running an empty scan.

### What the skill produces

The interactive-mode prompt — `final-prompt.md` — assembled in the exact seven-section order
from [`references/templates.md` §A](references/templates.md):

```
1. <non_negotiable> ... </non_negotiable>
2. ## 🔄 Interactive Mode (two-phase roadmap)
3. <role_and_goal> ... </role_and_goal>
4. <task_description> ... </task_description>
5. <task_mode_instructions> ... </task_mode_instructions>
6. <file_context critical="true"> ... </file_context>   ← critical tier
   <file_context important="true"> ... </file_context> ← important tier
   <file_context reference="true"> ... </file_context> ← reference tier
7. <key_type_definitions> ... </key_type_definitions>
```

Files with relevance score < 40 are dropped from the prompt entirely (no `score < 40` tier).
The `<non_negotiable>` block is preserved verbatim from `references/templates.md` §B (the
assembler copies it; Claude does not rewrite it). The AP/SEARCH-REPLACE patch-format template
is **not** included in interactive mode (see `templates.md` §I).

The prompt is saved to a deterministic path and that path is reported to the user (AC3) — the
skill never runs the interactive roadmap conversation itself.

---

## Shared conventions (every step below assumes these)

These conventions are grounded in the bundled install, not invented:

- **Invocable from any cwd.** The skill is installed at
  `~/.claude-minimax/skills/gen-prompt-skill/` (the global install directory for this harness)
  and may be invoked from any directory. There is no anchor-directory requirement on the
  invocation cwd.
- **Use `npx tsx <script>` for the deterministic utilities.** Matches the existing in-repo
  invocation convention (`npx tsx <wrapper>.ts`). The bundled wrappers and compression
  utilities ship under the install directory and run against any cwd because their imports
  resolve relative to each script's own file (`__dirname`), not to the invocation cwd.
- **Output convention: `./storage/assistant/<YYYY-MM-DD>/<sessionId>/final-prompt.md`,
  resolved relative to the invocation cwd.** The skill creates the directory with
  `fs.mkdirSync(dir, { recursive: true })` if missing. The reported absolute path is the
  cwd-resolved form of this relative path.
- **Modules resolve relative to the script's own file**, never `process.cwd()`. The bundled
  wrapper scripts under `scripts/skills/` use `__dirname`-relative imports so they work
  regardless of the cwd the skill invokes them from.
- **stdout carries JSON; stderr carries human output.** The skill `JSON.parse(stdout)`s the
  wrapper scripts' output without a tolerant parser.
- **Bash allow rules are pre-granted in `~/.claude/settings.json`.** Every wrapper invocation
  uses the absolute path form
  (`npx tsx ~/.claude/skills/gen-prompt-skill/scripts/skills/<wrapper>.ts`)
  so the existing allow rules match without permission stalls. There are no per-cwd setup
  artifacts; the rules cover the install directory regardless of where the skill is invoked
  from.

---

## Pipeline (hybrid execution — AC4)

The split between Claude's judgment and the bundled deterministic utilities is **hard**, not
advisory: a failed shell-out errors the run — it does NOT silently degrade to LLM-only
compression or hand-rolled file enumeration.

| Step | Name | Owner | Mechanism |
|---|---|---|---|
| 0 | Validate invocation args | Skill (Claude) | inline — apply V1–V5 above |
| 1 | Enumerate context (paths → files + dependency edges) | **Bundled utility** | shell-out to `scripts/skills/resolve-context.ts <abs-path>...` |
| 2 | Relevance scoring (critical / important / reference) | **Claude (judgment)** | inline — uses `references/judgment.md` §B |
| 3 | Refined task description + work items | **Claude (judgment)** | inline — uses `references/judgment.md` §C |
| 4 | AssistantConfig generation | **Claude (judgment)** | inline — uses `references/judgment.md` §D |
| 5 | Confidential-score check | **Claude (judgment)** | inline — uses `references/judgment.md` §E |
| 6 | Task-mode classification (SURGICAL EDIT / ARCHITECTURAL REFACTORING / LOCALIZED FEATURE) | **Claude (judgment)** | inline — uses `references/judgment.md` §F |
| 7 | Per-tier compression (TS / Dart) | **Bundled utility** | shell-out to `scripts/skills/compress-files.ts` per tier |
| 8 | Assemble the interactive prompt | **Claude (judgment)** | inline — uses `references/templates.md` §A–§H |
| 9 | Save to `./storage/assistant/<date>/<session>/final-prompt.md` and report path | Skill (filesystem) | inline — write file, then report absolute path |

### Per-step specifics

**Step 1 — context enumeration.** Shell-out:

```
npx tsx ~/.claude/skills/gen-prompt-skill/scripts/skills/resolve-context.ts \
  <abs-path-1> <abs-path-2> ...
```

Receives JSON on stdout: `{ files: [{ absolutePath, isDart }], dependencyEdges: [{from,to}] }`.
The skill parses it with `JSON.parse(stdout)`. The wrapper already excludes `keys.const.ts`,
`node_modules/`, `storage/`, `data/`, `logs/`, `.md`/`.txt`/`.csv`/`.xml`, and `package.json`
+ `package-lock.json` from the files list, and it walks the transitive import graph (A→B→C)
so the edges are real import edges, not just direct children. If parsing fails, the run aborts
— do not fall back to listing the file paths via `Read` or `Glob`.

**Step 2 — relevance scoring.** Assigns each file a 0–100 score and bins into
`critical` (`>= 90`) / `important` (`70 <= score < 90`) / `reference` (`40 <= score < 70`) /
`excluded` (`< 40`). The excluded bin is dropped entirely. The thresholds are exact and the
selection criteria are in `references/judgment.md` §B. Files ending in `.dart` are scored with
the same thresholds but the tier metadata is preserved across the TS/Dart split in step 7.

**Step 3 — refined task description.** One paragraph in implementation-ready language,
followed by the work-item list. The shape is in `references/judgment.md` §C. Work-item ids use
the `${type}-${n}` convention starting at 0 (`bug-0`, `feature-0`, `improvement-0`).

**Step 4 — AssistantConfig.** The full schema is in `references/judgment.md` §D. Fields are
case-sensitive and exact — `relevantFiles` is not `relevant_files`. The post-processor in
`config-generation.service.ts` adds `id` post-hoc if missing.

**Step 5 — confidential-score.** Checklist + gating rule from `references/judgment.md` §E.
Disclose nothing in the assembled prompt that the checklist flags.

**Step 6 — task mode.** SURGICAL EDIT / ARCHITECTURAL REFACTORING / LOCALIZED FEATURE per
`references/judgment.md` §F. Keyword signals are taken from `prompt-builder.service.ts`
`analyzeTaskContext` verbatim.

**Step 7 — per-tier compression.** For each of the three tiers (critical, important,
reference), the skill shells out to:

```
npx tsx ~/.claude/skills/gen-prompt-skill/scripts/skills/compress-files.ts \
  --tier <critical|important|reference> \
  <abs-path-1> <abs-path-2> ...
```

(Dart files are routed to the dart-compress branch with `{removePrints: true}`; the wrapper
handles the per-extension dispatch.) The wrapper itself:

- Imports `compressTS` from `services/prompt-generation/ts-compress.ts` (bundled copy inside
  the install tree, sibling-relative) with `{renameIdentifiers: false}` and `compressDart`
  from `services/prompt-generation/dart-compress.ts` (bundled copy, sibling-relative) with
  `{removePrints: true}` — never an inline reimplementation.
- Strips `// rule:skip import for this file` import lines before compression.
- Excludes `keys.const.ts` from the compressed output (the import-resolution wrapper already
  excluded it from the files list; this is a defense-in-depth check).
- Emits per-tier JSON `{path, tier, compressedContent}[]` on stdout, log lines on stderr.

Compression is invoked **once per tier**, not once over the whole file set. Per-tier compression
preserves the critical/important/reference rendering structure that AC2 requires. If a shell-out
for any tier fails, the run aborts — the skill does not compress that tier's files inline.

**Step 8 — assemble.** The assembler copies the `<non_negotiable>` block from
`templates.md` §B **verbatim** (no rewording, no summarization), the role_and_goal from
`templates.md` §D, the task_description from §E, the task_mode_instructions from §F, the
file_context tiers from §G (with hardcoded `` ```typescript `` fences), and the
key_type_definitions from §H. The seven sections are emitted in the exact order from
`templates.md` §A. The patch-format template is excluded per `templates.md` §I.

**Step 9 — save and report.** The skill writes the assembled prompt to:

```
./storage/assistant/<YYYY-MM-DD>/<sessionId>/final-prompt.md
```

where the path is resolved relative to the invocation cwd, `<YYYY-MM-DD>` is
`new Date().toISOString().split("T")[0]` (today, in the user's local timezone expressed as UTC
date), and `<sessionId>` is generated in the same shape `utils/session-manager.utils.ts`
produces (`HHMMSS-<6-char-random>`-style base36). The skill uses
`fs.mkdirSync(dir, { recursive: true })` to create the directory if missing, then
`fs.writeFileSync(absPath, content, "utf-8")`. Existing files at the destination use the
revisioned `.r1.md` / `.r2.md` pattern from `getRevisionedPath` in
`utils/session-manager.utils.ts`. After writing, the skill reports the absolute path
(cwd-resolved form) to the user, e.g.:

```
Saved interactive prompt to: <cwd>/storage/assistant/2026-08-19/153045-a8b3c9/final-prompt.md
```

(the literal `<cwd>` is expanded to the absolute path of the invocation cwd at runtime). If the
file write fails, the run aborts with the underlying error — the skill does not "report the
path" of a file that was never saved.

---

## Failure handling

| Failure | Behavior |
|---|---|
| V1–V5 invocation validation fails | Abort with the rule's failure message. Do not proceed to step 1. |
| Step 1 (`resolve-context.ts`) shell-out fails | Abort with the underlying error. Do not fall back to `Read`/`Glob`. |
| Step 7 (`compress-files.ts`) shell-out fails for any tier | Abort with the underlying error. Do not compress that tier inline. |
| Step 9 file write fails | Abort with the underlying error. Do not report a path that was not written. |
| Step 9 reports a path the file does not exist at | The skill has a bug — do not silently fix it, surface the mismatch. |

There is no `--force` flag. The skill is fail-closed by design.

---

## Companion references

- [`references/templates.md`](references/templates.md) — verbatim text of the fixed interactive
  sections (captured in `interactive-prompt-template-capture` phase → Application layer). The
  assembler copies from here; Claude does not rewrite any captured block.
- [`references/judgment.md`](references/judgment.md) — Claude judgment-step shapes derived
  from the baseline session artifacts (captured in `claude-judgment-step-guidance-reference`
  phase → Application layer).
- Helper scripts under `scripts/skills/` (bundled inside the install directory, sibling to
  `SKILL.md`):
  - `scripts/skills/compress-files.ts` — TS/Dart compression shell-out wrapper
    (Infrastructure layer, built in `compression-utilities-shell-out-wrapper` phase).
  - `scripts/skills/resolve-context.ts` — import-dependency-resolution shell-out wrapper
    (Infrastructure layer, built in `import-dependency-resolution-shell-out-wrapper` phase).
  - `scripts/skills/diff-final-prompt.ts` — AC2 fidelity-diff harness (cross-cutting,
    built in `ac2-fidelity-diff-harness` phase).
