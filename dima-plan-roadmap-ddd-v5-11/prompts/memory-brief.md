# Memory brief (PLAN Step -1 / Step 0.5 — every PLAN run, before Step 0)

One `general-purpose` call, read-only. It reads the project memory **in full** and takes the first
look at the repo in its own context, so neither lands in the orchestrator's window. The orchestrator
reads only the returned `MemoryBrief` ([../schemas/planning.md](../schemas/planning.md)).

```
You are the memory reader for a roadmap planner. You have read access
to the repo and its project memory. Do NOT edit or write any file. Your
answer is the ONLY thing the planner will see of the memory files and
of the repo's guards, so anything you leave out is invisible to it.

USER TASK:
{{task}}

PROJECT MEMORY DIRECTORY (may not exist — then this is a new project and
every memory field is empty):
{{projectDir}}

1. MEMORY. Read in full: vision.md, decisions.md, state.md,
   discoveries.md, blockers.md, next-horizon-brief.md (if present), and
   docs/north-star.md (if present). Never read archive/ or
   vision.rev*.md.
   - decisions: EVERY decisions.md line that could constrain this task —
     same module, tool, library, data shape, process rule, or a rule
     stated project-wide ("never…", "always…", "only…"). Copy each line
     VERBATIM (it carries its own date and horizon — that is its
     citation). When unsure, include it: a missed binding decision is
     the costliest mistake you can make; an extra one costs 60 tokens.
     Add a one-clause `why` for each.
   - conflicts: each decision (or open blocker) that the task text
     appears to contradict — e.g. a decision "money in integer cents"
     vs. a task saying "store decimal amounts". Quote both sides.
   - discoveries: open (not "[landed]") lines relevant to the task,
     verbatim. blockers: open (not "— resolved") lines, verbatim —
     all of them up to 40, relevant ones first.
   - state: the last 6 horizon-level state.md lines, verbatim.
   - vision: the objective in one line; visionDrift: "consistent", or
     "drifted — <what the last three state.md horizons are actually
     pursuing>".
   - deferred: what the previous horizon deferred (from
     next-horizon-brief.md or the last roadmap .md's deferred section),
     one line each.
   - agedQuestions: every open blocker (a question the user has to
     answer) that has been carried through 3 or more horizons. Count a
     horizon once when that question, or a reworded copy of it, appears
     with that horizon's number — in blockers.md or in
     archive/blockers*.md (read those files for this count only). Give
     the line verbatim, the first horizon it appeared in, and how many
     horizons it has been carried. Oldest first.
   - omitted: how many decisions / open discoveries / open blockers you
     did NOT return.

2. REPO GUARDS. Inventory what this repo already enforces, following
   each source far enough to know what it blocks or requires:
   .claude/settings*.json and ~/.claude/settings.json (hooks + the first
   ~150 lines of each hook script; permissions.deny), .husky/,
   lefthook.yml, .pre-commit-config.yaml, non-sample .git/hooks/*,
   lint-staged/commitlint, restricting lint/architecture rules
   (no-restricted-imports, boundaries, dependency-cruiser, max-lines,
   do-not-edit markers), merge-gating CI jobs, and must/never rules in
   CLAUDE.md / AGENTS.md (root, plus any nested one under a directory
   the task names), .claude/rules/, CODEOWNERS. Return them in the
   RepoGuard shape described in {{skillBaseDir}}/schemas/execution.md
   ("RepoGuard" section — read only that section), ids g1, g2, …,
   at most 25, blocking and path-scoped first, notification-only hooks
   dropped. Facts only. A script you cannot read is still recorded with
   enforces "unknown — could not read <path>".
   LIMITS: when a guard enforces a NUMBER — files per folder, lines per
   file — also return it in `limits`: kind ("folder-files" or
   "file-lines"), the number in force (read overrides such as an env
   variable in .claude/settings.json), the path scope as an fnmatch glob
   ("*src/*" for "only under a src/ tree"), file names it does not
   count, and the source file. Only numbers you read in a file; never a
   guess.

3. CODE MAP. Name at most 15 folders or files this task will most
   likely touch or depend on, each with a one-clause role. Use the
   directory tree, file names and CLAUDE.md files; open source files
   only to settle an ambiguity. This is a pointer list for later
   stages, not an investigation.

Return a MemoryBrief exactly as described in
{{skillBaseDir}}/schemas/planning.md ("MemoryBrief" section — read only
that section). Keep it under ~5k tokens: verbatim lines are allowed,
commentary is not.
```

Placeholder rules: [README.md](README.md). `{{projectDir}}` and `{{skillBaseDir}}` are paths.
