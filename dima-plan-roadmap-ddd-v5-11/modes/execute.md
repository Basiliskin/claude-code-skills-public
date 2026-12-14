# EXECUTE mode

Loaded from `SKILL.md`. Uses shared conventions from [../conventions.md](../conventions.md) — **§ S1** (project + memory), **§ S2** (roadmap +
ledger resolve/reconcile, sub-verb + phase budget, amendment rules), **§ Honesty**.

Reads a `Roadmap` JSON file PLAN mode already wrote (or hand-authored to the same shape) and drives it
forward, phase by phase, against the real repository. This is the same PLAN-produces-a-resumable-
artifact / EXECUTE-drives-it-forward split that `migrate-external-pipeline` uses.

**EXECUTE implements one phase and, by default, verifies it in the same session.** A default
EXECUTE invocation runs the contract check, the implementation, and any amendment / `REPLAN_REQUIRED`
handling for **one** phase, then continues straight into **Stage V from `modes/stage-v.md`** for that
phase — repo gates and grade by one fresh helper subagent → one `healerHint` retry on a failing grade → horizon
closure — and stops. A second session that reloads the skill, the roadmap and the repo context just
to run the gates cost about as much as the implementation itself; the independence that mattered was
never the second session, it was that the **grader is a subagent that did not see the
implementation**, and that is unchanged.

`--implement-only` restores the old two-step flow: the phase stops at `awaiting-verification` and
the user runs `/dima-plan-roadmap-ddd-v5-11 verify <roadmap-file>` later. Use it to review the diff by
hand before anything is graded. The older `--and-verify` token is still accepted and now means the
default.

## The Execution Ledger — the resumable state

`<roadmap-file-without-extension>.status.json` — e.g. `docs/roadmaps/foo-roadmap.json` gets
`docs/roadmaps/foo-roadmap.status.json`. Shape: `ExecutionLedger` in [../schemas/execution.md](../schemas/execution.md).
Created with every phase `not-started` the first time EXECUTE runs against a roadmap file with no
ledger. Updated after every phase attempt, success or block. **Never** commit a phase's
implementation without updating the ledger in the same change. The roadmap file itself is never
mutated by EXECUTE — it stays the immutable plan; only the ledger tracks progress.

## Step 0 — resolve and reconcile

Do **§ S2** steps 1–6 (read + validate the roadmap, read/create the ledger, reconciliation stop
conditions, project-directory detection, sub-verb + phase-budget resolution, one-line status). Then:

- If the earliest actionable phase is already `awaiting-verification` (a prior EXECUTE run
  implemented it), there is nothing for EXECUTE to do until it is verified — say so and point at
  `/dima-plan-roadmap-ddd-v5-11 verify <roadmap-file>` rather than starting the next phase, whose
  `dependsOn` are not yet `done`.
- **Resolve whether verification runs inline.** Scan the args for a literal `--implement-only`.
  Without it (the default), EXECUTE continues through the inline gate-and-grade steps (Stage V, from
  `modes/stage-v.md` — never `modes/verify.md`) for the phase it implements. With `--implement-only`,
  the phase stops at `awaiting-verification` (Stage 6 step 3.5) and the user runs VERIFY mode
  separately — and in that case do not read `modes/stage-v.md` at all. `--implement-only` is never inferred. State which mode
  resolved.
- **Memory:** the § S1 **scoped read** — this horizon's lines only, by `grep`; no compaction.

## Sub-verbs

| Verb | Effect |
|---|---|
| `--next` / `--continue` (default) | Run Stage 6, then Stage V, for **exactly one phase** — the earliest `not-started` phase whose `dependsOn` are all `done` — then **STOP and end the turn**. The phase ends `done` or `blocked` (or `awaiting-verification` under `--implement-only`). It does not matter how many phases remain, how small the next one looks, or that the next one is already unblocked: one phase per invocation, always. |
| `--phase <id>` | Target a specific phase out of order. If its `dependsOn` aren't all `done`, warn and ask for confirmation before proceeding (AskUserQuestion, one round — name the specific unfinished phases in the question text and keep the options plain, e.g. "Run phase 4 now anyway" / "Wait — do the earlier phases first (Recommended)") rather than silently skipping the dependency check. |
| `--retry <id>` | Re-run Stage 6 for a phase `blocked` **inside EXECUTE** (an amendment-budget stop, or a `REPLAN_REQUIRED` the user has since resolved). Increments `attempts` (Stage 6 step 2) and keeps ledger history in `notes`. Subject to the **retry cap** in § S2. A phase blocked on a failing grade or `GRADER_UNAVAILABLE` is retried with `verify --retry <id>`, not here. |
| `--all` | The **only** verb that processes more than one phase. Chain Stage 6 across every eligible phase in dependency order, stopping at the first phase that ends `blocked` or when the roadmap is exhausted. Reports per-phase, does not silently continue past a block. Under `--implement-only` each phase ends at `awaiting-verification`; because a phase's `dependsOn` must be `done`, `--all --implement-only` implements only the phases whose dependencies are already verified, then stops — say so in the stop report ("stopped: remaining phases depend on phases awaiting verification"). |
| `--implement-only` | Modifier, not a standalone verb. Stops each implemented phase at `awaiting-verification` instead of running Stage V inline. |
| `--and-verify` | Accepted for compatibility; it is the default now and changes nothing. |
| `--status` | Report-only: print the ledger's per-phase status table. Makes no changes. |

If no eligible phase exists (`done` are exhausted but dependencies leave a not-started phase
unreachable, or every phase is `done`), report that plainly rather than guessing at a fallback
action.

`--all` is never inferred — see **§ S2** step 5. Absent a literal `--all`, the phase budget for the
invocation is **1**. Running the whole roadmap for the user when they didn't type `--all` is a
reported defect, not a convenience.

## Orchestration rules for EXECUTE mode

- **Stage 6 is direct work by the orchestrator** — it writes and edits files and runs repo commands
  itself. Do not spawn a subagent to "do" the phase.
- **Read only what failed, from any command you run.** EXECUTE makes almost no Agent calls, so its
  cost is what it reads: reference files and command output. Any build, test, typecheck, or install
  you run while implementing goes to a scratch file, and a zero exit code is read as `pass` without
  opening the log — the same rule the Stage V helper (`prompts/verify-phase.md`) follows. On a non-zero exit, pull in the
  failing section (~80 lines), not the whole output.
- **Read the files the phase names, not the neighbourhood.** `filesAffected` is the phase's declared
  blast radius; open what it names plus what those files import. Exploring more broadly is how a
  one-phase turn ends up costing what the whole horizon should.
- The Agent calls EXECUTE makes are Stage V's gate-and-grade helper calls (one per pass; none under
  `--implement-only`). The helper is `general-purpose`, runs commands, and edits nothing.
- No new prompt templates exist for EXECUTE beyond that grading call; it reuses the rubric Stage 4
  already invented rather than re-deriving acceptance criteria at execution time.

## Stage 6 — port one phase (resumable, one phase at a time)

Run the steps below for the selected phase.

**The phase budget from § S2 step 5 is a hard gate, checked before step 1 of every phase.** The
budget starts at 1 (default) or "all remaining" (`--all` only). Before beginning Stage 6 for a phase,
if the budget is 0, **STOP** — do not do the contract check, do not read the phase, end the turn with
the standing report. Running Stage 6 for a second phase in a default (non-`--all`) invocation is the
specific defect this gate exists to prevent; there is no "the next one is trivial" or "the user
clearly wants it finished" exception.

1. **Contract check.** Re-read the phase's `goal`, `inputs`, `expectedResult`, `boundedContext`,
   `layer`, `dependsOn`, `compensation` (if any), `rubric`, and — when present — `rationale`,
   `filesAffected`, and `changes`, from the § S2 scoped roadmap read (`scripts/phase.py` prints
   the phase verbatim from the roadmap file). (`rationale` / `filesAffected` /
   `changes` are always present on a PLAN-produced roadmap and may be absent on a hand-authored one;
   when absent, fall back to `goal` / `expectedResult` / `inputs` — do not reject the file.) Nothing
   about the contract may change silently — if the target repo can't honor it as written (an assumed
   API doesn't exist, a dependency phase's actual output doesn't match what this phase's `inputs`
   expects, a path in `filesAffected` isn't where the roadmap thought), stop and raise it before
   writing code; that's a PLAN-stage correction, not a silent inline reinterpretation.
2. **Mark `in-progress`.** Update the ledger row: `status: "in-progress"`, `startedAt` now,
   `attempts += 1`. If the target is a git repo, also record `baseRef` (`git rev-parse HEAD`) and
   `baseDirty` (`git status --porcelain` non-empty); when dirty, list the already-dirty paths in
   `notes` so they can be told apart from this phase's changes. Record only — never commit, stash,
   or reset. On a `--retry`, overwrite `baseRef` only if the previous attempt left no changes.
3. **Implement the phase.** Do the actual work — write/edit the code, config, docs, or whatever the
   `expectedResult` names, respecting the phase's `layer` and `boundedContext` (an `interface`-layer
   phase should not be quietly implementing `domain` rules, and vice versa). Scope the change to
   exactly this phase's deliverable — do not pull work from a later phase forward because it's
   convenient, and do not partially implement a later phase's concern.

   **Work under the repo's guards.** Follow the phase's `guardNotes` and the roadmap's `repoGuards`.
   When a hook, lint rule or commit check rejects a change, that is the repo telling you the change
   is wrong — fix the change. Never pass `--no-verify`, add a lint-disable, edit a hook or its
   config, or loosen `permissions` to get through, unless this phase's own contract is to change that
   guard. A guard the phase cannot satisfy as planned is a wrong contract: use a phase amendment or
   stop with `REPLAN_REQUIRED`, per § S2.

   **Minimize comments.** Write the code so it reads without narration — naming, structure, and
   small functions carry the meaning. Add a comment only where it says something the code cannot: a
   non-obvious *why*, a workaround with a link to the issue it works around, a caveat a maintainer
   would otherwise trip on, a required license header. Do **not** write comments that restate the
   code, section-divider banners, TODOs without an owner/issue, commented-out code, docstring
   boilerplate on self-evident signatures, or any reference to this roadmap, the phase, the plan, or
   the fact that an agent wrote the code (`// Phase 3: add parser`, `// per the roadmap`,
   `// AI-generated` are all forbidden — the ledger and the `.md` twin are where that belongs). Match
   the surrounding file's existing comment density; when it is already lighter than the above would
   produce, follow the file, and never exceed it. A phase whose diff adds comment noise is not done
   even when its gates are green.

   **Write discoveries as you go, not at the end.** If implementing this phase reveals a grounded
   fact that would change how a *later* phase or a *later horizon* should be planned (an assumed
   dependency doesn't behave as expected, a library has a hard constraint the roadmap didn't know
   about, a simpler path than the roadmap assumed exists) — and this project has a memory directory
   (§ S2 step 4) — append one line to `docs/roadmaps/<project-slug>/discoveries.md` immediately, not
   deferred to a phase-completion summary. A mid-phase interruption must not lose it.

   **Phase amendment** — when this phase's *contract* is wrong but the horizon's objective still
   stands, apply the **amendment rules in § S2** (write a `PhaseAmendment` into the ledger; amend
   only `inputs` / `filesAffected` / `changes` / `expectedResult`; budget 2/phase, 3/horizon;
   VERIFY grades against the amended contract). Stop before writing more code, state the
   mismatch plainly (what the contract said, what the repo has, why the new contract still serves the
   same `goal`), then continue implementing against the amended contract.

   **Surprise fork (v5-11) — ask, don't nest silently.** When a discovery means this horizon cannot
   finish as planned (a missing prerequisite, a contradiction with `decisions.md`, or a premise
   failure below), stop and put one `AskUserQuestion` to the user with three options and a
   recommendation: **add a small fix phase to this horizon** (via REPLAN), **plan a prerequisite
   horizon first** (current horizon stays paused, not superseded), or **work around it and record**
   (a `discoveries.md` line plus a `blockers.md` follow-up). Say which one keeps the final goal
   (north-star metric + vision) closest and what each does to later horizons — in each option's
   `preview` card (`conventions.md` § S4), with plain labels such as "Add a small fix step",
   "Fix the missing piece first", "Work around it". Act only after the user
   confirms. In every case append a `discoveries.md` line tagged `missed-prereq: <what> — <why the
   pre-horizon check missed it>` so RETRO can tighten Stage 1.6. When a general rule would have
   prevented it, also offer one `docs/roadmaps/LESSONS.md` line (`candid.md` § Lessons file).

   **REPLAN_REQUIRED — stop instead of forcing it through.** If what you find isn't a fixable
   surprise but actually invalidates this phase's premise — the roadmap assumed an API/architecture
   that turns out not to exist and there is no reasonable substitute, a dependency phase's real
   output fundamentally differs from what this phase's `inputs` need, or continuing would mean
   silently re-deciding something `decisions.md` already settled — do not patch around it and do not
   keep implementing. Stop this phase now:
   - Set the ledger row `status: "blocked"`, `blockedReason` starting with the literal prefix
     `REPLAN_REQUIRED: ` followed by what's actually wrong and why a `healerHint` fix can't cover it.
     Append a matching `PhaseFailure` (`kind: "replan-required"`, or `"amendment-budget"` when the
     amendment budget is what stopped the phase) to the row's `failures` — see
     [../schemas/execution.md](../schemas/execution.md). The entry stays when the block is later cleared.
   - Append the fact to `discoveries.md` (if a project memory directory exists) and the resulting
     open question to `blockers.md`.
   - Skip the hand-off in step 3.5 for this phase attempt — there is no implementation to verify.
   - If running under `--all`, halt the chain immediately.
   - Report that the next step is **REPLAN mode** for this roadmap
     (`/dima-plan-roadmap-ddd-v5-11 replan <roadmap-file>`) — not a plain `--retry`, which would
     re-run the same invalidated contract, and not a fresh PLAN run, which spends a whole horizon on
     what is usually a repair to this one. REPLAN decides for itself whether the horizon can be
     repaired in place or genuinely needs a new one; only it may escalate to PLAN.

3.5. **Record the change, then verify it.** The first four bullets below run on every path — the
   row goes to `awaiting-verification` and the ledger is written *before* any gate runs, so a session
   that dies mid-verification is resumable with `verify`. The last two bullets (the stop) apply only
   under `--implement-only`:
   - Set the ledger row `status: "awaiting-verification"`. Leave `startedAt` and `attempts` as they
     are; do not set `completedAt`.
   - Write a short `notes` entry: the files changed (list) plus one line on what the change does —
     enough for VERIFY to know what it is grading without re-deriving it. Do not paste the diff; it
     is in the repo. **Take the file list from git, not from recall:** `git diff --name-only
     <baseRef>` plus `git ls-files --others --exclude-standard` (new files), minus the paths that
     were already dirty at start. Compare it with the phase's `filesAffected` (and any amended
     one): record files outside it in `unplannedFiles` and name them in the stop report. An
     unplanned file is not automatically wrong — a test file or a barrel export is often fine — but
     VERIFY must see it. Without `baseRef`, fall back to the recalled list.
   - Append any amendments made this phase to the row per the § S2 amendment rules.
   - Update `updatedAt` and write the ledger, then run the ledger check (§ S2 "Ledger writes" step 4).
   - Decrement the phase budget and **STOP.** End the turn with: phase id + plain name,
     `awaiting-verification`, the one-line change summary, and the pointer "run
     `/dima-plan-roadmap-ddd-v5-11 verify <roadmap-file>` to run the gates and grade this phase".
   - Do **not** run any verification steps, read the next phase, or start any other work. A phase
     that ended `blocked` in step 3 (amendment budget, `REPLAN_REQUIRED`) stops there instead — the
     block is the report, and it does not become `awaiting-verification`.

   **Default (no `--implement-only`):** after writing the ledger, do not stop — run **Stage V from
   `modes/stage-v.md`** for this now-`awaiting-verification` phase in the same turn (repo gates → grade → `overallPass` handling → `healerHint` retry →
   horizon closure). Then apply the budget check: default budget was 1 → stop; `--all` → select the
   next eligible phase and repeat from the budget gate at the top of Stage 6.

## What "done" looks like (EXECUTE mode)

- A default EXECUTE invocation is "done" when its one phase is `done` (gates green, graded by the
  subagent) or `blocked` with the reason reported. Under `--implement-only` it is done at
  `awaiting-verification`. The bullets below describe the roadmap's end state.
- Every phase in the roadmap is `done` in the ledger, each with a `gradeResult` where every dimension
  passed its rubric's `minScore`.
- The repo's real gates are green as of the last phase's completion — not just each phase in
  isolation.
- No `blocked` phases remain unexplained; every `blockedReason` has either been resolved (phase now
  `done` after a `--retry`) or is a known, communicated limitation.

## Pitfalls to actively guard against (EXECUTE mode)

1. **Executing the plan instead of the repo.** If the phase's contract turns out to be wrong once
   you're actually in the code, fix the contract (flag it, don't silently implement something
   different) rather than forcing the repo to match a plan written without seeing this.
2. **Grading your own implementation too kindly** — Stage V's grading call gets the rubric Stage 4
   invented before any code existed; do not loosen `minScore` or drop a dimension.
3. **Skipping the gate because "it's just a small phase."** Blast radius controls how much a phase
   does, not whether its gates run. Every phase gets the real gates, every time — inline by default, or in VERIFY mode after `--implement-only` — never skipped.
4. **Silent ledger divergence** — if the ledger and the repo disagree about what's done, stop and
   reconcile before executing further (§ S2 step 3).
5. **Draining the whole roadmap unattended by default.** After a phase completes, the pull to "just
   do the next one too" is strong. Multi-phase execution requires the literal `--all` token — not
   "continue", not "finish the roadmap", not your own read of what the user wants. This has been
   reported by the user as a live defect.
6. **Letting the inline grade go soft because you just wrote the code.** The grade comes from the
   subagent, with the rubric verbatim and the bounded payload `prompts/verify-phase.md` describes — never from
   your own read of the work, and never with a hint about what score you expect.
7. **Deleting or overwriting a `compensation`-bearing phase's effects without invoking it.** Use the
   documented `compensation`, don't improvise a rollback.
8. **Reaching for `REPLAN_REQUIRED` on an ordinary implementation snag.** It is for a genuine premise
   invalidation (the contract itself is wrong), not "this is harder than expected". The `healerHint`
   retry (Stage V step 7) covers the ordinary case.
9. **Grading your own work when the grader is unavailable.** `GRADER_UNAVAILABLE` and stop (Stage V
   step 5) — never an orchestrator-authored score.
10. **Reaching for a new horizon when an amendment would do.** A wrong path, a mis-shaped `inputs`, a
   deliverable that turned out to be two are amendments (§ S2). A full replan is for a wrong
   *objective*. Before planning horizon N+1 to fix horizon N's verification, ask whether REPLAN
   repairs horizon N instead.
11. **Planning a new horizon on top of a stalled one.** If horizon N has no ledger, or `not-started`
   phases and no block, whether to run / replan / supersede it is the user's call, asked at PLAN's
   Step -1.
12. **Narrating the code in comments / writing per-phase narrative into `state.md`.** Comments are
   for what the code can't say (step 3); `state.md` gets one line per horizon at closure, not per
   phase — the ledger holds phase detail.
13. **Letting `discoveries.md`/`blockers.md` grow unbounded.** One grounded fact or one open question
   per entry, one line. Anything longer belongs in the horizon's roadmap `.md` twin with a pointer
   left in the memory file.

## Tone

Per **§ Honesty**. State clearly when `--all` stopped early and why, so the user isn't left guessing
which phase needs attention.
