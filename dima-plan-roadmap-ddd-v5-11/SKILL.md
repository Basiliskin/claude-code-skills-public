---
name: dima-plan-roadmap-ddd-v5-11
description: Turn a free-text task into a quality-gated, phased roadmap whose phases follow DDD boundaries where the task has a domain, grounded in a real look at the repo — then drive that roadmap forward one phase at a time. A task too large for one roadmap runs as a chain of Planning Horizons backed by small project-memory files. Modes, each triggered by its own first token after the skill name (or by the phrasings below) — PLAN (default; "build a roadmap for", "plan this task into phases", "plan this along DDD boundaries"); "plan --like <horizon>" plans a horizon that repeats a finished one's shape, cheaply; "execute" ("run the next phase", "continue the roadmap") implements one planned phase, runs the repo gates and the rubric grade, and stops; "verify" ("verify the next phase", "grade the implemented phase") gates and grades a phase left awaiting verification; "replan" ("the plan is wrong, fix it", "this phase's contract doesn't match the repo") repairs the current horizon in place; "review" ("is this plan realistic", "sanity-check this roadmap") is a read-only check that a roadmap is grounded in the real repo; "map" ("show the whole roadmap", "where are we and what's next"); "retire" ("these horizons are no longer relevant"); "revise-vision" ("the vision is stale", "the project changed direction"); "compress" ("the roadmap history is bloated"); "retro" ("run a retrospective", "what keeps going wrong", "what issues repeat across horizons") studies every past horizon for repeated issues and their resolutions and suggests deterministic rules/hooks to prevent them; "measure" ("what is this skill costing", "is it cost effective") reports token cost per mode and per horizon beside what the quality checks caught; "setup" ("make plan/execute mandatory for this repo"). Every plan and every implemented phase also gets a candid review (right problem? simplest? reliable at full size? fits the repo?) whose Rethink verdict stops for the user. Successor to dima-plan-roadmap-ddd-v5-10 — adds a pre-horizon prerequisite + contradiction check and grilling-style confirmation of every assumption so horizons stop nesting; v5-10 summary: same roadmap and ledger file formats, at lower cost: "plan --like <horizon>" plans a repeat-pattern horizon from a finished one in a single call, execute now runs the gates and the grade in the same session by default, and execute/verify read only the current horizon's project memory. Not for reviewing an existing code change or diff (use /dima-review-pipeline — review mode here reviews a *plan*, not code), auditing code against principles (use arch-principles-audit), or cross-repo migrations (use migrate-external-pipeline).
---
# dima-plan-roadmap-ddd-v5-11 — grounded DDD/YAGNI roadmap pipeline, plan + execute, horizon-based

Successor to `dima-plan-roadmap-ddd-v5-10`. v5-11 adds an alignment and prerequisite layer to PLAN (see "Alignment gate" below) so horizons stop nesting mid-execution. Every planning and execution *decision* is unchanged from
v5-8 (and from v4 before it): same domain-shape classification, same Discovery stage, same mechanical dependency/layer checks,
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
- **v5.5 / v5.9** — EXECUTE handles exactly one phase per invocation; the gate-and-grade tail
  (Stage V) was a separate user-run **VERIFY mode** until v5.15 made it run inline by default. `--all` is the only thing that lifts the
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
- **v5.12 (folder `v5-8`).** The same planning and execution decisions at roughly half the token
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
- **v5.13 (folder `v5-9`).** That skill folder is named `v5-9`; its internal revision is 5.13,
  and every version number in these files refers to the internal revision. Adds **RETRO mode**: a
  look back across every horizon's ledger and memory for issues that *repeated*, how each was
  resolved, and a deterministic guard (hook, lint rule, gate, or binding planning rule) for each.
  It suggests and installs nothing. To give it complete evidence, EXECUTE / VERIFY / REPLAN now
  append a `PhaseFailure` to the ledger row for every red gate, failing grade, and block — an
  optional, append-only field; no planning or grading decision changed.
- **v5.14 (still folder `v5-9`).** PLAN now plans **under the repo's guards**. A new mechanical
  Step 0.5 inventories the hooks, lint boundary rules, CI gates and written rules the repo already
  enforces (`repoGuards`); Discovery, Stage 3, Stage 4 and the gate all receive it; a phase that
  touches a guarded path says how it complies (`guardNotes`); a mechanical guard check and a new
  `respects-repo-guards` rubric dimension catch a phase the repo would refuse. No extra Agent call.

- **v5.15 — this skill (folder `v5-10`).** Cost changes measured against 174 real sessions; the
  `Roadmap` and `ExecutionLedger` file formats are **frozen** — a horizon planned by `v5-9` runs here
  unchanged, and a horizon planned here is readable by `v5-9`.
  - **`plan --like <horizon>` — the template path** (`modes/plan-template.md`). A horizon that
    repeats the shape of a finished one is planned from that horizon's roadmap in **one** Agent call:
    no Discovery, no rubric invention, no critic/healer. One phase per tool or feature, 3–4 per
    horizon. Explicit only, never inferred.
  - **Small slices are not split by layer** on the normal path either (Decomposition checklist):
    typically three phases for the first feature of a new kind, not five.
  - **EXECUTE runs the gates and the grade in the same session by default.** The grader is still a
    fresh subagent that never saw the implementation session. `--implement-only` restores the old
    stop at `awaiting-verification`; VERIFY mode is unchanged for those phases.
  - **No paperwork rubric dimensions.** Stage 4 no longer invents a dimension about how a
    project-memory file is worded; evidence a phase must leave is stated as a command-checkable file.
  - **MEASURE mode** (`scripts/measure.py`): cost per mode and per horizon from the session
    transcripts, beside first-pass rate and failure counts from the ledgers. No Agent call.
  - **EXECUTE / VERIFY read only the current horizon's memory lines**, with `grep`, and never run
    compaction — that stays PLAN's job, once per horizon.
- **v5.18 (folder `v5-11`) — smaller starting context on long projects.** Formats still frozen.
  - **PLAN reads memory through a helper.** `scripts/memory.py compact` tidies the memory files
    without opening them; one helper call (`prompts/memory-brief.md`) reads them all, inventories the
    repo's guards, maps the code, and returns a `MemoryBrief`. Every decision stays binding; the
    orchestrator gets the ones that touch the task verbatim and `grep`s for anything else.
  - **Stage V runs in a helper.** The gates and the grade run in one `general-purpose` call
    (`prompts/verify-phase.md`); the orchestrator reads only its `VerifyResult`, still fixes red
    gates itself, and still never grades its own work. EXECUTE reads `modes/stage-v.md`, not
    `modes/verify.md`.
  - **Schema split.** Memory conventions moved to `schemas/memory.md`; Stage 1/1.5/2 envelopes to
    `schemas/planning.md`. `schemas/execution.md` is what a phase run needs.
- **v5.19 (folder `v5-11`) — PLAN loads its stages one at a time.** `modes/plan.md` now covers only
  Step -1 to Step 0.7, path choice and orchestration; `plan-decompose.md` (Stages 1–3.5),
  `plan-gate.md` (Stage 4, assembly, Stage 5) and `plan-output.md` are read when their stage is next.
  Schema sections, the rubric minScore table and the memory write table move to the stage that uses
  them. Same rules, same call budget.
- **v5.20 (folder `v5-11`) — PLAN checks its claims against the repo; ledgers are checked.** From a
  RETRO of a 61-horizon project. The Stage 4 helper reads the code: rubric lines about existing
  behaviour cite a file:line a script confirms; files that use what a phase changes
  (`scripts/plancheck.py candidates`) are added or ruled out; values crossing layers are traced.
  Folder/file-size limits read from the repo's hooks are counted (`plancheck.py limits`). Questions
  open 3+ horizons are asked at Step 0. A live run nobody has proved is a Stage 1.6 prerequisite.
  Every ledger write runs `phase.py --check-ledger`. Formats frozen; same call budget.
- **v5.21 (folder `v5-11`) — candid review.** The critic checks a plan's form and the grade checks
  code against the plan's own rubric, so neither could fail a plan headed the wrong way (boky: a
  Mongo document hit 16 MB after a long full run, a risk one project had already written down). Every
  plan and every phase now also gets a **candid review** against a fixed standard
  ([candid.md](candid.md)): right problem, simplest that works, reliable (a required **size check**
  with real numbers), fits the repo. Verdict Go / Rethink plus a biggest worry, always. **Rethink
  stops for the user** (change / go ahead with a recorded reason / drop). It rides on existing calls
  (Stage 3.4, `--like`, REPLAN's delta, the Stage V helper) — the lite path gains one call. A
  repo-wide `docs/roadmaps/LESSONS.md`, added to only with the user's yes, is read by every review.
  Formats stay compatible: new optional `candidReview` ledger field, `rethink` failure kind.

`CHANGELOG.md` holds the full rationale and the audit evidence for every one of these — consult it
only when a specific rule's *why* is unclear; it is never required to run a mode.

## How this skill is laid out

**This file (SKILL.md) is always loaded**, and it is deliberately small: mode dispatch and nothing
else. Each mode's procedure lives under `modes/`, and the conventions several modes share live in
[conventions.md](conventions.md) (`§ S1` project memory, `§ S2` roadmap+ledger, `§ S3` subagent calls,
`§ S4` readability, `§ Honesty`).

**Once you have resolved the mode from the dispatch table below, read `modes/<mode>.md` and follow
it**, plus the conventions listed in that mode's row — **only those**. Five of the eleven modes need little
or none of them, and loading all of them on a COMPRESS run is pure waste.

| Mode | Read | Conventions to read | Also read before starting |
|---|---|---|---|
| **PLAN `--like`** (template path) | `modes/plan-template.md` — **not** `modes/plan.md` | § S1, § S4, § Honesty | the `PhaseSkeleton` / `RubricDimension` / `Roadmap` shapes in [schemas/execution.md](schemas/execution.md) and [schemas/memory.md](schemas/memory.md), and `prompts/template-horizon.md` at the moment of its call — **nothing else**. Not `principles.md`, not `schemas/planning.md`, not `rubric.md`, not `prompts.md`. One Agent call. |
| **PLAN** | `modes/plan.md`, then `modes/plan-decompose.md` → `modes/plan-gate.md` → `modes/plan-output.md`, **each only when its stage is next** (the table at the end of `plan.md`) | § S1, § S3, § S4, § Honesty | at the start **only**: [prompts/README.md](prompts/README.md) (placeholder rules), the "Scratch file naming" and `MemoryBrief` sections of [schemas/planning.md](schemas/planning.md), the `RepoGuard` section of [schemas/execution.md](schemas/execution.md), and the "Horizon-sizing checklist" section of [principles.md](principles.md). Every later schema section, the [rubric.md](rubric.md) minScore table and the [schemas/memory.md](schemas/memory.md) write table are named at the top of the stage file that needs them — read them there, not up front. Each stage's prompt file from [prompts.md](prompts.md) only when that stage runs. Never the rest of `principles.md` or the rubric dimension bodies — the helpers read those from disk. Memory arrives as the `MemoryBrief` (§ S1 "Brief read"; `prompts/memory-brief.md` is passed by path, never read by the orchestrator) |
| **EXECUTE** | `modes/execute.md` | § S1, § S2, § Honesty | the roadmap and ledger through `scripts/phase.py` only (§ S2 "Scoped roadmap read"), [schemas/execution.md](schemas/execution.md) and the "Execution checklist" in [principles/execution.md](principles/execution.md) — **those two files only**. Not `schemas/planning.md`, not `principles.md`, nothing under `prompts/`, not `rubric.md`. By default EXECUTE continues into Stage V in the same turn — then also read `modes/stage-v.md` (not `modes/verify.md`) and the "Verification checklist"; under `--implement-only`, read neither. The gates and grade run in a helper (`prompts/verify-phase.md`, passed by path, never read by the orchestrator). Memory per § S1 "Scoped read". |
| **VERIFY** | `modes/verify.md`, then `modes/stage-v.md` | § S1, § S2, § Honesty | the roadmap and ledger through `scripts/phase.py` only (§ S2 "Scoped roadmap read"), [schemas/execution.md](schemas/execution.md) and the "Verification checklist" in [principles/execution.md](principles/execution.md) — **those two files only**. Not `schemas/planning.md`, not `principles.md`. The gate-and-grade helper reads `prompts/verify-phase.md` itself (passed by path); the orchestrator does not. Memory per § S1 "Scoped read". |
| **REPLAN** | `modes/replan.md` | § S1, § S2, § S3, § S4, § Honesty | [schemas/execution.md](schemas/execution.md) (roadmap/ledger/amendment shapes) and [schemas/memory.md](schemas/memory.md) (project memory) plus the `ReplanDelta` section of [schemas/planning.md](schemas/planning.md), [prompts/README.md](prompts/README.md) and the `replan-delta`, `discovery`, `invent-rubrics`, `roadmap-critic` files in `prompts/` (each at the moment of its call), and the "Decomposition checklist" section of [principles.md](principles.md) |
| **REVIEW** | `modes/review.md` | § S2, § S3, § Honesty | [schemas/planning.md](schemas/planning.md) (`RealityFinding` / `RoadmapReviewReport`, "Scratch file naming") and the `Roadmap` shape in [schemas/execution.md](schemas/execution.md), [rubric.md](rubric.md) (reused verbatim), [prompts/README.md](prompts/README.md) and `prompts/roadmap-reality-check.md` + `prompts/roadmap-critic.md`, and the "Review checklist" section of [principles.md](principles.md). REVIEW makes at most two Agent calls. |
| **MAP** | `modes/map.md` | § S1, § S3 | the `HorizonCandidate` / `HorizonMap` section of [schemas/planning.md](schemas/planning.md), plus [schemas/memory.md](schemas/memory.md) and the `Roadmap` / `ExecutionLedger` shapes in [schemas/execution.md](schemas/execution.md) (status read only), [prompts/README.md](prompts/README.md) and `prompts/horizon-map.md`, and the "Mapping checklist" section of [principles.md](principles.md). Not `rubric.md` — MAP grades nothing. MAP makes at most one Agent call, and none when there is no candidate tail. |
| **RETIRE** | `modes/retire.md` | § S1, § S3, § S4 | the `RetirementAssessment` section of [schemas/planning.md](schemas/planning.md), plus `ExecutionLedger` / `PhaseExecutionStatus` (eligibility read) in [schemas/execution.md](schemas/execution.md) and [schemas/memory.md](schemas/memory.md), [prompts/README.md](prompts/README.md) and `prompts/retirement-assessment.md`. Not `principles.md`, not `rubric.md` — RETIRE plans and grades nothing. At most one Agent call, and none when the user names the horizon numbers. |
| **REVISE-VISION** | `modes/revise-vision.md` | § S1, § S3, § S4 | the `VisionRevision` section of [schemas/planning.md](schemas/planning.md), plus [schemas/memory.md](schemas/memory.md) (`vision.md`'s shape and the write-ownership table), [prompts/README.md](prompts/README.md) and `prompts/vision-drift.md`. Not `principles.md`, not `rubric.md` — REVISE-VISION plans and grades nothing. At most one Agent call, and none when the user states the new goal and the evidence agrees. |
| **RETRO** | `modes/retro.md` | § S1 (project resolution only — no compaction), § S3, § S4, § Honesty | the `RetroEvent` / `RetroFindings` section of [schemas/planning.md](schemas/planning.md), plus [schemas/memory.md](schemas/memory.md) and the `PhaseExecutionStatus` / `PhaseFailure` / `PhaseAmendment` / `Override` / `PhaseGradeResult` shapes in [schemas/execution.md](schemas/execution.md) (read only), [prompts/README.md](prompts/README.md) and `prompts/retro-patterns.md`. Not `principles.md`, not `rubric.md` — RETRO plans and grades nothing. At most one Agent call, and none when there is too little history. The one mode that reads `archive/`. |
| **MEASURE** | `modes/measure.md` | none | nothing — MEASURE runs `scripts/measure.py` and makes no Agent call. Do not read transcripts, ledgers or any other skill file. |
| **SETUP** | `modes/setup.md` | none | nothing — SETUP runs no pipeline stage and makes no Agent call |
| **COMPRESS** | `modes/compress.md` | § S1 (the compaction passes only) | [schemas/memory.md](schemas/memory.md) — the file conventions, the 240-char cap, the compaction passes — **and nothing else**. COMPRESS runs no pipeline stage and makes no Agent call. |

## North-star gate (when the repo has `docs/north-star.md`)

That file is the user-owned source of truth for direction. It applies before and on top of every mode procedure:

- **PLAN, PLAN `--like`, REPLAN, MAP:** read `docs/north-star.md` first. Before decomposing, propose **2–3 ranked horizon options**, each with its lever, the metric it moves, its baseline and the expected change, plus the consequence fields of the Alignment gate (unblocks / blocks / rework risk / prerequisites) — shown as each option's `preview` card (conventions.md § S4), never packed into the label or description. The user picks one; never pick for them. Reject an option that relaxes a bar, or that is UI/infra/handover work without naming the lever horizon it unblocks. The written roadmap JSON carries a top-level `northStar` block exactly as the file's "Horizon declaration" section defines it.
- **EXECUTE, VERIFY:** a horizon is closed only when the status file records `northStar.result`, measured by a live run on the Reference Book, or `northStar.override` quoting the user's own words. Unit tests and rubric grades alone never close a horizon.
- **REVISE-VISION:** the vision must agree with `docs/north-star.md`. If it can't, propose an ADR to the user; never edit the north star.
- Never edit `docs/north-star.md`. A repo hook enforces the fields and the close rule.

## Alignment gate (v5-11 — PLAN, PLAN `--like`, REPLAN, EXECUTE)

Why it exists: horizons kept **nesting** — horizon N started, a missing prerequisite or a
contradiction surfaced mid-execution, and a new horizon had to be planned and finished first. Every
such surprise is something that could have been found *before* horizon N started. Rules:

1. **Final goal = `docs/north-star.md` metric + `vision.md` text.** Every horizon option and every
   scope-shaping decision is checked against both. When they disagree for a decision, ask the user.
2. **Consequences per horizon option.** Each of the 2–3 ranked options (north-star gate below, or
   Stage 1 when there is no north-star file) states: `unblocks` (later work it enables), `blocks`
   (later work it makes harder), `rework risk` (what may have to be undone later), `prerequisites`
   (what must already be true). An option whose prerequisites are unmet says so and names the
   smaller horizon that must come first.
3. **Prerequisite check before decomposing** (`modes/plan-decompose.md` Stage 1.6) and **contradiction check
   against project memory** (Step 0.7). Repo-answerable facts are verified, never asked; the rest
   become questions.
4. **Grill, don't guess.** Questions follow the grilling-simple format (§ "Grilling rounds" in
   `modes/plan.md`) within `conventions.md` § S4: ≤3 per round, each question "symptom → ask" in
   complete plain sentences (no code ids or internal step names), labels that directly answer it,
   recommended answer first. Decisions that change scope, phases, or alignment with the final
   goal are asked individually; everything else is shown as **one closing assumptions list** the
   user confirms. Nothing that shapes the plan is silently assumed.
5. **Mid-horizon surprises are user decisions** (`modes/execute.md` "Surprise fork"): present
   add-a-phase / new-horizon-first / work-around-and-record, recommend one, wait for confirmation,
   and record why the pre-horizon check missed it (`discoveries.md` line tagged `missed-prereq:`) so
   RETRO can tighten the check.
6. **File formats stay frozen.** Prerequisites travel as `discoveryFindings` with `area` prefixed
   `needs:`; answers and confirmed assumptions go in `analysis.assumptions` and `decisions.md`.

## Candid review (v5.21 — PLAN, PLAN `--like`, REPLAN, EXECUTE, VERIFY)

Passing the critic and the rubric grade proves the plan was followed, not that it was right. Every
plan (Stage 3.4, in `modes/plan-decompose.md`), every `--like` horizon, every REPLAN repair and every
graded phase (Stage V) also gets a `CandidReview` from the helper already making that call, judged
against [candid.md](candid.md). The orchestrator never reads `candid.md`; it reads the review.

- Show the verdict (**Go** / **Rethink**), the **biggest worry** and every **size check**, always.
- A failing size check makes it a Rethink, mechanically.
- **Rethink stops for the user**: change along `simplerPath` (recommended), go ahead with the
  user's reason appended to `decisions.md` as `rethink-overruled:`, or drop / replan that part.
  A code Rethink gets one redo per phase.
- `docs/roadmaps/LESSONS.md` is offered a line only at the moments `candid.md` names, and written
  only on the user's yes.

## Mode dispatch

| Mode | Trigger | Input |
|---|---|---|
| **PLAN** (default) | No roadmap-file argument, or the skill args are a bare task description | Free-text task, optional `acceptanceCriteria` |
| **PLAN `--like`** | PLAN args containing a literal `--like <horizon>` (a horizon number, `horizon-<NN>`, or a roadmap JSON path in the same project) | The reference horizon, plus optional free text naming the tools/features to add (without it, the items are proposed from the project's recorded backlog and confirmed at the preview). Never inferred from a task that merely resembles an earlier one — without the literal token, run ordinary PLAN and, if a finished horizon has the same shape, say in one line that `--like <NN>` would have been cheaper. |
| **EXECUTE** | The skill args start with `execute`, or otherwise name an existing roadmap JSON file (e.g. `execute docs/roadmaps/<project-slug>/horizons/horizon-01-foo-roadmap.json`, or a path is the first token) | Path to a `Roadmap` JSON file PLAN mode already wrote |
| **VERIFY** | The skill args start with `verify`, followed by a roadmap JSON path (or, in a follow-up conversation, no path — then the roadmap most recently executed or verified in this conversation) | Path to a `Roadmap` JSON file with a ledger that has at least one `awaiting-verification` (or `blocked`, for `--retry`) phase |
| **REPLAN** | The skill args start with `replan`, followed by a roadmap JSON path (or, in a follow-up conversation, no path — then the roadmap most recently executed in this conversation) | Path to a `Roadmap` JSON file with an existing ledger, plus free-text on what turned out to be wrong |
| **REVIEW** | The skill args start with `review`, followed by a roadmap JSON path (or, in a follow-up conversation, no path — then the roadmap most recently planned, read, or executed in this conversation) | Path to a `Roadmap` JSON file (PLAN-produced or hand-authored); a ledger is optional and not required |
| **MAP** | The skill args start with `map`, followed by a project slug or any path under `docs/roadmaps/<project-slug>/` (or, in a follow-up conversation, nothing — then the project whose memory or roadmap was most recently read in this conversation) | A project directory, plus optional free text stating the goal to prioritize toward. Read-only except for `MAP.md`. |
| **RETIRE** | The skill args start with `retire`, followed by a project slug or a path under `docs/roadmaps/<project-slug>/`, optionally then specific horizon numbers and/or `--dry-run` | A project directory, optional horizon numbers, optional free text on why they're stale. Only horizons with **zero `done` phases** are eligible; archives, never deletes; always requires explicit confirmation. |
| **REVISE-VISION** | The skill args start with `revise-vision`, followed by a project slug or a path under `docs/roadmaps/<project-slug>/` (or, in a follow-up conversation, nothing — then the project whose memory or roadmap was most recently read in this conversation) | A project directory, plus optional free text on what the goal has become. Requires an existing `vision.md`; never creates one. Writes only `vision.md`, `vision.rev<n>.md`, `state.md`, `decisions.md`, `blockers.md` — never a horizon. Always requires explicit confirmation. |
| **RETRO** | The skill args start with `retro`, followed by a project slug or any path under `docs/roadmaps/<project-slug>/` (or, in a follow-up conversation, nothing — then the project whose memory or roadmap was most recently read in this conversation), optionally `--since <N>` | A project directory with at least two executed horizons, plus optional free text on what the user suspects keeps going wrong. Read-only except for `RETRO.md` and — only on explicit confirmation — binding rules appended to `decisions.md`. Never installs a hook or edits config. |
| **MEASURE** | The skill args start with `measure`, optionally followed by a repo directory, `--since <date>`, `--prices …`, `--save` | A repo that has been planned/executed with this skill on this machine. Read-only unless `--save`. |
| **SETUP** | The skill args are `setup`, optionally followed by a target directory and/or `--skill-name <name>` | Optional target directory (defaults to the repo root); optional skill-name override |
| **COMPRESS** | The skill args start with `compress`, followed by a project slug or a path under `docs/roadmaps/<project-slug>/` (or, in a follow-up conversation, nothing — then the project whose memory was most recently read in this conversation) | A project directory, plus an optional `--by <pct>` (shrink the combined live memory by at least this much) or `--to <pct>` (shrink it to at most this fraction of its current size); default `--by 50` |

If the named file doesn't exist, or exists but fails `Roadmap` schema validation, stop and tell the
user to run PLAN mode first (or fix the path) — never guess at a roadmap shape. If the args are
ambiguous (e.g. a task description that happens to also look like a path), prefer PLAN unless the
string resolves to a real, readable file on disk. `execute` / `setup` / `replan` / `compress` / `verify` /
`review` / `map` / `retire` / `revise-vision` / `retro` / `measure` as the first token always means that mode — none is a valid
task-description or roadmap-path first token, so there is no ambiguity to resolve.

PLAN mode does not require the caller to say "this is a huge project" or "continue the project".
Whether this PLAN run is horizon 1 of a brand-new project or horizon N+1 of one already underway is
detected mechanically from whether that project's memory files already exist on disk (§ S1).

**Once the mode is resolved, read `modes/<mode>.md` now and follow it.**

---

**Shared conventions live in [conventions.md](conventions.md)** — read the sections your mode's row names, and no others.
