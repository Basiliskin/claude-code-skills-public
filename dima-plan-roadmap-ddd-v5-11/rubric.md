# Roadmap quality rubric (v2)

This is the contract for the Stage 5 quality gate. An issue FAILS when `pass === false` or
`score < minScore`, and reaches the healer if it's a `major` (always) or a `blocker` that survives
adversarial verification (see `modes/plan-gate.md` Stage 5). Dimensions marked are new or changed in the
DDD/YAGNI successor to `dima-plan-roadmap-ddd`; marks a further patch responding to a
follow-up critique of misclassification risk, healer over-constraint, and acceptance-criteria
over-trust (see `CHANGELOG.md`). One dimension, `domain-shape-fit`, is force-escalated to `blocker`
by the orchestrator on any failure regardless of the severity the critic assigns it — noted at that
dimension.

## Who reads what

The **critic subagent** reads this file in full — every dimension's rule, pass criteria, and failure
examples are its scoring contract. The **PLAN orchestrator** does not: its only rubric-dependent step
is computing failing issues itself (`pass === false` or `score < minScore`), which needs the
minScore table below and nothing else. Read just that table in PLAN mode. REVIEW mode reuses the
full rubric verbatim and does read the whole file.

## minScore table (orchestrator-facing)

| dimensionId | minScore | Notes |
|---|---|---|
| `phase-blast-radius` | 7 | Escalate to `blocker` when a phase bundles multiple deliverables |
| `phase-measurable-result` | 7 | |
| `valid-dependencies` | 8 | Existence/cycles/layer direction already checked mechanically; any remaining issue is semantic |
| `ddd-boundaries` | 7 (`business`) / 5 (`technical`) | Bar depends on `analysis.domainShape` |
| `domain-shape-fit` | 7 | **Any** failure is force-escalated to `blocker` regardless of the severity the critic assigned |
| `yagni-scope` | 7 | |
| `testable-rubrics` | 7 | |
| `resources-gathered` | 6 | |
| `grounded-in-discovery` | 6 | Only scored when `discoveryFindings` is non-empty; unscored is not a failure |
| `respects-repo-guards` | 7 | Only scored when `repoGuards` is non-empty; unscored is not a failure. Escalate to `blocker` when a phase plans to bypass a guard the task did not ask to change |
| `success-coverage` | 7 | |

An issue whose `dimensionId` matches no row above also fails (§ Stage 5 step 2).

## phase-blast-radius (minScore 7)

- **Label:** Phases are small or medium blast radius
- **Rule:** Every phase is independently reviewable with exactly one deliverable.
- **Pass criteria:** Each phase blastRadius is "small" or "medium"; each phase `expectedResult` names
  exactly one checkable artifact; `inputs` has 4 entries or fewer.
- **Small-slice phases pass.** A phase with `layer: "cross-cutting"` whose `rationale` says it is
  one small slice across layers (one feature's domain rule, use case and adapter, or one tool planned
  from a template horizon) has one deliverable — the working slice. Judge it on size (≤10
  `filesAffected`, roughly ≤250 changed lines), not on the number of layers it touches, and do not
  fail `ddd-boundaries` for it either: the boundaries inside it are enforced by the repo's lint rules
  and the phase's own rubric.
- **Escalate to `blocker`** when a phase bundles multiple deliverables — this defeats the
  reviewability the whole horizon model depends on, the same way a dependency cycle defeats ordering.
- **Failure examples:** A single phase that builds the API, UI, and tests together; an `expectedResult`
  that enumerates 3+ distinct modules/types/files built together; one phase delivering both a port and
  its adapter; an `inputs` list naming 5+ prerequisites; a phase that creates or grows one
  monolithic stylesheet (or fixtures/constants/types file) past ~400 lines, or routes several
  components' styles into a single file, instead of planning a directory split.

## phase-measurable-result (minScore 7)

- **Label:** Each phase has a measurable expected result
- **Rule:** Every phase expectedResult is concrete and verifiable without guessing what "done" means.
- **Pass criteria:** expectedResult names a checkable artifact or observable outcome; none vague.
- **Failure examples:** expectedResult is "make it better"; a phase with no expectedResult.

## valid-dependencies (minScore 8)

- **Label:** Dependencies form a valid ordering
- **Rule:** Every dependsOn id references an existing phase, there are no cycles, order is consistent
  with dependencies, and (business-shaped phases) dependency direction respects layer order.
- **Mechanical pre-check (orchestrator, not the critic):** id existence, cycle detection, and layer
  direction (exact layer ranks in `modes/plan-gate.md`'s Assemble step) are all checked and fixed before Stage 5
  runs. The critic scores this dimension only on what survives that check — i.e., dependencies that
  are structurally valid but conceptually wrong (a phase depends on something it doesn't actually
  need, or the wrong phase in a valid chain).
- **Pass criteria:** No dependency exists purely to satisfy this dimension without being load-bearing
  for the phase's `inputs`.
- **Failure examples:** A phase declares `dependsOn` on a phase whose output it never uses in `inputs`
  (structurally fine, semantically wrong — this is what's left for the critic to catch).

## ddd-boundaries (minScore 7, business-shaped tasks; minScore 5, technical-shaped tasks)

- **Label:** Phases respect domain boundaries and dependency direction
- **Rule (business):** Each phase sits in exactly one bounded context, declares a layer, never
  depends on an outer-layer phase (mechanically pre-checked, see above); the roadmap speaks the
  analysis's ubiquitous language throughout.
- **Rule (technical):** Each phase sits in exactly one subsystem/pipeline stage and declares a layer;
  it is not scored on bounded-context purity or business vocabulary, only on whether it fights the
  pipeline's real structure.
- **Pass criteria (business):**
  - Every phase has a boundedContext and a layer, and touches only that one context.
  - Where a phase needs I/O for a domain concept, the contract (port) lands in the inner phase and
    the adapter in a later outer phase.
  - No port/repository exists for a pure infrastructure mechanism with no name in the ubiquitous
    language.
  - Phase names, goals and expectedResults use the terms defined in analysis.ubiquitousLanguage.
- **Pass criteria (technical):**
  - Every phase has a boundedContext (subsystem name) and a layer.
  - No phase invents a bounded-context/business framing the task never asked for (over-application is
    also a failure of this dimension, not just under-application).
- **Failure examples:** A phase named "Users & billing & notifications" spanning three contexts; a
  domain-layer phase that dependsOn an infrastructure phase (business); a `RedisLockRepository`
  dressed as a domain repository (business); a "make the build faster" roadmap that invents
  `BuildAggregateRoot` and `BuildDomainEvent` types nobody asked for (technical, over-application).

## domain-shape-fit (minScore 7, any failure force-escalated to `blocker` by the orchestrator)

- **Label:** The claimed domainShape actually matches the roadmap's content
- **Rule:** `analysis.domainShape` is checked against what the phases actually describe, not accepted
  as given. A `technical` classification is wrong if the phases are substantively about business
  entities, rules, or workflows — and a wrong classification means the roadmap was decomposed and
  scored under the wrong checklist, silently forgoing bounded-context/layer protection real domain
  logic needed.
- **Why this is force-escalated, not left to the critic's own severity call:** the critic assigns
  severity per the usual blocker/major/minor definitions, but a misclassification isn't "costly
  rework" (major) — it's a category error that made every other dimension score against the wrong
  bar. The orchestrator overrides the critic's severity to `blocker` whenever this dimension fails,
  regardless of what the critic said.
- **Pass criteria:**
  - No phase goal, input, or expectedResult reads as a business rule, entity, or workflow decision
    (approval, entitlement, pricing, authorization) while `domainShape` is `technical`.
  - No phase forces business-domain framing onto a task that is genuinely about machinery while
    `domainShape` is `business` (the inverse error — less dangerous, but still a fit failure).
- **Failure examples:** `domainShape: "technical"` on a roadmap whose phases are "compute subscription
  proration," "apply refund eligibility rules," "gate feature access by plan tier" — these are
  business rules wearing a technical label, and the roadmap has no bounded-context or layer protection
  around them as a result.

## yagni-scope (minScore 7)

- **Label:** The plan does only what the task needs
- **Rule:** Every phase traces to the objective or a named risk, nothing is built speculatively, and
  what the plan deliberately excludes is stated.
- **Pass criteria:** `deferred` is non-empty with reasons; no phase exists solely for a
  one-implementation abstraction, an unflipped flag, or a one-plugin plugin system; no phase could be
  dropped without blocking another phase or the objective; no trivial I/O wrapped in ports/factories.
- **Failure examples:** A "build a generic plugin architecture" phase for one integration; `deferred`
  empty; a config layer no success criterion depends on.

## testable-rubrics (minScore 7)

- **Label:** Per-phase rubrics are testable and reflect real acceptance criteria
- **Rule:** Each phase carries 3-6 rubric dimensions with concrete pass criteria and an integer
  minScore an executor can apply by inspecting the deliverable. If the caller supplied
  `acceptanceCriteria`, at least one dimension per relevant phase must derive from them —
  and no dimension that guards a known security or correctness invariant may be dropped or weakened
  just because the supplied criteria didn't mention it.
- **Pass criteria:** 3-6 dimensions per phase; each checkable with a minScore; none merely restates
  the phase goal; supplied acceptance criteria are represented, not overridden by invented
  architectural preferences; a supplied criterion that would otherwise remove a
  security/correctness check leaves that check in place, with the conflict named in the dimension's
  `ruleStatement` instead of silently dropped.
- **Failure examples:** A phase with an empty rubric; a dimension that says "the phase achieves its
  goal"; a payment-authorization phase whose rubric scores architecture purity while the caller's
  supplied criterion "must be idempotent under retries" appears nowhere; an
  auth-enforcement dimension quietly missing from a login-flow phase's rubric because the caller's
  acceptance criteria only mentioned "fast and simple," with no risk flagged anywhere.

## resources-gathered (minScore 6)

- **Label:** Required materials cover phase inputs — and don't duplicate discovery
- **Rule:** Materials a phase consumes as inputs are represented in requiredMaterials, every listed
  material is consumed by some phase, and nothing here duplicates a `discoveryFindings` entry.
- **Pass criteria:** Every external input a phase needs appears in requiredMaterials; each material
  explains why it's needed and how to acquire it; no material sits unconsumed; no material re-lists
  something discovery already established as fact.
- **Failure examples:** A phase consumes a dataset absent from requiredMaterials; requiredMaterials
  lists "confirm the existing schema" when discoveryFindings already read and stated the schema.

## grounded-in-discovery (minScore 6, only scored when discoveryFindings is non-empty)

- **Label:** The plan is consistent with what discovery actually found
- **Rule:** No phase assumes something a discovery finding contradicted; every discovery finding with
  a stated `implication` is reflected in at least one phase's `inputs`, `goal`, or the `deferred` list.
- **Pass criteria:** Cross-reference each discoveryFindings entry against the phases — an
  `implication` that changes scope must show up somewhere in the roadmap.
- **Failure examples:** Discovery found "no queue infrastructure exists in this repo" but a phase's
  goal is "wire the new event onto the existing queue"; a finding with a clear implication that no
  phase, material, or deferred entry addresses.

## respects-repo-guards (minScore 7, only scored when repoGuards is non-empty)

- **Label:** Every phase can land with the repo's hooks and guards switched on
- **Rule:** No phase needs an edit, import, file, or commit that a recorded `repoGuards` entry blocks;
  whatever a guard requires of the change is part of the phase; no phase disables or bypasses a guard
  unless the task itself asked for that guard to change.
- **Pass criteria:** Every phase whose `filesAffected` falls under a guard's `paths` has a `guardNotes`
  entry for that guard saying how it complies, and its `changes` are consistent with that note; no
  `changes` bullet uses `--no-verify`, a lint-disable, a hook/config edit, or a permissions change to
  get past a guard; no rubric `passCriteria` can only be met by breaking a guard; no `guardNotes` entry
  is marked `UNRESOLVED` without the collision also appearing in `analysis.risks`.
- **Escalate to `blocker`** when a phase plans to bypass or disable a guard the task did not ask to
  change, or when a phase's deliverable is something a blocking guard will refuse outright — the
  executor would be stopped by the repo, or worse, would switch the guard off to get through.
- **Failure examples:** A phase edits files under a directory a `PreToolUse` hook rejects edits to; a
  `domain`-layer phase whose `changes` import from a path the lint boundary rule forbids; a phase that
  hand-edits a file a hook regenerates; a phase adding a source file with no test where pre-commit
  requires one, and no test in `changes`; "commit with `--no-verify`" as a step.

## success-coverage (minScore 7)

- **Label:** Success criteria cover the objective
- **Rule:** The roadmap successCriteria collectively satisfy the task objective and its success
  definition, without contradicting the deferred list.
- **Pass criteria:** successCriteria map back to the stated objective; completing all phases would
  meet every success criterion; no success criterion depends on work the roadmap deferred.
- **Failure examples:** successCriteria omit a core part of the objective; a criterion requires a
  capability listed in `deferred`.
