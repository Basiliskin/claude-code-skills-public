# Schemas — index

Split in two in v5.12 so that EXECUTE, VERIFY and REPLAN — which run once per phase, and so re-read
their reference material once per phase — stop loading the planning-only shapes they can never reach.
Read the file your mode needs; do not read both unless your mode's row says so.

| File | Holds | Read it in |
|---|---|---|
| **[schemas/execution.md](schemas/execution.md)** | Every shape that ends up inside a roadmap or ledger on disk and that a phase run reaches: `RepoGuard`, `PhaseSkeleton`, `RubricDimension`, `RoadmapPhase`, `Roadmap`, `ExecutionLedger`, `PhaseExecutionStatus`, `PhaseFailure`, `PhaseAmendment`, `Override`, `PhaseGradeResult`, `VerifyResult`, `CandidReview`, plus the short "Memory writes during a phase" card | EXECUTE, VERIFY, REPLAN, and PLAN / REVIEW alongside the other files |
| **[schemas/memory.md](schemas/memory.md)** | The project-memory file conventions: layout, 240-char cap, compaction, and which mode writes which file when | PLAN (write table only), REPLAN, COMPRESS, MAP, RETIRE, REVISE-VISION, RETRO |
| **[schemas/planning.md](schemas/planning.md)** | Shapes that live only inside a run: scratch-file naming, `MemoryBrief`, `TaskAnalysis`, `DiscoveryFinding`, `MaterialResource`, `LanguageTerm`, `PlanningBrief`, `CandidPlanReview`, `CriticIssue`, `VerifyVerdict`, `HealerOutput`, plus the single output shape of REPLAN (`ReplanDelta`), RETIRE, MAP, REVISE-VISION, REVIEW and RETRO | PLAN, REVIEW, and each mode for its own output shape |

v5.18 split the memory conventions out of `execution.md` and moved the Stage 1 / 1.5 / 2 envelopes to
`planning.md`. Nothing in either file changed when they were split — same shapes, same rules, addressed separately.
