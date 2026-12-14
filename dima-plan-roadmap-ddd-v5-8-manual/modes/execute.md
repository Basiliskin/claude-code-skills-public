# EXECUTE mode

Loaded from `SKILL.md`. Uses shared conventions from [../conventions.md](../conventions.md) — **§ S1** (project + memory), **§ S2** (roadmap +
ledger resolve/reconcile, sub-verb + phase budget, amendment rules), **§ Honesty**.

Reads a `Roadmap` JSON file PLAN mode already wrote (or hand-authored to the same shape) and drives it
forward, phase by phase, against the real repository. This is the same PLAN-produces-a-resumable-
artifact / EXECUTE-drives-it-forward split that `migrate-external-pipeline` uses.

**EXECUTE never edits the user's repository — the user makes every change by hand.** This is the
defining difference from `dima-plan-roadmap-ddd-v5-8`. EXECUTE reads the repo (read-only), runs the
contract check, and then writes a **change instruction** for **one** phase: for every edit, which
file, where in it, and the exact code to write. The user applies it themselves. The phase's ledger
row goes to `awaiting-verification` and the turn ends. VERIFY mode (a separate invocation,
`/dima-plan-roadmap-ddd-v5-8-manual verify <roadmap-file>`) then checks what the user actually wrote,
runs the gates, and grades it.

**What the LLM may still write:** only this skill's own bookkeeping under `docs/roadmaps/` — the
ledger (`.status.json`), and the project-memory files. Never a source, test, config, build, or doc
file of the project, never a `git` command that changes state, never a package install. If a change
needs a command run (a migration, a codegen step, an install), give the command as an instruction.

## The Execution Ledger — the resumable state

`<roadmap-file-without-extension>.status.json` — e.g. `docs/roadmaps/foo-roadmap.json` gets
`docs/roadmaps/foo-roadmap.status.json`. Shape: `ExecutionLedger` in [../schemas/execution.md](../schemas/execution.md).
Created with every phase `not-started` the first time EXECUTE runs against a roadmap file with no
ledger. Updated after every phase attempt, success or block. Every instruction issued is recorded in the ledger in the same turn. The roadmap file itself is never
mutated by EXECUTE — it stays the immutable plan; only the ledger tracks progress.

## Step 0 — resolve and reconcile

Do **§ S2** steps 1–6 (read + validate the roadmap, read/create the ledger, reconciliation stop
conditions, project-directory detection, sub-verb + phase-budget resolution, one-line status). Then:

- If the earliest actionable phase is already `awaiting-verification` (a prior EXECUTE run
  issued its instruction), there is nothing for EXECUTE to do until it is verified — say so and point at
  `/dima-plan-roadmap-ddd-v5-8-manual verify <roadmap-file>` rather than starting the next phase, whose
  `dependsOn` are not yet `done`.
- There is no `--and-verify` in this skill: verification needs the user's hand-written change to
  exist first, so it is always a separate VERIFY invocation. If the args contain `--and-verify`, say
  it is not supported here and continue with the default.

## Sub-verbs

| Verb | Effect |
|---|---|
| `--next` / `--continue` (default) | Run Stage 6 for **exactly one phase** — the earliest `not-started` phase whose `dependsOn` are all `done` — then **STOP and end the turn**. EXECUTE writes the change instruction, the phase ends at `awaiting-verification`, the user applies it and then runs VERIFY mode. It does not matter how many phases remain, how small the next one looks, or that the next one is already unblocked: one phase per invocation, always. |
| `--phase <id>` | Target a specific phase out of order. If its `dependsOn` aren't all `done`, warn and ask for confirmation before proceeding (AskUserQuestion, one round — name the specific unfinished phases in the question text and keep the options plain, e.g. "Run phase 4 now anyway" / "Wait — do the earlier phases first (Recommended)") rather than silently skipping the dependency check. |
| `--retry <id>` | Re-run Stage 6 for a phase `blocked` **inside EXECUTE** (an amendment-budget stop, or a `REPLAN_REQUIRED` the user has since resolved). Increments `attempts` (Stage 6 step 2) and keeps ledger history in `notes`. Subject to the **retry cap** in § S2. A phase blocked on a failing grade or `GRADER_UNAVAILABLE` is retried with `verify --retry <id>`, not here. |
| `--all` | Not supported — each phase needs the user to apply and verify it before its dependents can start, so there is nothing to chain. Say so and run the default (one phase). |
| `--status` | Report-only: print the ledger's per-phase status table. Makes no changes. |

If no eligible phase exists (`done` are exhausted but dependencies leave a not-started phase
unreachable, or every phase is `done`), report that plainly rather than guessing at a fallback
action.

The phase budget for every invocation is **1**.

## Orchestration rules for EXECUTE mode

- **Stage 6 is read-only work by the orchestrator** — it reads files and may run read-only commands
  (`git status`, `git diff`, `ls`, a type-check to learn current errors). It never edits project
  files and never spawns a subagent to "do" the phase.
- **Read only what failed, from any command you run.** EXECUTE makes almost no Agent calls, so its
  cost is what it reads: reference files and command output. Any read-only build, test, or typecheck
  you run to understand the current state goes to a scratch file, and a zero exit code is read as `pass` without
  opening the log — the same rule VERIFY step 4 states in full. On a non-zero exit, pull in the
  failing section (~80 lines), not the whole output.
- **Read the files the phase names, not the neighbourhood.** `filesAffected` is the phase's declared
  blast radius; open what it names plus what those files import. Exploring more broadly is how a
  one-phase turn ends up costing what the whole horizon should.
- EXECUTE makes **no Agent calls**.
- No new prompt templates exist for EXECUTE beyond that grading call; it reuses the rubric Stage 4
  already invented rather than re-deriving acceptance criteria at execution time.

## Stage 6 — port one phase (resumable, one phase at a time)

Run the steps below for the selected phase.

**The phase budget from § S2 step 5 is a hard gate, checked before step 1 of every phase.** The
budget is always 1. Before beginning Stage 6 for a phase,
if the budget is 0, **STOP** — do not do the contract check, do not read the phase, end the turn with
the standing report. Running Stage 6 for a second phase in one invocation is the
specific defect this gate exists to prevent; there is no "the next one is trivial" or "the user
clearly wants it finished" exception.

1. **Contract check.** Re-read the phase's `goal`, `inputs`, `expectedResult`, `boundedContext`,
   `layer`, `dependsOn`, `compensation` (if any), `rubric`, and — when present — `rationale`,
   `filesAffected`, and `changes`, straight from the roadmap file. (`rationale` / `filesAffected` /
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
3. **Write the change instruction — do not edit.** Work out the full change the phase's
   `expectedResult` needs, respecting its `layer` and `boundedContext` (an `interface`-layer phase
   should not be quietly implementing `domain` rules, and vice versa), scoped to exactly this phase's
   deliverable. Then write it to
   `<roadmap-file-without-extension>.phase-<id>-instructions.md`, then deliver it in chat
   **interactively, one file per turn**, following the "Interactive delivery" rule in `SKILL.md`
   (overview first, then `File k/n` with Why, What and Do this, ending the turn as plain text with no tool call).
   Group the steps by file. Every step has:
   - **File** — the repo-relative path, and whether it is *new*, *edit*, *delete*, or *rename*.
   - **Where** — for an edit, an unambiguous anchor: the exact existing line(s) to find (quoted
     verbatim from the file you just read, with the line number as of `baseRef`), and whether the new
     code goes *before*, *after*, or *replaces* them. "Inside the `Foo` class" alone is not an anchor.
   - **What** — the complete code to write, in a fenced block with the language tag. For a *new* file,
     the whole file. For a *replace*, both the old block and the new block. Never "…rest unchanged"
     inside a block the user must type, and never a diff with `+`/`-` prefixes they would have to
     strip.
   - **Why** — one plain line, so the user can judge it rather than copy it blindly.
   - **Command** — any command the user must run (install, migration, codegen), as its own step.

   Order steps so the repo compiles as early as possible (types/interfaces before their users). End
   the instruction with a **Check it yourself** list: the commands VERIFY will run as gates, so the
   user can see them green before asking for verification. Keep each step small enough to apply in
   one paste; a phase needing more than ~15 steps or ~300 lines of code is a signal its contract was
   too big — say so, and suggest a REPLAN split rather than dumping it all.

   **Minimize comments** in the code you give. Code should read without narration. A comment only
   where it says what the code cannot — a non-obvious *why*, a workaround with a link, a maintainer
   caveat, a required license header. Never comments restating the code, divider banners, ownerless
   TODOs, commented-out code, or any reference to the roadmap, the phase, or that an agent wrote it.
   Match the target file's existing comment density. Explanations for the user go in the step's
   **Why**, never in the code.

   **Write discoveries as you go, not at the end.** If working out this phase's change reveals a grounded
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
   same `goal`), then write the instruction against the amended contract.

   **REPLAN_REQUIRED — stop instead of forcing it through.** If what you find isn't a fixable
   surprise but actually invalidates this phase's premise — the roadmap assumed an API/architecture
   that turns out not to exist and there is no reasonable substitute, a dependency phase's real
   output fundamentally differs from what this phase's `inputs` need, or continuing would mean
   silently re-deciding something `decisions.md` already settled — do not patch around it and do not
   write an instruction for it. Stop this phase now:
   - Set the ledger row `status: "blocked"`, `blockedReason` starting with the literal prefix
     `REPLAN_REQUIRED: ` followed by what's actually wrong and why a `healerHint` fix can't cover it.
   - Append the fact to `discoveries.md` (if a project memory directory exists) and the resulting
     open question to `blockers.md`.
   - Skip the hand-off in step 3.5 for this phase attempt — there is no implementation to verify.
   - Report that the next step is **REPLAN mode** for this roadmap
     (`/dima-plan-roadmap-ddd-v5-8-manual replan <roadmap-file>`) — not a plain `--retry`, which would
     re-run the same invalidated contract, and not a fresh PLAN run, which spends a whole horizon on
     what is usually a repair to this one. REPLAN decides for itself whether the horizon can be
     repaired in place or genuinely needs a new one; only it may escalate to PLAN.

3.5. **Hand off to the user — always the stop.**
   - Set the ledger row `status: "awaiting-verification"`. Leave `startedAt` and `attempts` as they
     are; do not set `completedAt`.
   - In `notes`: `instructions issued: <instructions file path>`, the list of files the instruction
     touches, and one line on what the change does. The file list here is the **planned** list;
     VERIFY compares it with what the user actually changed.
   - Append any amendments made this phase to the row per the § S2 amendment rules.
   - Update `updatedAt` and write the ledger.
   - **STOP.** After the user has confirmed the last file, end with: phase id + plain name, and:
     "apply these changes, then run `/dima-plan-roadmap-ddd-v5-8-manual verify <roadmap-file>`".
   - Do **not** apply any of the changes yourself — not even a "trivial" one, not even if the user
     says "looks good". If the user asks you to just make the edit, point out this skill is the
     manual variant and suggest `dima-plan-roadmap-ddd-v5-8` for that work; do not switch silently.
   - A phase that ended `blocked` in step 3 (amendment budget, `REPLAN_REQUIRED`) stops there
     instead — no instruction is issued.

## What "done" looks like (EXECUTE mode)

- A default EXECUTE invocation is "done" when its one phase is `awaiting-verification` with its change
  instruction written and printed, and the ledger updated. No project file was touched. Getting that phase to `done` is VERIFY mode's job. The
  bullets below describe the roadmap's end state, reached through the user's edits plus VERIFY.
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
   does, not whether its gates run. Every phase gets the real gates, every time — in VERIFY mode, never skipped.
4. **Silent ledger divergence** — if the ledger and the repo disagree about what's done, stop and
   reconcile before executing further (§ S2 step 3).
5. **Editing the repo "just this once".** Every project-file change is the user's to make. Writing
   one — even a one-line fix, even when asked to "just do it" — breaks the skill's one promise.
6. **An instruction the user can't apply unambiguously.** A vague anchor, a partial code block, or a
   diff with `+`/`-` prefixes turns a paste into guesswork, and VERIFY then grades the guess.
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
