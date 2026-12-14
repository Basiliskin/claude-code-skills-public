# Stage V — gate and grade one phase

Read by EXECUTE (inline, the default) and by VERIFY mode. Split out of `modes/verify.md` in v5.18 so
an `execute` run loads only this procedure, not VERIFY's invocation rules. Since v5.18 the gates and
the grade run in one helper call (`prompts/verify-phase.md`): gate logs, diffs and the grading
payload stay in the helper's context, and the orchestrator reads only its `VerifyResult`.


For the selected `awaiting-verification` phase:

**Before step 4** — re-read the phase's `rubric`, `expectedResult`, `compensation`, and (if present)
`filesAffected` / `changes`, plus the phase's `notes` change summary — both from the § S2 scoped
roadmap read (`scripts/phase.py --mode verify`), never from the whole roadmap or ledger file. If the implementation on disk doesn't match what the ledger says was changed, stop and
reconcile with the user.

4–5. **Gates and grade — one helper call (v5.18).** Do not run the gates or assemble a diff
   yourself. Make one `general-purpose` Agent call whose prompt is a short launcher — "Read
   `<skill base dir>/prompts/verify-phase.md` and follow the fenced instructions, with these
   values: …" — so the template text is spent in the helper's context, not yours. Pass `passKind: "full"`, `diffFrom: <baseRef>`, and the row's `notes`,
   `unplannedFiles` and dirty-at-start paths inline. It runs every gate (the repo's own pipeline,
   plus each `repoGuards` command that blocks or requires), and — only when all are green — grades
   the phase against its rubric verbatim, with the calibration and the "earn each 10" rule. It
   returns a `VerifyResult` ([../schemas/execution.md](../schemas/execution.md)); validate it, retry
   once on malformed output. Then:

   - **Red gates** (`gateFailures` non-empty): write `gateRun` and append one `PhaseFailure`
     (`kind: "gate"`, `gate`, `detail`) per failure to the ledger **before** fixing anything. Fix
     the underlying issue from the `excerpt` — never by skipping, loosening a type or softening an
     assertion; read more of a log only by re-running that one failing test yourself. Then call
     the helper again (`passKind: "full"`). Once green, fill each entry's `resolvedBy: "gate-fix"`
     and a one-line `resolution`. A contract that turns out wrong is `REPLAN_REQUIRED`, as before.
   - **Graded:** write `gateRun`; state the helper's `payloadNote` in one line
     (`grading payload: …`).
   - **Re-score unearned 10s, mechanically, without another call.** A dimension scored 10 whose
     `evidence` does not say what a 10 has that a 9 does not ("all criteria met" is a 9) is
     re-scored 9 by you; recompute `overallPass`. Note it in one line (`grade: 2 dimensions
     re-scored 10→9 for unearned evidence`).

   **You may never grade your own implementation.** If the helper call fails — malformed after the
   retry, an API error, nothing returned — the phase ends `blocked` with
   `blockedReason: "GRADER_UNAVAILABLE: <what failed>"`, `gradeResult` absent, and a
   `PhaseFailure` (`kind: "grader-unavailable"`) appended. Never substitute your own scores, mark it
   `done` "pending grading", or ask a softer question. `verify --retry <id>` clears it once the call
   works again.
5b. **Candid review (v5.21) — before acting on the grade.** Copy the result's `candidReview` into
   the ledger row's `candidReview`. A `go` whose `sizeChecks` has an `ok: false` is a `rethink` —
   apply that mechanically. Report it in plain words: `Candid review: Go | Rethink`, `Biggest worry:
   …`, and each size check's math. A Go with a worry is shown and never stops anything; go on to
   step 6 or 7.

   **On Rethink** — whatever the grade says — append a `PhaseFailure` (`kind: "rethink"`, `detail`:
   the biggest worry, ≤240 chars), set `status: "blocked"`, `blockedReason: "RETHINK: <one
   sentence>"`, run the ledger check, and ask the user one `AskUserQuestion` (§ S4), the question
   stating the problem and the simpler path in plain sentences:
   - "Redo this step along the simpler path (Recommended)" → re-implement the phase along
     `simplerPath` within its contract (EXECUTE's implementation rules; an out-of-contract redo is a
     phase amendment or `REPLAN_REQUIRED`, as usual), then call the helper again with
     `passKind: "full"`. On a Go, fill the failure's `resolvedBy: "redo"` and a one-line
     `resolution`, then continue with step 6 or 7. **One redo per phase:** a second Rethink leaves
     the phase `blocked` and reports it — no further loop.
   - "Replan this part" → leave it `blocked`; point to `/dima-plan-roadmap-ddd-v5-11 replan
     <roadmap-file>` (the open `rethink` failure becomes `resolvedBy: "replan"` there).
   - "Keep it as it is" → ask for the reason in one sentence; fill `resolvedBy: "kept"`,
     `resolution`: the user's reason; append one `decisions.md` line `<date> | horizon <N> |
     rethink-overruled: <phase id> <biggest worry, shortened> — <user's reason>`; continue with
     step 6 or 7 as the grade decides.
   Never resolve a Rethink yourself, and never let the healer loop of step 7 run before the user has
   answered it: healing the rubric on a design that is about to be redone wastes the call.
   After a `redo` or `replan` resolution, offer one `LESSONS.md` line (`candid.md` § Lessons file).
6. **On `overallPass: true`:** update the ledger row to `status: "done"`, `completedAt` now,
   `gradeResult` attached. If the row's `failures` has an entry still lacking `resolvedBy` (this
   is a `--retry` that now passes), fill it: `manual-fix` when the code changed since the block,
   `retry` when nothing did, with a one-line `resolution`. If the phase has a non-empty `compensation`, confirm you know how to
   invoke it and note that in `notes` — do not silently skip recording it just because it wasn't
   needed this time. Decrement the phase budget. A completed phase is the natural moment to drift
   into the next one — do not; honor the budget check.
7. **On `overallPass: false`:** first append a `PhaseFailure` (`kind: "grade"`, the failing
   `dimensionIds`, each one's score against its `minScore` in `detail`) — the merged sheet below
   overwrites this first sheet, so this entry is the only record of what failed. Then record a checkpoint — `git stash create` (or, outside git, the
   list of files with their current hashes) into `notes` as `preHealRef` — so the re-grade can diff
   exactly the healer fix (`git diff <preHealRef>`). Then apply the phase's `healerHint` to fix the specific failing
   dimension(s), call the helper again (steps 4–5) **once more — `passKind: "re-grade: <failing ids>"`,
   `diffFrom: <preHealRef>`.** It re-runs the gates and grades just those dimensions against the
   healer fix; carry the passing dimensions' scores forward from the first sheet unchanged. The fix was scoped to the
   failing dimensions, so re-scoring the ones that already passed re-litigates unchanged code and
   invites a dimension to drift below its bar on a second look for no reason. The merged sheet is the
   phase's `gradeResult`, and the ledger `notes` records that dimensions X and Y were re-graded and
   the rest carried forward. If the re-grade passes, fill the `PhaseFailure` entry's
   `resolvedBy: "healer-fix"` and a one-line `resolution`; if it still fails, leave the entry open.

   The exception: if applying `healerHint` changed files **outside** what the failing dimensions
   cover, re-grade the full sheet — the fix stopped being scoped, so the carry-forward no longer
   holds. Say which case applied.

   If it still fails,
   set `status: "blocked"`, `blockedReason` naming the failing dimension(s) and what's actually
   wrong (when the row has `baseRef`, the report also gives `git diff <baseRef>` as the way to see
   or revert this phase's change — never run a revert yourself), and stop — do not keep looping on the same phase past this one retry. Report the block
   plainly so the user can decide whether to fix the plan, fix the repo, or fix the code by hand.
7b. **User override of a failing grade — recorded, never narrated.** The user may decide a phase is
   acceptable despite a failing dimension (a rubric tension between two dimensions, a bar that turned
   out to be wrong for this deliverable). When the user authorizes an override:
   - Set the ledger row `status: "done"` and attach an `override` object (see
     [../schemas/execution.md](../schemas/execution.md)): `authorizedBy`, `at`, `dimensionIds`, `reason`, and
     `gradeResultBefore` (the failing grade sheet, kept verbatim). Fill the open `grade`
     `PhaseFailure` entry's `resolvedBy: "override"`.
   - Never edit the rubric, `minScore`, or the grade sheet to make the failure disappear. The phase
     is `done with an override`, not `done`, and every report must say so.
   - Report overrides separately from passes in the phase report and the horizon-closure summary.
   - **If the same rubric `dimensionId` is overridden twice in one project, the rubric is the
     problem, not the implementations.** Append a line to `decisions.md` recording the corrected bar
     as a binding rule, so the next horizon's Stage 4 invents it right.

   You may not authorize an override yourself, infer one from "looks fine to me", or apply one the
   user gave for a different phase. Absent explicit user authorization, a failing grade is a
   `blocked` phase.
8. **Update `updatedAt`** on the ledger and write it, then run the ledger check (§ S2 "Ledger writes"
   step 4) — a `done` row with an unresolved failure, or a failing grade with no `grade` failure, stops
   here until the row is fixed. Report to the user: phase id, final status,
   gates run, grade summary, the candid verdict and biggest worry, and (if `blocked`) exactly
   what's failing.
9. **Stop — unless the phase budget still allows another phase.**
   - **Default (`--next` / `--continue`, budget was 1):** the budget is now 0. **STOP here.** End the
     turn with the report from step 8 plus a one-line pointer: "run `/dima-plan-roadmap-ddd-v5-11
     verify <roadmap-file>` again for the next phase (`<next phase id — plain name>`), or add `--all`
     to grade the rest unattended." Do **not** read the next phase or re-enter Stage V. If the phase
     ended `blocked`, stop the same way — the block is the report.
   - **`--all` only:** select the next `awaiting-verification` phase and repeat from step 4 —
     halting immediately and reporting if this phase ended `blocked`, or if none remain.
   - **Inline under `execute`:** return control to EXECUTE mode's Stage 6, which applies its
     own budget check.
10. **Horizon closure.** If this phase completing means every phase in the roadmap is now `done`, and
    this roadmap belongs to a project (§ S2 step 4), append **one** line to
    `docs/roadmaps/<project-slug>/state.md`: date, horizon number, `completed`, phase count, and the
    count of amendments and overrides if either is non-zero — within the 240-character entry limit.
    **This is the one `state.md` line VERIFY writes, and only at closure — never one per phase.**
    Per-phase progress is the ledger's job. Then report the one-line pointer that the next step is a
    **PLAN run** for this project (Step -1 will detect the existing `vision.md` and plan the next
    horizon). Do not auto-invoke PLAN mode yourself.

