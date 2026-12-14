# PLAN mode — the template path (`plan --like <horizon>`)

Loaded from `SKILL.md` **instead of** `modes/plan.md` when the PLAN args contain a literal
`--like <horizon>`. Uses [../conventions.md](../conventions.md) **§ S1** (project resolution only), **§ S4** (readability),
**§ Honesty**. Do not read `modes/plan.md` or its stage files, `principles.md`, `schemas/planning.md` or `rubric.md` on
this path — skipping them is most of the saving.

## What this path is for

A horizon that repeats the shape of one already finished: another tool, endpoint, command or adapter
of a kind the project has built before. The ordinary pipeline spends eight or more Agent calls
re-deriving a decomposition, a rubric and a critique that a finished horizon already contains. Here
the finished horizon **is** the plan's skeleton, the cost is **one** Agent call, and the user's look
at the preview replaces the critic.

It is not for the first feature of a new kind, anything introducing a new domain concept or external
dependency, or work whose behaviour in the outside world has not been recorded yet. Those go through
ordinary PLAN, which is where Discovery and the quality gate earn their cost.

`--like` is **never inferred**. A task that merely resembles earlier work, with no literal token, is
an ordinary PLAN run.

## Step 1 — resolve (mechanical, no Agent call)

1. **Project and reference.** Resolve the project slug per § S1; `vision.md` must exist (a template
   needs a project with history — otherwise stop and say ordinary PLAN is the way in). Resolve
   `<horizon>` — a number (`9`, `09`), `horizon-09`, or a roadmap JSON path — to exactly one
   `horizons/horizon-<NN>-*-roadmap.json` in this project. More than one match → stop and list
   the candidates.
   **The reference is the finished horizon to copy, not the one being planned.** Two common slips
   are resolved rather than refused, and said plainly in the Step 1 status line and the preview:
   - *No reference given* (the first token is not a number, `horizon-<NN>` or a path), or *the
     number given is the next horizon's own number* (1 + the count of existing horizons): use the
     **newest finished horizon** as the reference, and treat every token as task text.
   - *A number with no such horizon, other than the next one* → stop and list the finished horizons.
   An item the project has already built (a finished horizon's slug or `state.md` names it) is
   dropped from the task with a one-line note; planning continues with the rest, and stops only if
   nothing is left.
2. **The reference must be finished.** Its `.status.json` must exist with every phase `done`. If not,
   stop: an unfinished horizon has not shown its plan works, so it is not a template. Name the
   nearest finished horizon of the same kind if one is obvious from `state.md`.
3. **The previous horizon must not be stalled.** Read the newest horizon's ledger status counts only
   (`jq` over `.phases[].status`). If it has `not-started`, `awaiting-verification`, or `blocked`
   rows, stop and tell the user to finish, replan or supersede it first (ordinary PLAN's Step -1
   handles supersede).
4. **Horizon number and slug.** Next number = 1 + count of `horizons/horizon-*-roadmap.json`. Slug:
   kebab-case, ≤6 words, from the task's items; it must differ from the previous horizon's.
5. **Guards.** Write the reference roadmap's `repoGuards` to
   `docs/roadmaps/.tmp/<slug>/stage0-guards.json` and reuse them, **unless** any guard source is
   newer than the reference roadmap file — check with one command:
   `find .claude/settings*.json .husky lefthook.yml .pre-commit-config.yaml eslint.config.* .eslintrc* .dependency-cruiser.* .github/workflows CLAUDE.md AGENTS.md -newer <reference roadmap> 2>/dev/null`.
   Any output → stop using the template for guards: tell the user the repo's guards changed since the
   reference was planned and that this horizon needs one ordinary PLAN run to re-inventory them.
6. **Memory — two greps, no file read whole, no compaction:**
   `grep -v -e '— resolved' blockers.md | tail -20` (open questions, passed inline) and nothing else;
   the subagent reads `decisions.md` itself.
7. State one line: `template path: project <slug>, horizon <N> from horizon <R> (<reference name>),
   guards reused: <n>, open questions passed: <k>`, and the budget: **1 Agent call** (2 if the JSON
   needs its one retry).

Ask the user nothing here — unless the v5-11 contradiction check (`modes/plan.md` Step 0.7, run against memory already loaded) or a prerequisite the reference horizon did not need turns something up; then ask only about those, in grilling format.

**No items named → propose them from what the project already recorded (mechanical, no Agent
call).** When the args carry only the reference horizon, build the task text yourself from these
three sources, reading each with one command and nothing more:

- `next-horizon-brief.md`, if it exists — its "Recommended scope" section only. This is the
  strongest signal: the last planning run wrote it for exactly this purpose.
- `MAP.md`, if it exists — the first 5 rows of "The ordered path" whose status is not `done`.
- the newest roadmap's `deferred` list: `jq -r '.deferred[]' <newest roadmap>`. Most entries there
  are declared non-goals, not a backlog — keep only those whose own reason points at a later horizon
  ("later horizon", "horizon <N+1>", "next horizon", "build order").

Drop anything a `state.md` line already records as planned or completed. Pass the remaining
candidates as the task text, prefixed with: "No items were requested. Choose up to 4 of these
candidates that fit the template, in the order the project recorded them; list every candidate you
did not choose in deferredFromPhases with its reason." State one line:
`items: none given — <k> candidates from <sources>`.

If all three sources are empty, stop and ask the user which items to build — a proposal needs
something on record to propose from. At Step 4 the preview must open by saying the items were
**proposed by the skill, not requested**, and name the source of each.

## Step 2 — one Agent call

`general-purpose`, with **`model: "sonnet"`** on the Agent call — adapting a finished plan is not
the work the strongest model is for. Prompt: [../prompts/template-horizon.md](../prompts/template-horizon.md), substituting the reference
roadmap path, its ledger path, `decisions.md` path, the guards file path, the skill base directory,
the reference file name, and — inline — the task text and the open questions from Step 1.6.

Validate the reply as JSON; on malformed output retry once with the parse error, then stop and
report.

**`fits: false` → stop.** Report the reason in one plain sentence and that this work needs an
ordinary PLAN run (`/dima-plan-roadmap-ddd-v5-11 <task>`). Do not fall through to the full pipeline
yourself: the user chose the cheap path explicitly and should choose the expensive one explicitly.

## Step 3 — mechanical checks (no Agent call)

Fix what is mechanical in place and note it; anything needing judgment is shown to the user at
Step 4, not sent to another call.

- every `dependsOn` id exists, no cycles, `order` consistent;
- 1–5 phases (hard stop at 7: move the overflow to `deferred` with the reason "held for the next
  horizon");
- each phase has `rationale`, ≥1 `filesAffected`, ≥1 `changes`, a plain `name` (rewrite a kebab or
  over-8-word name to `<verb> <object>`), `layer`, `boundedContext`, `blastRadius`;
- each phase has ≤10 `filesAffected`; more → flag it at Step 4 as "larger than one slice";
- every path in `filesAffected` that is not marked as new exists (`ls`); a missing path is flagged at
  Step 4;
- each rubric has 3–6 dimensions, each with `passCriteria`, `failureExamples`, integer `minScore`;
  remove any `passCriteria` bullet whose only named artifact is a project-memory file, keeping at
  least 3 dimensions;
- a path under a guard's `paths` has a `guardNotes` entry; no `changes` bullet bypasses a guard
  (`--no-verify`, a lint-disable, editing a hook or its config).

## Step 4 — preview and one confirmation

Print, in plain language (§ S4): one sentence on what the horizon produces; which finished horizon
it is modelled on; one line per phase (`<name> — <what it delivers>`); what was deferred; every flag
raised in Step 3; and the reply's **candid review** (v5.21, `candid.md`): `Candid review: Go |
Rethink`, the biggest worry, each size check's math (a `go` with an `ok: false` size check is a
`rethink`). A missing or evidence-less `candidReview` counts as malformed output (Step 2's one retry).

**On Rethink**, the round below gets one more option, listed first: "Change the plan along the
simpler path (Recommended)" — re-run Step 2 once with `simplerPath` appended (this uses the one
change request). "Write this roadmap" on a Rethink then asks for the reason in one sentence and
appends `rethink-overruled:` to `decisions.md` (`schemas/memory.md`). Then **one** `AskUserQuestion` round:

- "Write this roadmap (Recommended)"
- "Change the items or the split"
- "This isn't a repeat — run the full planning pipeline instead"

On a change request, take the user's words and re-run Step 2 **once** with them appended; a second
change request ends the template path with a pointer to ordinary PLAN. On "full pipeline", stop and
give the command — do not start it in this turn.

There is no critic, no healer and no gate on this path — only the candid review inside the one
call. Say so in the roadmap and the summary
(§ Honesty): the plan's quality rests on the reference horizon having worked and on the user's
confirmation, and REVIEW mode is available if they want an independent read before executing.

## Step 5 — write (no Agent call)

Assemble the `Roadmap` exactly as ordinary PLAN does ([../schemas/execution.md](../schemas/execution.md)): `task`,
`analysis`, `discoveryFindings` (the reply's `carriedFindings`), `repoGuards`, `requiredMaterials:
[]`, `phases`, `successCriteria` (`analysis.successDefinition` plus `<name>: <expectedResult>` per
phase), `deferred` (`analysis.outOfScope` plus `deferredFromPhases`; never empty), `revision: 0`. No
new fields — the template's origin is the `analysis.assumptions` line the prompt requires.

Write:
1. `docs/roadmaps/<project-slug>/horizons/horizon-<NN>-<slug>-roadmap.json`
2. `…-roadmap.md` — the short twin: what and why in 2–4 sentences; "Modelled on horizon <R>"; per
   phase Goal / Why / Changes / Files / How to verify (rubric labels + lead criteria) / Done when;
   Out of scope; a **Candid review** section (verdict, biggest worry, size checks, and the user's
   reason if a Rethink was overruled); a **Quality gate** section stating plainly that none ran
   (template path, confirmed by the user on <date>); **Cost**: Agent calls made.
3. `state.md` — append one line: date, horizon N, `planned`, phase count, `template of horizon <R>`.

Do not append `carriedFindings` to `discoveries.md` (they are already there) and do not write
`next-horizon-brief.md`; if items were deferred, say so in the summary — the next `plan --like` run
names them itself.

Delete `docs/roadmaps/.tmp/<slug>/`, then finish with: 2–3 plain sentences on what the horizon will
build, the phase count, what was deferred, both file paths, that no quality gate ran, and the
pointer `/dima-plan-roadmap-ddd-v5-11 execute <roadmap path>`.
