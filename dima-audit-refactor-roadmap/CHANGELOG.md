# dima-audit-refactor-roadmap — lineage

Forked from [dima-plan-roadmap-ddd-v2](../dima-plan-roadmap-ddd-v2/SKILL.md) to cover transformative
work (audit + refactor) instead of additive work (build a feature). The fork was requested with a
specific design already sketched — this file records what carried over unchanged, what was inverted,
and what was dropped, so the two skills don't drift apart silently.

## Carried over unchanged

- The critic → adversarial-verify (blocker-only by default) → healer quality gate, including the
  healer's split/merge allowance and the `needsRedecomposition` escape hatch that re-runs decomposition
  at most once per roadmap.
- "Mechanical before semantic": anything a script can check (dependency cycles, id existence, ordering,
  layer direction) is checked by the orchestrator, not asked of an LLM critic.
- Lite vs. full path selection, one `AskUserQuestion` round in Step 0, no re-asking.

## Inverted

- **v2's Stage 1.5 (Discovery) becomes this skill's Stage 1 (Audit) — and it's no longer optional.**
  v2 reads the repo to ground an invented plan and skips entirely on greenfield tasks; this skill's
  entire premise is that the repo IS the input, so Discovery-equivalent work always runs and produces
  the findings that drive everything downstream, rather than de-risking assumptions about them.
- **YAGNI is promoted from a per-phase gate to its own pipeline stage (Stage 2, Triage).** v2 applies
  four YAGNI gates while decomposing phases; this skill decides *before* decomposition even starts
  which findings are worth a phase at all, because the predictable failure mode of an LLM given a list
  of code smells is to want to fix all of them.
- **`domainShape` classification is dropped**, replaced by a user-chosen `focus` in Step 0
  (`ddd-layering` is one option among several, not the default lens). Audit/refactor work is inherently
  about the code as it exists, not about classifying a task's business-vs-technical nature.
- **Blast radius tightens from "small or medium" to "strictly small."** Refactor phases carry more
  regression risk per line touched than additive feature phases, since they change code with existing
  behavior and existing callers rather than adding new surface.
- **`rollbackPlan` becomes mandatory on every phase**, not just phases with an external effect (v2's
  `compensation` field is optional and only appears for migrations/schema changes/published contracts).
  Every refactor phase touches existing behavior, so every phase gets one.
- **The mechanical ordering check gains a second axis.** v2 mechanically checks layer direction only.
  This skill also mechanically checks Branch-by-Abstraction sequencing (seam before behavior change,
  migration before deletion) — the refactor-specific analogue of "arrows point inward."

## Dropped

- **`acceptanceCriteria` caller input and its conflict-surfacing machinery (v2.1).** There is no
  caller-supplied acceptance bar for an audit — the audit findings themselves are the input. If a
  future version needs to accept "known issues to prioritize" from the caller, revisit this rather than
  assuming the v2.1 machinery ports over unchanged.
- **`domain-shape-fit` rubric dimension and its force-escalation rule.** No analogous classification
  exists in this pipeline to misclassify.
- **Stage 2 "Gather Resources" (materials).** An audit doesn't need external materials gathered before
  it can run — it needs read access to the repo, which Stage 1 already has.
