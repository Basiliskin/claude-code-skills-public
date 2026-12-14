# PLAN mode

Loaded from `SKILL.md`. Uses shared conventions from [../conventions.md](../conventions.md) — **§ S1** (project + memory), **§ S3** (subagent calls
+ scratch files), **§ S4** (readability), **§ Honesty**.

## Input

The task text comes from the skill args. Reject tasks longer than 8000 characters. Optionally accept
`acceptanceCriteria` — user- or spec-supplied acceptance bullets, if the caller has them. When
present, they are injected into Stage 1 and Stage 4 so invented rubrics do not override real ones.
Acceptance criteria are authoritative for *scope and expectations*, never for *silently dropping a
known security or correctness invariant* (skipping auth, skipping input validation, storing secrets in
plaintext, and the like). If a supplied criterion would require that, Stage 1 and Stage 4 must keep
the criterion but also surface the conflict — as a `risks[]` entry and as a flagged rubric dimension
respectively — rather than rubber-stamping it.

**Step -1 — resolve the project (mechanical, no LLM).** Resolve the project slug, check for
`docs/roadmaps/<project-slug>/vision.md`, and — if it exists — compact the project memory with
`scripts/memory.py compact`, all per **§ S1**. Then, **on every path (new project included)**, make
the **memory-brief call** (§ S1 "Brief read", `prompts/memory-brief.md`): one `general-purpose`
helper reads all memory files in full, inventories the repo's guards (Step 0.5) and maps the code
the task touches, and returns a `MemoryBrief`. Validate it, write it to
`docs/roadmaps/.tmp/<slug>/stage0-brief.json`, and copy its `repoGuards` to `stage0-guards.json`
and its `limits` to `stage0-limits.json`.
**From here on, "memory" in this file means the brief** — do not open `decisions.md`,
`discoveries.md`, `blockers.md`, `state.md` or `next-horizon-brief.md` whole in this run; use a
`grep -i -F '<term>'` on the one file when a stage needs a line the brief did not return.

- **`vision.md` exists → continuation horizon.** This PLAN run plans the *next* horizon of an
  already-underway project. Next horizon number =
  `1 + count of docs/roadmaps/<project-slug>/horizons/horizon-*-roadmap.json`. If
  `docs/roadmaps/<project-slug>/next-horizon-brief.md` exists (Stage 3.5 wrote it for this horizon),
  the helper has read it (its items come back as `deferred`) and Stage 1 gets its path — it is the
  most targeted input Stage 1 gets.

  **Stalled-horizon check.** Before planning horizon N+1, look at horizon N (and any earlier horizon
  not recorded `completed` in `state.md`). Three cases:
  - **No `.status.json` at all** — planned, never executed. **Do not plan the new horizon yet.** Ask
    the user, in one `AskUserQuestion` round (§ S4), whether to execute horizon N as planned, replan
    it with REPLAN mode's `revise-phases` against what's changed since, or supersede it. Only
    "supersede" proceeds to a new horizon.
  - **A ledger with `not-started` phases and no block** — execution stalled part-way. Same question,
    same three options; name the phases already `done` in the question so the user sees what they'd
    walk away from.
  - **A ledger with a `blocked` phase** — this is REPLAN mode's own case. Say so and stop.

  **Superseding is a recorded act.** When the user chooses to supersede, write one line to `state.md`
  — `<date> | horizon <N> | superseded | by horizon <N+1>: <one-line reason>` — and set every
  non-`done` ledger row's `status` to `superseded` with that reason in `notes` (creating the ledger
  first if there wasn't one).

  **Orphan and drift checks.** Three mechanical checks, one line of output each:
  - The only files that belong in the project directory are `vision.md`, any `vision.rev<n>.md`,
    `state.md`, `decisions.md`, `discoveries.md`, `blockers.md`, `next-horizon-brief.md`, plus
    `horizons/`, `archive/`, and a `MAP.md` if MAP mode wrote one.
    Anything else a session dropped there is reported once and offered a move to `archive/`. Do not
    read it as memory.
  - Every file in `horizons/` must match `horizon-<NN>-<slug>-roadmap.{json,md,status.json}` (or
    `.rev<n>.json`, which REPLAN writes). Anything else is invisible to the horizon-count glob —
    report it and ask whether to rename or move it before planning. Do not silently plan around it.
  - **Vision drift.** Take the brief's `visionDrift` verdict (the helper compared `vision.md`'s
    objective with the last three `state.md` horizon lines and `decisions.md`). Report `vision: consistent`, or `vision: drifted — <what the horizons are actually
    pursuing, one line>`. On `drifted`, say it once, name REVISE-VISION mode, and **continue
    planning**: the vision is authoritative until the user revises it, and a planning run is not the
    place to rewrite the goal. Never edit `vision.md` here, in this or any other stage.
  - The horizon slug is derived from `analysis.objective`, not today's task wording, and **must
    differ from the previous horizon's slug**. Two consecutive horizons sharing a slug means either a
    replan that should have been a REPLAN run, or two horizons doing the same work — say which you
    believe it is. If Stage 1 lands on the previous slug anyway, append the distinguishing verb from
    the objective.
- **`vision.md` doesn't exist → horizon 1 of a new project.** Proceed as an ordinary PLAN run; the
  project directory and its memory files get created once Stage 1 completes (see [plan-output.md](plan-output.md)).

**Continuation-horizon checklist — you must emit all six lines before Stage 1 runs; a missing line
means a check didn't run, and stop rather than proceed:**

1. `project: <slug>, continuing horizon <N>, brief: found|none`
2. the `scripts/memory.py compact` line (`memory: … live` or `memory clean (…)`), then
   `memory: brief — <d> decisions (<od> not returned), <b> open questions, <g> guards` (§ S1), and
   `old questions: <n> carried 3+ horizons, <k> asked`
3. `horizon <N-1>: <completed | stalled: no ledger | stalled: <k> not-started | blocked>` — and if
   not `completed`, the user's answer to the run/replan/supersede question
4. `layout: clean` or the orphan/loose-file findings
5. `slug: <this horizon's slug>` and that it differs from the previous horizon's
6. `vision: consistent` or `vision: drifted — <one line>`
7. `contradictions: <n> found, <n> resolved` (Step 0.7, may run after Step 0)

On a new project, instead state one line: project slug, new-project, no memory, `<g> guards` from the brief.

**Step 0 — scope it by grilling (v5-11).** Replaces v5-10's single capped round. Before Stage 1,
build a list of every open decision that would change the phase cut, the scope, or how this horizon
moves the final goal (north-star metric + `vision.md`). Typical topics — not a closed list:

| Topic | `header` (chip) | Ask when |
|---|---|---|
| Scope boundary — what is explicitly out of scope | `Scope` | A plausible reading changes the work materially. |
| Existing system — greenfield or extending code | `Codebase` | Not answerable by looking at the repo. |
| Done-ness bar — prototype / production / production + migration | `Quality bar` | The task gives no quality bar. |
| Goal fit — how this horizon moves the north-star metric / vision | `Goal fit` | The link is not obvious, or metric and vision pull different ways. |
| Consequences — an irreversible or high-rework choice | `Consequence` | A choice is hard to undo or constrains later horizons. |

**Old questions are asked, not carried again (v5.20).** The brief's `agedQuestions` are questions only
the user can answer that have sat open for 3 or more horizons — in one past project, whether to build
a second pipeline stayed open from horizon 6 to 31. Put the **oldest 3** into the grilling rounds
below (topic chip `Old question`), each with three options: answer it now (recorded as a
`decisions.md` line, and the blocker line marked `— resolved <date>: <answer>` at PLAN output), make
it part of this horizon (it joins the task as a scope item for Stage 1), or drop it (marked
`— resolved <date>: dropped by the user`). Recommend one. The rest wait for the next run. Emit
`old questions: <n> carried 3+ horizons, <k> asked` as part of checklist line 2.

**Facts are not questions.** Anything answerable from the repo or project memory is looked up
(Discovery, Stage 1.6, or a direct read), never asked. Domain shape / DDD-fit stays inferred by Stage 1.

**Grilling rounds.** Ask in rounds via `AskUserQuestion` (§ S4), **≤3 questions per round**, most
important first. Only ask a question whose prerequisite decisions are already answered; later
questions wait for later rounds. Each question follows § S4: "symptom → ask" in complete plain sentences, no
code ids or internal step names, the recommended answer first labelled
"(Recommended)", and the one real example inside an option `description` — never a paragraph. Re-derive the open
list after each round. Stop when no plan-shaping decision is left open. Minor choices are not asked
individually — they go into the **closing assumptions list** (Stage 3.4), which the user confirms
on both paths. Record every answer in `analysis.assumptions` as `confirmed: <decision>` and every
answer that settles a project-level question as a `decisions.md` line.

**Step 0.7 — contradiction check against memory (no extra Agent call, continuation horizons).**
Start from the brief's `conflicts`, then compare the Step 0 answers against the brief's `decisions`,
`vision`, `blockers` and `deferred` (an answer may create a conflict the task text did not), with a
targeted `grep -i -F` on `decisions.md` for any term an answer introduced that the brief does not
cover. Each conflict — e.g. `decisions.md` says "money in
integer cents" while the task says "store decimal amounts" — becomes a grilling question with three
options: keep the decision (adjust the task), change the decision (append a superseding
`decisions.md` line), or drop that part of the task. Recommend one. Emit
`contradictions: <n> found, <n> resolved` as a seventh continuation-checklist line.

**Step 0.5 — inventory the repo's guards (done by the memory-brief helper, every path).** A plan
that ignores what the repo already enforces produces phases EXECUTE cannot land: an edit a Claude
Code hook blocks, an import a lint boundary rule rejects, a commit the pre-commit hook refuses. The
helper reads the guard sources (hooks and their scripts, git hooks, restricting lint/architecture
rules, merge-gating CI jobs, must/never rules in CLAUDE.md / AGENTS.md / `.claude/rules/` /
CODEOWNERS — the list is in `prompts/memory-brief.md`) on every path, greenfield included, and
returns them as `RepoGuard`s ([../schemas/execution.md](../schemas/execution.md), ids `g1`, `g2`, …,
at most 25, blocking and path-scoped first, facts only, an unreadable script kept as
`enforces: "unknown — could not read <path>"`). The orchestrator does not re-read these sources.

The brief's `repoGuards` are copied to `docs/roadmaps/.tmp/<slug>/stage0-guards.json` (§ S3); state one
line: `guards: <n> found (<k> claude hooks, <k> git hooks, <k> lint rules, <k> CI gates, <k> written
rules)` — or `guards: none found`. The inventory rides on the memory-brief call; it adds no Agent call of its own.

**Guards are constraints on the plan, never obstacles to plan around.** No stage may plan to disable,
skip, or bypass one (`--no-verify`, editing a hook or its config, an inline lint-disable, a
`permissions` change) unless the user's task text itself asks for that guard to change — and then the
change is its own named phase, shown to the user at Stage 3.4 on every path.

## Choosing the path

| Path | When | What runs |
|---|---|---|
| **Lite** | Code-local, single bounded context (or `technical` shape), Stage 1 implies ≲3 phases | Stages 1, [1.5 Discovery if existing system], 3, 3.4 (preview shown with the candid review; non-blocking unless the candid verdict is Rethink), 4 → assemble → **one** critic pass, evidence-screened blockers, heal blockers only. Materials stage skipped; `requiredMaterials: []`. |
| **Full** | Anything else — multiple contexts, external materials, migration/rollback, cross-team | All stages, including the Stage 3.4 preview checkpoint (blocking, with the candid review); Stage 2 only when Discovery did not run; **one** gate iteration, with a second authorized only by the narrow escalation in Stage 5 step 7. |

State which path you chose and why in one line before continuing. If a lite run's critic reports a
blocker, upgrade to full for the *remaining* stages — but do not re-run a gate iteration that already
ran purely because the path label changed.

## Orchestration rules

Subagent calls, JSON validation, file-backed handoff, and scratch-file cleanup all follow **§ S3**.
PLAN-specific points on top of that:

- Every PLAN stage is one Agent call — **including Stage 4, which is one call for the whole horizon,
  not one per phase.** Stages 1, 2, 3, 4, the Stage 3 patch calls, the Stage 3.4 candid review, Stage
  3.5, and all of Stage 5 are `general-purpose` (reasoning only), except that the Stage 4 helper also
  reads the repo (v5.20 — citations, candidate files, value hops). Stage 1.5 (Discovery) is `Explore`.
  The Step -1 memory-brief call is `general-purpose`, read-only, and counts toward the call budget.
  The Stage 3.4 preview assembly is orchestrator work (no Agent call); only its candid review is a
  subagent.
- The phase-count cap is applied mechanically right after Stage 3, before Stage 4 — see "Phase cap,
  size target, and auto-split" in [plan-decompose.md](plan-decompose.md).
- **Fan-out is the cost, not depth.** Parallel calls are faster, never cheaper: each one pays a full
  context load. Whenever a stage would make N similar calls over N items, make one call over the
  whole set instead, unless the items genuinely cannot be judged together (Discovery is the only
  stage that needs its own repository context, and it is already a single call). Stage 4 and the
  Stage 5 blocker verification both follow this rule.
- **A call budget, stated up front.** Before Stage 1, state the expected Agent-call count for the
  chosen path and keep a running count in the final report. Full path with Discovery:
  1 (memory brief) + 1 (Stage 1) + 1 (1.5) + 1 (3) + 1 (3.4) + [1 (3.5) if phases were deferred] + 1 (4)
  + 1 (critic) + [≤1 verify] + [≤1 heal] = **9–11 calls**, plus at most 2 Stage 3 patch calls.
  Lite path: **7–9** (the candid review is the one call v5.21 added to it). If a run is heading past its budget, say so in the final report and name which
  stage overran — do not absorb it silently.


## Stage files — read each only when its stage is next

PLAN is split so a run starts small: this file covers everything up to Stage 1. Read the next file
at the point named, never ahead — a run that stops early (stalled horizon, a blocker, the user
stopping at a question) never loads the rest.

| File | Read when | Covers |
|---|---|---|
| [plan-decompose.md](plan-decompose.md) | Step 0 / 0.7 are done | Stage 1, 1.5 Discovery, 1.6 prerequisites, 2, 3 and its post-Stage-3 checks (patch call, oversize, plain-name, stylesheet, guard, limit), phase cap and auto-split, 3.4 Alignment Preview, 3.5 Planning Brief |
| [plan-gate.md](plan-gate.md) | the preview is accepted | Stage 4 rubrics, assembly checks (layer ranks), Stage 5 critic → screen → heal |
| [plan-output.md](plan-output.md) | the gate has closed | roadmap `.json` / `.md` twin layout, memory writes, scratch cleanup, chat summary |

Other modes cite these files for the shared rules: REPLAN and REVIEW reuse the post-Stage-3 checks
(`plan-decompose.md`) and the assembly checks (`plan-gate.md`).
