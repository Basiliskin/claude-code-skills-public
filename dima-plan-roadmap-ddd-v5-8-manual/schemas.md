# Schemas — index

Split in two in v5.12 so that EXECUTE, VERIFY and REPLAN — which run once per phase, and so re-read
their reference material once per phase — stop loading the planning-only shapes they can never reach.
Read the file your mode needs; do not read both unless your mode's row says so.

| File | Holds | Read it in |
|---|---|---|
| **[schemas/execution.md](schemas/execution.md)** | The project-memory file conventions, and every shape that ends up inside a roadmap or ledger on disk: `TaskAnalysis`, `DiscoveryFinding`, `MaterialResource`, `LanguageTerm`, `PhaseSkeleton`, `RubricDimension`, `RoadmapPhase`, `Roadmap`, `ExecutionLedger`, `PhaseExecutionStatus`, `PhaseAmendment`, `Override`, `PhaseGradeResult` | EXECUTE, VERIFY, REPLAN, COMPRESS (memory section only), MAP / RETIRE / REVISE-VISION (memory section only) — **and** PLAN / REVIEW alongside the other file |
| **[schemas/planning.md](schemas/planning.md)** | Shapes that live only inside a run: scratch-file naming, `PlanningBrief`, `PreviewConcerns`, `CriticIssue`, `VerifyVerdict`, `HealerOutput`, plus the single output shape of REPLAN (`ReplanDelta`), RETIRE, MAP, REVISE-VISION and REVIEW | PLAN, REVIEW, and each mode for its own output shape |

Nothing in either file changed when they were split — same shapes, same rules, addressed separately.
