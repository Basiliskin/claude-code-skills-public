# VERIFY mode

Loaded from `SKILL.md`. Uses shared conventions from [../conventions.md](../conventions.md) — **§ S1** (project + memory), **§ S2** (roadmap +
ledger resolve/reconcile, sub-verb + phase budget), **§ Honesty**.

The user-run pass that takes a phase EXECUTE left at `awaiting-verification`, runs the repository's
real gates against it, grades it against its own rubric, and — on the last phase — closes the horizon. In this skill the
code being verified was **written by the user by hand** from EXECUTE's change instruction. VERIFY
never edits project files either: when something fails, it tells the user exactly what to change,
the same way EXECUTE does, and the user applies it.

## Input

Skill args: `verify`, then a roadmap JSON path, then an optional sub-verb.

- **The path may be omitted in a follow-up conversation** — if exactly one roadmap has been executed
  or verified in this conversation, that is the target; say which one you resolved. If more than one,
  or none, ask for the path.
- Sub-verbs, resolved per **§ S2** step 5 (state which resolved and the phase budget before doing any
  work):

| Verb | Effect |
|---|---|
| `--next` / `--continue` (default) | Run Stage V for **exactly one phase** — the earliest phase whose `status` is `awaiting-verification` — then **STOP and end the turn**. Budget 1. |
| `--phase <id>` | Verify a specific `awaiting-verification` phase out of order. |
| `--retry <id>` | Re-run Stage V for a phase `blocked` on a failing grade or `GRADER_UNAVAILABLE` (e.g. after the user fixed the code by hand, or grading was down). Keeps ledger history in `notes`. Increments `attempts` and is subject to the **retry cap** in § S2. |
| `--all` | The **only** verb that verifies more than one phase. Chain Stage V across every `awaiting-verification` phase in dependency order, stopping at the first phase that ends `blocked` or when none remain. Never inferred (§ S2 step 5). |
| `--status` | Report-only: the ledger's per-phase status table. |

If no `awaiting-verification` phase exists, report that plainly — the next step is an EXECUTE run to
implement the next phase, or the horizon is already fully `done`.

## Step 0 — resolve and reconcile

Do **§ S2** steps 1–6 (read + validate the roadmap and its `.status.json` ledger; the reconciliation
stop conditions; project-directory detection and, if present, read its memory per § S1 so horizon
closure and any discovery append have context; sub-verb + budget; one-line status with the
`done` / `awaiting-verification` / `blocked` / `not-started` counts). If the ledger has no
`awaiting-verification` or (`--retry`) `blocked` phase, stop per the Input note above.

## Orchestration rules for VERIFY mode

- Like EXECUTE mode's Stage 6, VERIFY is **direct orchestrator work** — it runs repo commands and
  edits the ledger itself. It does not spawn a subagent to "do" verification.
- The one Agent call it makes is the grading call (Stage V step 5), `subagent_type: general-purpose`,
  reasoning-only, given the diff/file-list and the phase's own rubric verbatim from the roadmap. It
  does not edit anything.
- VERIFY may fix a red gate the same way EXECUTE would — by addressing the underlying issue, never by
  skipping, loosening a type, or softening an assertion. It may **not** implement new phase scope,
  pull a later phase's work forward, or change a phase contract; a contract that turns out wrong here
  is a `REPLAN_REQUIRED` stop (set `blockedReason` with that prefix and point at REPLAN mode).

## Stage V — verify one phase

For the selected `awaiting-verification` phase:

**Before step 4** — re-read the phase's `rubric`, `expectedResult`, `compensation`, and (if present)
`filesAffected` / `changes` from the roadmap, plus the phase's `notes` and its instructions file
(`<roadmap-file-without-extension>.phase-<id>-instructions.md`).

**Check the user's changes against the instruction — read-only, before any gate.** List what
actually changed: `git diff --name-only <baseRef>` plus `git ls-files --others --exclude-standard`,
minus the paths dirty at start. Compare it step by step with the instruction:
- **Nothing changed** → the user hasn't applied it yet. Say so, re-point at the instructions file,
  and stop. Do not grade, do not block.
- **Some steps missing or applied differently** → list each one (step number, file, what differs) in
  one line. A deviation is not automatically wrong — the user may have improved on it — so only the
  gates and the grade decide. Record deviations and any files outside the instruction in
  `unplannedFiles` / `notes` so the grader sees them.
Then continue.

4. **Run the repo's real gates.** Detect what this repo actually uses to prove correctness — its
   `package.json` scripts (build/lint/test/typecheck), or an existing project-specific quality-gate
   skill if one is present in this repo — and run it. Fix reds by addressing the underlying issue,
   never by skipping, loosening a type, or softening an assertion. Record what you ran in the ledger
   row's `gateRun`.

   **Every gate runs in full — but read only what failed.** A green test suite prints thousands of
   lines saying nothing happened, and reading them changes no decision you will make. So:
   - Redirect each gate's output to a scratch file rather than into the transcript:
     `<cmd> > /tmp/gate-<name>.log 2>&1; echo "exit=$?"`.
   - **Exit 0 → read nothing.** Record `<name>: pass` in `gateRun` and move on. Do not skim a green
     log "to be sure" — the exit code is the signal, and the suite already made the judgment.
   - **Non-zero → read only the failing part**: grep the log for the failure markers
     (`FAIL`, `error`, `✕`, `✗`, `Error:`, `assert`) plus a few lines of context, and cap what you
     pull into context at roughly 80 lines. If that is not enough to diagnose, go one level wider on
     the specific failing test or file — never by reading the whole log.
   - A gate that fails with output you have truncated is still a failed gate: never record `pass`
     because you couldn't read the reason.

   This changes nothing about **which** gates run or **what** counts as green — pitfall 3 stands,
   every phase gets the real gates every time. It only stops a passing suite's stdout from being the
   single largest thing in the turn.
5. **Grade against the phase's own rubric.** One `general-purpose` Agent call: give it the phase's
   `rubric` (from the roadmap, verbatim — do not re-invent) plus a description of what changed.
   It returns `PhaseGradeResult` — one dimension score per rubric dimension.
   Validate against [../schemas/execution.md](../schemas/execution.md); on malformed output retry once.

   **Bound what you send.** "What changed" is not "the whole diff". An unbounded diff is usually the
   largest payload in the whole EXECUTE/VERIFY cycle, and step 7 sends it a second time on the
   re-grade. Assemble it in this order and stop as soon as the grader has what the rubric asks about:
   - always: the ledger `notes` change summary, and the **list** of files changed with line counts
     — when the row has `baseRef`, that is `git diff --stat <baseRef>` (excluding paths dirty at
     start), and every diff below is `git diff <baseRef> -- <file>`, so the grader sees exactly this
     phase and nothing older; any `unplannedFiles` are always listed, flagged as outside
     `filesAffected`;
   - then: the diff of only those files that a `passCriteria` bullet in this phase's rubric actually
     refers to — by path, by symbol, or by the behavior they name;
   - hard cap the included diff at roughly 400 lines. Past that, send the file list plus the summary
     and tell the grader to `Read` the specific files itself — it has read access, and a grader that
     reads the two files a dimension is about beats one handed 3,000 lines of unrelated context.
   - never include: lockfiles, generated output, snapshot/fixture bulk, or formatting-only hunks.
   State in one line what you sent (`grading payload: notes + 6 files, 210 diff lines`).

   **You may never grade your own implementation.** If the grading call fails — malformed after the
   retry, an API error, a subagent that returns nothing — the phase ends `blocked` with
   `blockedReason: "GRADER_UNAVAILABLE: <what failed>"`, and the ledger row keeps `gradeResult`
   absent. Do **not** substitute your own scores, mark it `done` "pending grading," or ask the grader
   a softer question — a score you write on your own implementation is the least trustworthy number
   the pipeline can produce. A `GRADER_UNAVAILABLE` block is cleared with `verify --retry <id>` once
   the grading call works again; nothing else about the phase needs redoing.

   **Pass the calibration to the grader**, verbatim: "10 means no reviewer could ask for more; 8 is
   the expected score for a competent, complete implementation; score against `passCriteria` and
   `failureExamples` as written, not against how hard the work looked."

   **Make the calibration bite: require the 10s to be earned — mechanically, with no extra call.**
   The grading prompt must ask, for every dimension scored 10, **what a 10 has that a 9 does not** —
   one clause in `evidence`, naming something observable in the deliverable. "All criteria met" is a
   9; a 10 needs a reason a reviewer would agree is above the bar. A dimension whose `evidence`
   cannot answer that is **re-scored 9 by the orchestrator, mechanically, without another call**.

   That rule alone handles the all-10s grade sheet that v5.7 spent a second Agent call on: an
   undeserved 10 is demoted here for free, and a sheet still reading all-10s afterwards is one where
   every dimension produced a real above-the-bar justification — which is a result, not a defect to
   re-litigate. Note the demotions in one line (`grade: 2 dimensions re-scored 10→9 for unearned
   evidence`) so the user can see the calibration bit.
6. **On `overallPass: true`:** update the ledger row to `status: "done"`, `completedAt` now,
   `gradeResult` attached. If the phase has a non-empty `compensation`, confirm you know how to
   invoke it and note that in `notes` — do not silently skip recording it just because it wasn't
   needed this time. Decrement the phase budget. A completed phase is the natural moment to drift
   into the next one — do not; honor the budget check.
7. **On `overallPass: false`:** do **not** fix it. Turn the phase's `healerHint`, scoped to the
   failing dimension(s), into a **fix instruction** in exactly EXECUTE's step 3 format (file / where /
   what / why, full code blocks, anchors quoted from the file as it is now), write it to
   `<roadmap-file-without-extension>.phase-<id>-fix-<n>.md`, deliver it one file per turn per the
   "Interactive delivery" rule in `SKILL.md`, and record in `notes`:
   `fix instruction <n> issued; failing: <dimensionIds>` plus the current grade sheet into the row's
   `pendingGradeResult` field. Keep `status: "awaiting-verification"` and stop the turn with:
   "apply these fixes, then run `verify` again".

   On the next VERIFY of this phase, a `pendingGradeResult` on the row means this is the re-check:
   re-run the gates (step 4) and re-grade (step 5) **over the failing dimensions only**, sending the
   grader those dimensions and `git diff` of just the files the fix instruction touched; carry the
   passing dimensions' scores forward from the pending sheet. If the user's fix changed files
   **outside** what the fix instruction named, re-grade the full sheet instead and say so. The merged
   sheet is the phase's `gradeResult`.

   **One fix round per phase.** If it still fails after that re-check, set `status: "blocked"`,
   `blockedReason` naming the failing dimension(s) and what's actually wrong (with `git diff
   <baseRef>` as the way to see this phase's change — never run a revert yourself), and stop. The user
   decides whether to fix the plan (REPLAN), fix it further by hand and `verify --retry <id>`, or
   override (7b).
7b. **User override of a failing grade — recorded, never narrated.** The user may decide a phase is
   acceptable despite a failing dimension (a rubric tension between two dimensions, a bar that turned
   out to be wrong for this deliverable). When the user authorizes an override:
   - Set the ledger row `status: "done"` and attach an `override` object (see
     [../schemas/execution.md](../schemas/execution.md)): `authorizedBy`, `at`, `dimensionIds`, `reason`, and
     `gradeResultBefore` (the failing grade sheet, kept verbatim).
   - Never edit the rubric, `minScore`, or the grade sheet to make the failure disappear. The phase
     is `done with an override`, not `done`, and every report must say so.
   - Report overrides separately from passes in the phase report and the horizon-closure summary.
   - **If the same rubric `dimensionId` is overridden twice in one project, the rubric is the
     problem, not the implementations.** Append a line to `decisions.md` recording the corrected bar
     as a binding rule, so the next horizon's Stage 4 invents it right.

   You may not authorize an override yourself, infer one from "looks fine to me", or apply one the
   user gave for a different phase. Absent explicit user authorization, a failing grade is a
   `blocked` phase.
8. **Update `updatedAt`** on the ledger and write it. Report to the user: phase id, final status,
   gates run, grade summary, and (if `blocked`) exactly what's failing.
9. **Stop — unless the phase budget still allows another phase.**
   - **Default (`--next` / `--continue`, budget was 1):** the budget is now 0. **STOP here.** End the
     turn with the report from step 8 plus a one-line pointer: "run `/dima-plan-roadmap-ddd-v5-8-manual
     verify <roadmap-file>` again for the next phase awaiting verification, or `execute` for the next
     phase's instruction (`<next phase id — plain name>`)." Do **not** read the next phase or re-enter Stage V. If the phase
     ended `blocked`, stop the same way — the block is the report.
   - **`--all` only:** select the next `awaiting-verification` phase and repeat from step 4 —
     halting immediately and reporting if this phase ended `blocked`, or if none remain.
10. **Horizon closure.** If this phase completing means every phase in the roadmap is now `done`, and
    this roadmap belongs to a project (§ S2 step 4), append **one** line to
    `docs/roadmaps/<project-slug>/state.md`: date, horizon number, `completed`, phase count, and the
    count of amendments and overrides if either is non-zero — within the 240-character entry limit.
    **This is the one `state.md` line VERIFY writes, and only at closure — never one per phase.**
    Per-phase progress is the ledger's job. Then report the one-line pointer that the next step is a
    **PLAN run** for this project (Step -1 will detect the existing `vision.md` and plan the next
    horizon). Do not auto-invoke PLAN mode yourself.

## What VERIFY must not do

- Edit any project file — not to fix a failing gate, not to apply `healerHint`, not a one-line
  typo. Every fix is an instruction the user applies. If one fix round can't get the phase to pass,
  it is `blocked` — the user decides whether to fix the code, the plan, or accept an override.
- Grade the user's fix any more kindly than the first attempt — same rubric, same call.
- Loosen a rubric, a `minScore`, or the grade sheet. That is an override, requires the user, and is
  recorded as an `Override` object.
- Change a phase contract. A wrong contract discovered at verification is `REPLAN_REQUIRED`.
- Verify more than one phase without a literal `--all`.

## Tone

Per **§ Honesty**. Say plainly when `--all` stopped early and on which phase.
