# SETUP mode

Loaded from `SKILL.md`. Runs no pipeline stage and makes no Agent call — it is a single mechanical
printed instruction — the user writes the file.

Installs (or updates) a project-level `CLAUDE.md` that makes the PLAN/EXECUTE/VERIFY workflow
mandatory for every code-touching task in this repository — so a future session in this project is
told to invoke this skill instead of implementing directly, without anyone having to ask each time.

## Input

Skill args: `setup`, optionally followed by a target directory and/or `--skill-name <name>`.

- **Target directory** — defaults to the repo root (the directory containing the nearest `.git`,
  walking up from cwd; if none is found, the cwd itself). A path argument after `setup` overrides it.
- **`--skill-name <name>`** — defaults to `dima-plan-roadmap-ddd-v5-8-manual`, this skill's own real
  invocation name. Override it only when the project vendors this skill under a different local name
  — the generated file must name the skill that actually exists in *this* project, never a
  placeholder. Never hardcode the literal string `plan-execute` as a real skill name in the generated
  file; that string is only ever an example alias, not a skill this pipeline ships.

No task text, no `acceptanceCriteria`, no roadmap, no ledger, no scratch directory. If args also
contain anything that looks like a task description or a roadmap path, ignore it and proceed with
SETUP — `setup` as the first token is unambiguous.

## What it writes

The template below, with `<skill-name>` substituted for the resolved skill name:

```markdown
# Project Development Workflow

## Mandatory Plan/Execute Workflow

For EVERY user task that requires modifying, creating, deleting, or refactoring code,
you MUST use the `<skill-name>` skill.

Do NOT directly implement the task without going through this workflow.

### Required workflow

1. PLAN
   - Analyze the user's request.
   - Inspect the relevant codebase.
   - Identify affected files and dependencies.
   - Identify risks and edge cases.
   - Produce an implementation plan.
   - Do NOT modify files during this phase.

2. EXECUTE
   - Only after the plan is complete, execute the plan.
   - Do NOT edit project files. For one phase, tell the user exactly which
     file to change, where in it (a quoted anchor line), and the full code
     to write. The user applies every change by hand. Then stop.
   - Keep comments in the given code to a minimum: self-explanatory code over narration, a
     comment only for what the code cannot say. Never reference the plan,
     the phase, or that an agent wrote the code. Match the surrounding
     file's comment density and never exceed it.

3. VERIFY (separate, user-run step)
   - Run the repo's real tests/typechecks/lint against the implemented phase.
   - Grade the phase against its plan.
   - For issues discovered during verification, give the user fix
     instructions in the same format; never fix them yourself.
   - Do not roll verification into the EXECUTE step; it is its own invocation.

### Important

The Plan/Execute workflow is mandatory even when:
- the task appears trivial
- the user asks for a "quick fix"
- the requested change is only one file
- the implementation seems obvious

You may skip the workflow ONLY for tasks that do not require code changes,
such as answering questions, explaining code, or discussing architecture.

### Folder Organization Rule

No folder may become a catch-all that dumps unrelated files together:

- A folder may hold at most 12 files (excluding a single barrel/index file) before it must be split.
- When a folder exceeds the cap, split it into sub-folders aligned with DDD boundaries — by bounded
  context, or by layer (`domain` / `application` / `infrastructure` / `interface`) — never by
  arbitrary alphabetical, numeric, or "misc" grouping.
- During PLAN, phase decomposition must not funnel unrelated concerns into one folder just because
  it's convenient; during EXECUTE, a phase whose deliverable would push a folder over the cap must
  perform the DDD-aligned split as part of that same phase, not defer it to a later one.
- The same rule applies to files that accrete rather than folders: stylesheets (CSS/SCSS/LESS/
  styled-components), fixtures, constants, and type modules get a planned directory split — one file
  per component/feature or a layer structure with a small entry/barrel — never one monolithic file
  every change appends to. A phase whose change would push one such file past ~400 lines, or route
  several components' styles into one file, must plan and perform the split, not grow the monolith.

### Skill requirement

Before implementing any code change, invoke `/<skill-name> <task>` to PLAN, then
`/<skill-name> execute <roadmap-file>` to EXECUTE one phase, then
`/<skill-name> verify <roadmap-file>` to VERIFY it. Never edit project files: the user
makes every code change by hand from the instructions.
```

Do not add sections, examples, or project-specific customization to the template beyond the
`<skill-name>` substitution — a longer or reworded file is harder for a future session to follow
reliably than this fixed, already-tested wording.

## Merge behavior

**SETUP does not write the file — the user does**, like every other project-file change in this
skill. Read `<target-dir>/CLAUDE.md` (read-only) to decide which of the cases below applies, then
print a precise instruction for it: the path, where in the file (a quoted anchor line), and the
full block to paste.

1. If it already contains a `## Mandatory Plan/Execute Workflow` section (from a prior SETUP run, or
   one that clearly matches this same block under a different skill name), tell the user to replace only that section
   in place — from its `##` heading up to (not including) the next `##`-or-shallower heading or end
   of file — leaving every other section untouched. Say what it replaces, and note the old vs.
   new `<skill-name>` if it changed.
2. Otherwise, if the file exists but has no such section, tell the user to append the template as a new section at the
   end of the file (preceded by one blank line), leaving all existing content untouched and in
   place. The template's own `# Project Development Workflow` heading is then a second top-level
   heading in the file, which is fine — do not demote it or merge it into an existing top-level
   heading.
3. If the file does not exist, tell the user to create it with the template as its entire content.

Never write any file yourself — not this `CLAUDE.md`, not any other.

## Output

Report, in one short summary: the resolved target path, which case applies (create / append /
replace-section), and the `<skill-name>` written into it. SETUP mode's only deliverable is that one
file.
