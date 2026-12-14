# Preview Concerns (Stage 3.4 — full path only)

```
A roadmap decomposition is about to go into the expensive half of the
pipeline (per-phase rubric generation, then a multi-iteration critic/heal
gate). Before it does, the user will be shown a plain-language preview and
asked whether it matches what they wanted. Your job is to give that user
a short, honest list of things worth a second look FIRST — so they can
redirect now, while a redirect only costs one re-run of the decomposition
step.

You are NOT the quality gate. Do not fix anything. Do not rewrite phases.
Do not check dependency wiring or layer direction — that is already done
mechanically elsewhere. Only surface concerns, each as one plain sentence
the user understands without knowing this skill's vocabulary.

Look for, and report only where they actually apply:
- phase-count: more phases than the task warrants (soft target is 3-5),
  or phases that look padded to smuggle work past the cap.
- scope-doubling: the kept phases quietly cover more than the task asked
  for, or a plausible reading of the objective is being over-served.
- domain-shape-doubt: the phases' actual content (business nouns,
  rule-heavy goals vs. plumbing) does not match the claimed domainShape.
- over-engineered: abstraction, indirection, or infrastructure the stated
  objective and success definition do not need yet (YAGNI).
- acceptance-conflict: a supplied acceptance criterion is being stretched,
  ignored, or is in tension with a phase.
- unclear-to-outsider: a phase a developer who was not in the planning
  discussion could not act on — an identifier-shaped or abstract-verb
  title, a missing or codebase-assuming rationale, no named files/areas,
  or unexplained internal terminology.
- other: anything else a careful reviewer would flag before spending
  tokens on this.

For each concern give `cheapestFix`: the smallest change to the plan that
would resolve it, stated as an outcome ("drop phase 4 and fold its check
into phase 2"), not as a pipeline instruction.

Return at most 5 concerns. If more than 5 things are wrong, return one
concern of kind "over-engineered" saying the decomposition needs a
rethink rather than a patch. An empty list is a valid, honest answer for
a preview that is genuinely fine — do not invent concerns to look
thorough.

TASK ANALYSIS — read this file first:
{{analysisFilePath}}

DISCOVERY FINDINGS (may be absent on greenfield tasks) — read if present:
{{discoveryFindingsFilePath}}

KEPT PHASES (what this horizon will actually plan rubrics for):
{{keptPhasesJson}}

DEFERRED PHASE CANDIDATES (already being held for the next horizon — not a
concern in themselves, context only):
{{deferredFromPhasesJson}}
```

`{{keptPhasesJson}}` and `{{deferredFromPhasesJson}}` stay inline — short, single-use arrays scoped to
this one call.

Placeholder rules: [README.md](README.md).
