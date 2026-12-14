# Refactor roadmap quality rubric

This is the contract for the Stage 5 quality gate. An issue FAILS when `pass === false` or
`score < minScore`, and reaches the healer if it's a `major` (always) or a `blocker` that survives
adversarial verification (see SKILL.md Stage 5). Unlike `dima-plan-roadmap-ddd-v2`'s rubric, every
dimension here is shaped around one question: **would executing this roadmap, in order, ever leave the
codebase broken or worse off than before the refactor started?**

## phase-blast-radius (minScore 8) **mechanized**

- **Label:** Every phase is strictly small blast radius
- **Rule:** Each phase is independently reviewable with exactly one deliverable and `blastRadius ===
  "small"`.
- **Mechanical pre-check (orchestrator, not the critic):** `blastRadius` literal value and
  single-deliverable phrasing are checked before Stage 5 runs; a phase claiming anything but `"small"`
  is rejected before the critic ever sees it. The critic scores only what survives — i.e. a phase that
  claims small but visibly bundles two deliverables in its `expectedResult`.
- **Pass criteria:** `expectedResult` names exactly one artifact or observable outcome.
- **Failure examples:** `expectedResult` reads "extract the interface and also migrate two callers."

## rollback-safety (minScore 8)

- **Label:** Every phase's rollback plan would actually work
- **Rule:** `rollbackPlan` is non-empty (mechanically pre-checked) and, given what later phases in the
  roadmap do to the same `targetCode`, actually restores prior behavior if invoked.
- **Pass criteria:** The rollback plan names a concrete action; nothing later in the phase order makes
  that action insufficient (e.g. reverting a seam-introduction commit after the old path has already
  been deleted three phases later is not a working rollback for phase 1 in isolation, but is fine if
  understood as "roll the whole chain back together" — the plan must say which).
- **Failure examples:** `rollbackPlan: "revert"` with no indication of what state that restores once
  later phases have already landed; a deletion phase whose rollback plan doesn't mention restoring the
  deleted code from version control.

## seam-and-sequence-safety (minScore 8) **mechanized, dependency-safety**

- **Label:** Behavior changes follow a seam; deletions follow a migration
- **Rule:** No phase changes behavior in `targetCode` before a phase that introduced a seam/test
  around that code (unless justified by pre-existing coverage), and no phase deletes code before the
  phase(s) that migrated its callers.
- **Mechanical pre-check (orchestrator, not the critic):** ordering and `dependsOn` for overlapping
  `targetCode` are checked and fixed or flagged before Stage 5 runs. The critic scores only what
  survives — i.e. an ordering that is structurally valid but where the "safety" is illusory (the seam
  phase added a test that doesn't actually exercise the behavior about to change).
- **Pass criteria:** Every seam phase's `expectedResult` demonstrably covers what the following
  behavior-change phase alters.
- **Failure examples:** A seam phase that adds an interface but no characterization test, followed by
  a phase that changes the implementation's actual behavior with nothing verifying it didn't regress.

## dependency-safety (minScore 8, any failure escalated to `blocker`)

- **Label:** No destructive action precedes what makes it safe
- **Rule:** A phase that deletes data, a schema, a public API, or a code path never lands before the
  phase verifying the migration away from it succeeded. This is the single failure mode this pipeline
  exists most to prevent, alongside `seam-and-sequence-safety` above — where that dimension is the
  mechanical ordering check, this one is the critic's judgment call on whether the *verification* the
  ordering depends on is real, not just present.
- **Pass criteria:** Every deletion/breaking-change phase's `dependsOn` includes a phase whose
  `rubric` actually verifies the migration (not just schedules it), and any breaking change to a
  public/external-facing API states a deprecation window or migration path for callers outside
  `target`.
- **Failure examples:** A phase deletes an old code path relying on a migration phase whose rubric only
  checks "the new code compiles," never "callers were confirmed moved."

## scope-discipline (minScore 7)

- **Label:** Each phase fixes one thing, and only what triage approved
- **Rule:** A phase addresses findings that were actually marked `approved` in Stage 2's triage, does
  not fold in unrelated cleanup (a library upgrade, a reformat, a second unrelated architectural fix)
  it happened to notice while touching the file, and does not resurrect a finding Stage 2 deferred.
- **Pass criteria:** `addressesFindings` is non-empty and every id is in the approved set; the phase's
  `goal` and `expectedResult` describe one remediation, not two.
- **Failure examples:** A phase named "fix the layer inversion and upgrade the ORM while we're in
  here"; a phase whose `addressesFindings` references a finding Stage 2 explicitly deferred.

## yagni-triage-defensibility (minScore 7)

- **Label:** The triage decisions are actually defensible, not rubber-stamped
- **Rule:** Every `approved` decision traces to a real signal (bug history, active change pressure, a
  stated `focus`/constraint, active spread) named in its `reason` — not just "this is technically
  wrong." Every `deferred` decision has a reason, not a blank.
- **Pass criteria:** No `approved` entry whose `reason` is just a restatement of the finding's
  `description`; no finding missing a decision entirely.
- **Failure examples:** `reason: "it violates DDD"` with no mention of why it's worth fixing now versus
  the many other things that also technically violate DDD; a finding present in `auditFindings` with no
  matching `triage` entry.

## rollback-and-regression-rubrics (minScore 7)

- **Label:** Per-phase rubrics actually catch a regression
- **Rule:** Each phase carries 3-6 rubric dimensions, and at least one is regression-shaped: "the
  existing test suite passes unmodified" or, for a deletion phase, "the old path is fully removed and
  CI is green" — never a dimension that only judges architectural taste.
- **Pass criteria:** At least one dimension per phase names a concrete regression check; none merely
  restates the phase goal.
- **Failure examples:** A phase's entire rubric is "the code follows Branch by Abstraction correctly" —
  true or false, that never catches a behavior regression.

## success-coverage (minScore 7)

- **Label:** Success criteria cover every approved finding
- **Rule:** `successCriteria` collectively account for every finding Stage 2 approved, and nothing in
  `successCriteria` depends on a finding that ended up in `deferred`.
- **Pass criteria:** Every `approved` finding id appears in at least one phase's `addressesFindings`,
  and by extension in the roadmap's coverage; no success criterion needs deferred work to be true.
- **Failure examples:** Triage approved a finding that no phase ever addresses; a success criterion
  implicitly requires a deferred fix.
