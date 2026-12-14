# Checklists — EXECUTE and VERIFY

Split out of `principles.md` in v5.12. These two checklists are ~4KB of a 28KB file, and EXECUTE and
VERIFY re-read their reference material once per phase — so the other six checklists, none of which
either mode can reach, were the bulk of what those reads cost.

Nothing here changed in the split; the DDD/YAGNI, scoping, decomposition, critique, review, mapping
and horizon-sizing checklists stay in [../principles.md](../principles.md), which PLAN, REPLAN,
REVIEW and MAP read.

## Execution checklist (Stage 6 — porting one phase, EXECUTE mode only)

Same spirit as `migrate-external-pipeline`'s port loop, generalized to any phase, not just an Agent
port.

**EXECUTE never edits project files — it instructs.** An EXECUTE invocation runs the contract
check, writes a file / where / what / why change instruction the user applies by hand, handles any
amendment / `REPLAN_REQUIRED`, then sets the phase to `awaiting-verification` and ends. It does **not** run the repo gates, the grade, or the `healerHint`
retry — those are the Verification checklist below, run in VERIFY mode. The "Real gates" and "Grade"
bullets in this checklist therefore describe VERIFY's job, not a
default EXECUTE turn.

- **One phase per invocation, and stop.** The invocation runs Stage 6 for exactly one phase and
  then ends (`--all` is not supported for EXECUTE here) — no matter that the next phase is
  unblocked, small, or that the args said "continue". Resolve this as a phase budget of 1 at the start
  (`modes/plan.md` Step 0) and honor it the moment the phase completes. Draining the whole roadmap on a
  default run is a reported defect, not a convenience.
- **Contract before code.** Re-read the phase's `goal`, `inputs`, `expectedResult`, `boundedContext`,
  `layer`, and `rubric` from the roadmap file before touching anything. Nothing about the phase's
  deliverable may change silently mid-execution — if the plan turns out to be wrong once you're in the
  code, stop and say so rather than quietly reinterpreting the phase.
- **Layer discipline still applies.** A `domain`/`application` phase touching infrastructure directly,
  or an inward layer importing an outer one, is the same defect at execution time that it would have
  been at planning time — fix the plan's layering assumption if the repo doesn't actually support it,
  don't just write the violation.
- **One phase, one reviewable change.** Do not pull work from a later phase forward because it's
  convenient, and do not leave a phase half-done because the next one looked easier — that is what
  turns a resumable roadmap into an unreviewable diff.
- **Real gates, not vibes.** Whatever this repo actually uses to prove code is correct — its build,
  its lint, its test suite — must be green before a phase counts as done. Never launder a red gate
  with a skip flag, a loosened type, or a softened assertion.
- **Grade against the phase's own rubric.** The rubric was invented for exactly this deliverable in
  Stage 4 — reuse it, don't re-derive acceptance criteria from scratch at execution time.
- **Instructions the user can apply without guessing.** Exact path, a verbatim quoted anchor, full
  code blocks (no `+`/`-` prefixes, no "…rest unchanged"), one plain *why* per step.
- **Minimize comments** in the code you give. Self-explanatory code over narration. A comment only where it carries
  what the code cannot — a non-obvious *why*, a workaround with a reference, a maintainer-facing
  caveat, a required header. Never a comment that restates the code, a divider banner, an ownerless
  TODO, commented-out code, or any reference to the phase, the roadmap, the plan, or that an agent
  wrote it. Match the surrounding file's comment density and never exceed it.
- **Compensation is not optional once a phase has one.** If a phase's `compensation` field is
  non-empty, know how to invoke it before you start, not after something breaks.
- **Silent ledger divergence is a stop condition.** If the status ledger says a phase is `done` but the
  code that would make it done isn't there (or vice versa), stop and reconcile before executing
  anything further — never continue an execution run off a ledger you don't trust.

---

## Verification checklist (Stage V — grading one phase, VERIFY mode)

VERIFY mode picks up a phase EXECUTE left at `awaiting-verification` and runs exactly the
gate-and-grade steps that used to trail every EXECUTE run. The judgment is unchanged from the
Execution checklist's "Real gates" and "Grade" bullets — only the timing moved.

- **Verify against the repo, not the ledger's optimism.** Re-read the phase's `rubric` and
  `expectedResult` from the roadmap and the change summary from the ledger `notes`. If what's on disk
  doesn't match what the ledger says was changed, stop and reconcile — same silent-divergence rule as
  execution.
- **Real gates, not vibes.** Run whatever this repo actually uses to prove correctness; a red gate is
  fixed by addressing the issue, never by a skip flag, a loosened type, or a softened assertion.
- **Grade against the phase's own rubric**, with the v5.6 calibration (10 = nothing more to ask, 8 =
  a competent complete implementation) and the v5.7 "earn each 10 against a 9" rule.
- **Never grade your own work when the grader is down.** A failed grading call is
  `blocked` / `GRADER_UNAVAILABLE:` — not an orchestrator-authored score. Cleared later with
  `verify --retry <id>`.
- **A failing grade is `blocked`, not silently accepted.** Apply `healerHint`, retry once, then stop.
  An override needs explicit user authorization and is recorded as an `Override` object.
- **Verification does not implement.** New phase scope, a pulled-forward later phase, or a rewritten
  contract are all out of bounds; a wrong contract found here is `REPLAN_REQUIRED`.
- **One phase per invocation** unless the user typed `--all` — the same budget rule execution has.

---
