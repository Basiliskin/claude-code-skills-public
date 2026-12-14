---
name: dima-plan-roadmap-ddd-v5-8-manual
description: MANUAL variant of dima-plan-roadmap-ddd-v5-8 — the LLM never edits project files; the user makes every code change by hand, and the skill tells them exactly which file, where in it, and what code to write. Turn a free-text task into a quality-gated, phased roadmap whose phases follow DDD boundaries where the task has a domain, grounded in a real look at the repo — then drive that roadmap forward one phase at a time. A task too large for one roadmap runs as a chain of Planning Horizons backed by small project-memory files. Modes, each triggered by its own first token after the skill name (or by the phrasings below) — PLAN (default; "build a roadmap for", "plan this task into phases", "plan this along DDD boundaries"); "execute" ("run the next phase", "continue the roadmap", "tell me what to change next") writes a file/where/what change instruction for one planned phase for the user to apply, and stops; "verify" ("verify the next phase", "grade the implemented phase") checks the user's hand-made changes, runs the repo gates and rubric grade, and gives fix instructions if it fails; "replan" ("the plan is wrong, fix it", "this phase's contract doesn't match the repo") repairs the current horizon in place; "review" ("is this plan realistic", "sanity-check this roadmap") is a read-only check that a roadmap is grounded in the real repo; "map" ("show the whole roadmap", "where are we and what's next"); "retire" ("these horizons are no longer relevant"); "revise-vision" ("the vision is stale", "the project changed direction"); "compress" ("the roadmap history is bloated"); "setup" ("make plan/execute mandatory for this repo"). Use dima-plan-roadmap-ddd-v5-8 instead when the LLM should write the code itself. Not for reviewing an existing code change or diff (use /dima-review-pipeline — review mode here reviews a *plan*, not code), auditing code against principles (use arch-principles-audit), or cross-repo migrations (use migrate-external-pipeline).
---
# dima-plan-roadmap-ddd-v5-8-manual — grounded DDD/YAGNI roadmap pipeline, plan + instruct, horizon-based

> **The one rule that makes this skill different from `dima-plan-roadmap-ddd-v5-8`: the LLM never
> edits, creates, deletes, or renames a project file, and never runs a state-changing command
> (install, migration, codegen, `git` write).** Every code change is made by the user by hand. EXECUTE
> and VERIFY produce precise instructions — **file**, **where** (a verbatim anchor line), **what**
> (complete code), **why** — and stop. The only files the LLM writes are this skill's own bookkeeping
> under `docs/roadmaps/` (roadmaps, ledgers, instruction files, project memory). SETUP prints its
> `CLAUDE.md` block for the user to paste. `--all` and `--and-verify` are not supported for EXECUTE:
> every phase waits on the user's hands.
>
>
> **Interactive delivery — one file per turn, then wait.** Whenever this skill gives the user code
> changes to apply (an EXECUTE instruction, a VERIFY fix instruction, or an answer outside the
> pipeline such as a review or design), it never prints them all in one response. Instead:
> 1. First, a short **overview**: findings or rationale in a few lines, then the ordered list of
>    files that will change (path + *new*/*edit*/*delete* + one-line purpose). No code yet.
> 2. Then **one file at a time**, headed `File <k>/<n>: <path>`, with:
>    - **Why**: the reason this file changes, in plain language.
>    - **What**: every step for that file (where + complete code, in the EXECUTE step 3 format).
>    - Any **command** this file needs (install, tsconfig flag, etc.).
> 3. After each file, **end the turn**. The file block is the whole final message, printed as
>    plain text. Its last lines are:
>    **Do this:** <exact action, e.g. "Create `src/x.ts` and paste the block above" or "In
>    `src/y.ts`, replace lines 20–31 with the block above">
>    **Then reply** `next` for file <k+1>/<n> (`<next path>`), ask a question or request a change
>    about this file, or `stop`.
>    **Do NOT use AskUserQuestion** (or any other tool call) in the file-delivery turn. The terminal
>    collapses text that sits next to a tool call into a one-line summary, and the code disappears.
>    Make no tool calls while delivering a file; read everything you need in earlier turns.
> - Show the next file only after the user replies `next` (or "continue", "ok", "done").
> - On a question or change request, answer in one or two lines, then **print the full file block
>   again** (updated if changed) with its **Do this:** and **Then reply** lines. Never answer with
>   a prose summary that leaves the code out.
> - Never describe what you "will create". Show the code itself.
> 4. After the last file, print the closing notes (pre-run cleanup, deletions, "Check it yourself"
>    commands, the verify hand-off).
>
> The full instruction is still written to the instructions `.md` file up front, so the ledger and
> VERIFY behave as before. Only the chat delivery is paced.
>
> Planning (PLAN, REPLAN, REVIEW, MAP, RETIRE, REVISE-VISION, COMPRESS) is identical to the parent
> skill. The version history below and `CHANGELOG.md` live with the parent at
> `../dima-plan-roadmap-ddd-v5-8/`.


Successor to `dima-plan-roadmap-ddd-v5-7`. Every planning and execution *decision* is unchanged from
v5-7 (and from v4 before it): same domain-shape classification, same Discovery stage, same mechanical dependency/layer checks,
same blocker-only adversarial verification, same critic/healer gate, same EXECUTE port loop, same
file-backed handoff, same phase cap. What the v5 line adds is a layer *around* that pipeline for tasks
too large to plan in one pass, plus a set of narrower modes. In one paragraph:

- **v5** — one roadmap file is a bounded **Planning Horizon**, not "the roadmap". The project gets
  small append-only cross-horizon memory files (`vision.md`, `state.md`, `decisions.md`,
  `discoveries.md`, `blockers.md` under `docs/roadmaps/<project-slug>/`) that every later horizon's
  PLAN run reads first and EXECUTE writes to. A mid-horizon discovery that invalidates the plan stops
  execution with `REPLAN_REQUIRED` instead of being patched around.
- **v5.1 / v5.6** — a soft target of 3–5 phases per horizon (hard ceiling 7); project-memory entries
  are bounded and compacted; bookkeeping is never a phase; self-grading is forbidden.
- **v5.3** — Stage 3.4 Alignment Preview: a cheap user checkpoint before the expensive Stage 4/5 half.
- **v5.4** — every phase carries plain-language `rationale` / `filesAffected` / `changes` and a plain
  concrete-verb name; the `.md` twin is a 30-second summary plus a What/Why/Where/How/Verify plan.
- **v5.5 / v5.9** — EXECUTE implements exactly one phase then stops at `awaiting-verification`; the
  gate-and-grade tail is its own user-run **VERIFY mode**. `--all` is the only thing that lifts the
  one-phase budget and is never inferred.
- **v5.6 / v5.7** — a wrong phase *contract* is repaired by a phase amendment or a **REPLAN run**, not
  a whole new horizon; a planned-but-never-executed horizon is a REPLAN target, not a silent re-plan.
- **v5.8** — on-demand **COMPRESS mode** for memory bloat; EXECUTE minimizes comments; PLAN plans a
  maintainable directory for stylesheet/asset files.
- **v5.10** — read-only **REVIEW mode**: is an already-written roadmap grounded in the real repo, and
  does it hold up to the same quality bar a freshly-planned one passes.
- **v5.11** — `vision.md` gets a lifecycle: PLAN's Step -1 reports whether it still matches what the
  horizons are actually pursuing, and **REVISE-VISION mode** is the one sanctioned way to change it —
  evidence-based, confirmed by the user, preserving the previous text as `vision.rev<n>.md`.
- **v5.12 — this skill (`v5-8`).** The skill folder is named `v5-8`; its internal revision is 5.12,
  and every version number in these files refers to the internal revision. The same planning and execution decisions at roughly half the token
  cost. On the **EXECUTE/VERIFY** side, which makes almost no Agent calls and pays instead for what it
  re-reads once per phase: `schemas.md` and the execution checklists were split so those modes stop
  loading ~24KB of planning-only reference they can never reach; gate output is read only when a gate
  fails; the grading payload is bounded instead of being an unbounded diff; the `healerHint` re-grade
  covers only the failing dimensions; and the all-10s re-grade call is gone, replaced by the
  mechanical 10→9 demotion that already existed. On the **PLAN** side: Stage 4
  invents every phase's rubric in **one** call instead of one per phase; the Stage 5 gate runs **one**
  iteration; blockers are screened against the critic's own quoted evidence instead of an Agent call
  each; the post-Stage-3 checks are fixed by a small **patch call** instead of a full re-decomposition;
  Stage 2 is skipped whenever Discovery ran; and the shared conventions moved to `conventions.md` so a
  mode that doesn't need them doesn't load them. Nothing about *what* is planned changed — the domain
  classification, Discovery, mechanical dependency/layer checks, phase cap, and honesty standard are
  untouched.

`CHANGELOG.md` holds the full rationale and the audit evidence for every one of these — consult it
only when a specific rule's *why* is unclear; it is never required to run a mode.

## How this skill is laid out

**This file (SKILL.md) is always loaded**, and it is deliberately small: mode dispatch and nothing
else. Each mode's procedure lives under `modes/`, and the conventions several modes share live in
[conventions.md](conventions.md) (`§ S1` project memory, `§ S2` roadmap+ledger, `§ S3` subagent calls,
`§ S4` readability, `§ Honesty`).

**Once you have resolved the mode from the dispatch table below, read `modes/<mode>.md` and follow
it**, plus the conventions listed in that mode's row — **only those**. Five of the ten modes need no
conventions at all, and loading all of them on a COMPRESS run is pure waste.

| Mode | Read | Conventions to read | Also read before starting |
|---|---|---|---|
| **PLAN** | `modes/plan.md` | § S1, § S3, § S4, § Honesty | [principles.md](principles.md) (DDD/YAGNI + Horizon-sizing checklists), [prompts/README.md](prompts/README.md) (placeholder rules) — **and each stage's prompt file from [prompts.md](prompts.md) only when that stage runs**, not up front, [schemas/planning.md](schemas/planning.md) (stage output shapes, `PlanningBrief`, `PreviewConcerns`) **and** [schemas/execution.md](schemas/execution.md) (`Roadmap` / `PhaseSkeleton` / `RubricDimension` + project-memory conventions), [rubric.md](rubric.md) — **the "minScore table" section only**; the critic subagent reads the full rubric itself from disk, so the orchestrator never needs the dimension bodies |
| **EXECUTE** | `modes/execute.md` | § S1, § S2, § Honesty | [schemas/execution.md](schemas/execution.md) and the "Execution checklist" in [principles/execution.md](principles/execution.md) — **those two files only**. Not `schemas/planning.md`, not `principles.md`, nothing under `prompts/`, not `rubric.md`. EXECUTE never grades and never edits project files — it writes a change instruction and stops at `awaiting-verification`. |
| **VERIFY** | `modes/verify.md` | § S1, § S2, § Honesty | [schemas/execution.md](schemas/execution.md) and the "Verification checklist" in [principles/execution.md](principles/execution.md) — **those two files only**. Not `schemas/planning.md`, not `principles.md`. No `prompts/` template (the grading call reuses the rubric embedded in the roadmap). |
| **REPLAN** | `modes/replan.md` | § S1, § S2, § S3, § S4, § Honesty | [schemas/execution.md](schemas/execution.md) (roadmap/ledger/amendment shapes + project memory) plus the `ReplanDelta` section of [schemas/planning.md](schemas/planning.md), [prompts/README.md](prompts/README.md) and the `replan-delta`, `discovery`, `invent-rubrics`, `roadmap-critic` files in `prompts/` (each at the moment of its call), and the "Decomposition checklist" section of [principles.md](principles.md) |
| **REVIEW** | `modes/review.md` | § S2, § S3, § Honesty | [schemas/planning.md](schemas/planning.md) (`RealityFinding` / `RoadmapReviewReport`, "Scratch file naming") and the `Roadmap` shape in [schemas/execution.md](schemas/execution.md), [rubric.md](rubric.md) (reused verbatim), [prompts/README.md](prompts/README.md) and `prompts/roadmap-reality-check.md` + `prompts/roadmap-critic.md`, and the "Review checklist" section of [principles.md](principles.md). REVIEW makes at most two Agent calls. |
| **MAP** | `modes/map.md` | § S1, § S3 | the `HorizonCandidate` / `HorizonMap` section of [schemas/planning.md](schemas/planning.md), plus "Project memory files" and the `Roadmap` / `ExecutionLedger` shapes in [schemas/execution.md](schemas/execution.md) (status read only), [prompts/README.md](prompts/README.md) and `prompts/horizon-map.md`, and the "Mapping checklist" section of [principles.md](principles.md). Not `rubric.md` — MAP grades nothing. MAP makes at most one Agent call, and none when there is no candidate tail. |
| **RETIRE** | `modes/retire.md` | § S1, § S3, § S4 | the `RetirementAssessment` section of [schemas/planning.md](schemas/planning.md), plus `ExecutionLedger` / `PhaseExecutionStatus` (eligibility read) and "Project memory files" in [schemas/execution.md](schemas/execution.md), [prompts/README.md](prompts/README.md) and `prompts/retirement-assessment.md`. Not `principles.md`, not `rubric.md` — RETIRE plans and grades nothing. At most one Agent call, and none when the user names the horizon numbers. |
| **REVISE-VISION** | `modes/revise-vision.md` | § S1, § S3, § S4 | the `VisionRevision` section of [schemas/planning.md](schemas/planning.md), plus "Project memory files" in [schemas/execution.md](schemas/execution.md) (`vision.md`'s shape and the write-ownership table), [prompts/README.md](prompts/README.md) and `prompts/vision-drift.md`. Not `principles.md`, not `rubric.md` — REVISE-VISION plans and grades nothing. At most one Agent call, and none when the user states the new goal and the evidence agrees. |
| **SETUP** | `modes/setup.md` | none | nothing — SETUP runs no pipeline stage and makes no Agent call |
| **COMPRESS** | `modes/compress.md` | § S1 (the compaction passes only) | the "Project memory files" section of [schemas/execution.md](schemas/execution.md) — the file conventions, the 240-char cap, the compaction passes — **and nothing else from it**. COMPRESS runs no pipeline stage and makes no Agent call. |

## Mode dispatch

| Mode | Trigger | Input |
|---|---|---|
| **PLAN** (default) | No roadmap-file argument, or the skill args are a bare task description | Free-text task, optional `acceptanceCriteria` |
| **EXECUTE** | The skill args start with `execute`, or otherwise name an existing roadmap JSON file (e.g. `execute docs/roadmaps/<project-slug>/horizons/horizon-01-foo-roadmap.json`, or a path is the first token) | Path to a `Roadmap` JSON file PLAN mode already wrote |
| **VERIFY** | The skill args start with `verify`, followed by a roadmap JSON path (or, in a follow-up conversation, no path — then the roadmap most recently executed or verified in this conversation) | Path to a `Roadmap` JSON file with a ledger that has at least one `awaiting-verification` (or `blocked`, for `--retry`) phase |
| **REPLAN** | The skill args start with `replan`, followed by a roadmap JSON path (or, in a follow-up conversation, no path — then the roadmap most recently executed in this conversation) | Path to a `Roadmap` JSON file with an existing ledger, plus free-text on what turned out to be wrong |
| **REVIEW** | The skill args start with `review`, followed by a roadmap JSON path (or, in a follow-up conversation, no path — then the roadmap most recently planned, read, or executed in this conversation) | Path to a `Roadmap` JSON file (PLAN-produced or hand-authored); a ledger is optional and not required |
| **MAP** | The skill args start with `map`, followed by a project slug or any path under `docs/roadmaps/<project-slug>/` (or, in a follow-up conversation, nothing — then the project whose memory or roadmap was most recently read in this conversation) | A project directory, plus optional free text stating the goal to prioritize toward. Read-only except for `MAP.md`. |
| **RETIRE** | The skill args start with `retire`, followed by a project slug or a path under `docs/roadmaps/<project-slug>/`, optionally then specific horizon numbers and/or `--dry-run` | A project directory, optional horizon numbers, optional free text on why they're stale. Only horizons with **zero `done` phases** are eligible; archives, never deletes; always requires explicit confirmation. |
| **REVISE-VISION** | The skill args start with `revise-vision`, followed by a project slug or a path under `docs/roadmaps/<project-slug>/` (or, in a follow-up conversation, nothing — then the project whose memory or roadmap was most recently read in this conversation) | A project directory, plus optional free text on what the goal has become. Requires an existing `vision.md`; never creates one. Writes only `vision.md`, `vision.rev<n>.md`, `state.md`, `decisions.md`, `blockers.md` — never a horizon. Always requires explicit confirmation. |
| **SETUP** | The skill args are `setup`, optionally followed by a target directory and/or `--skill-name <name>` | Optional target directory (defaults to the repo root); optional skill-name override |
| **COMPRESS** | The skill args start with `compress`, followed by a project slug or a path under `docs/roadmaps/<project-slug>/` (or, in a follow-up conversation, nothing — then the project whose memory was most recently read in this conversation) | A project directory, plus an optional `--by <pct>` (shrink the combined live memory by at least this much) or `--to <pct>` (shrink it to at most this fraction of its current size); default `--by 50` |

If the named file doesn't exist, or exists but fails `Roadmap` schema validation, stop and tell the
user to run PLAN mode first (or fix the path) — never guess at a roadmap shape. If the args are
ambiguous (e.g. a task description that happens to also look like a path), prefer PLAN unless the
string resolves to a real, readable file on disk. `execute` / `setup` / `replan` / `compress` / `verify` /
`review` / `map` / `retire` / `revise-vision` as the first token always means that mode — none is a valid
task-description or roadmap-path first token, so there is no ambiguity to resolve.

PLAN mode does not require the caller to say "this is a huge project" or "continue the project".
Whether this PLAN run is horizon 1 of a brand-new project or horizon N+1 of one already underway is
detected mechanically from whether that project's memory files already exist on disk (§ S1).

**Once the mode is resolved, read `modes/<mode>.md` now and follow it.**

---

**Shared conventions live in [conventions.md](conventions.md)** — read the sections your mode's row names, and no others.
