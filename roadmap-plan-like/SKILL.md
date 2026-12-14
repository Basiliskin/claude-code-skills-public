---
name: roadmap-plan-like
description: Plan a horizon that repeats the shape of a finished one (dima-plan-roadmap-ddd-v5-11 plan --like, the template path) on Sonnet at medium effort. Args: optionally the finished horizon to copy (number, horizon-NN, or roadmap JSON path; default is the newest finished one), then, optionally, the tools or features to add (omit them and it proposes the next ones from the project's own records).
argument-hint: "[finished horizon to copy] [tools or features to add]"
model: sonnet
effort: medium
disable-model-invocation: true
---
# roadmap-plan-like — v5-11 template PLAN path, model and effort pinned

Run **PLAN mode's template path**: the first token of `$ARGUMENTS` is the reference horizon — the
**finished** horizon to copy, not the number of the one being planned (the value of `--like`; when
it is missing, or is the next horizon's own number, `modes/plan-template.md` Step 1 falls back to
the newest finished horizon), and the rest is the task text naming the items to build. The rest may be empty: then
`modes/plan-template.md` Step 1 proposes the items from the project's records. If the first token is
itself `--like`, the reference is the token after it.

Args: `$ARGUMENTS`

The procedure lives in the `dima-plan-roadmap-ddd-v5-11` skill folder: `~/.claude/skills/dima-plan-roadmap-ddd-v5-11/`
(called `<base>` below). **Do not read `<base>/SKILL.md`** beyond the two gate sections named at the end — this wrapper replaces its mode
dispatch, and the list below is everything this mode needs. Paths inside those files that start
with `../` are relative to `<base>/modes/`. Where they say `/dima-plan-roadmap-ddd-v5-11 <mode>`,
that command still works; this wrapper is the same procedure with the model and effort pinned.

The model and effort set by this wrapper apply only to the turn that invokes it. Start it in a fresh
session (`/clear` first) that is already on Sonnet, so a follow-up message does not switch models.

Read, in this order, and nothing else from the skill folder:

1. `<base>/modes/plan-template.md` — follow it.
2. `<base>/conventions.md` — only **§ S1** (project slug resolution; not the bounded read, not
   compaction), **§ S4**, **§ Honesty**.
3. `<base>/schemas/execution.md` — the `PhaseSkeleton`, `RubricDimension`, `RoadmapPhase`,
   `Roadmap` and `RepoGuard` sections; `<base>/schemas/planning.md` — only the `TaskAnalysis` and
   `DiscoveryFinding` sections; and `<base>/schemas/memory.md`.
4. `<base>/prompts/template-horizon.md` — when making the one Agent call.

Also read, from `<base>/SKILL.md`, only the sections **"North-star gate"** (when the repo has
`docs/north-star.md`) and **"Alignment gate"** — nothing else from that file.

If the template does not fit, stop and report it; ordinary planning is
`/dima-plan-roadmap-ddd-v5-11 <task>`, run on the stronger model.
