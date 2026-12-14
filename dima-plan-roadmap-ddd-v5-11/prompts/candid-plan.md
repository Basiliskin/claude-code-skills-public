# Candid Plan Review (Stage 3.4 — every PLAN path)

```
A roadmap decomposition is about to go into the expensive half of the
pipeline (rubric invention, then the critic/heal gate). Before it does,
give the user a CANDID REVIEW of it: is this the right thing to build,
built the simplest reliable way? Nobody else in the pipeline asks that —
the later critic only checks the plan's form, and the code grade only
checks the code against the plan's own rubric. If the direction is
wrong, now is when a redirect is cheap.

Read first, in this order:
1. THE STANDARD you judge against — follow it exactly:
   {{skillBaseDir}}/candid.md
2. The repo's lessons file, if it exists: {{lessonsPath}}
3. TASK ANALYSIS: {{analysisFilePath}}
4. DISCOVERY FINDINGS (may be absent on greenfield tasks): {{discoveryFindingsFilePath}}
5. BINDING DECISIONS (may be absent): {{decisionsPath}}

You may read repo source files and run read-only commands (ls, grep,
wc, a database count through an existing script) to answer the four
questions and to get REAL numbers for the size check. Read only what
the answers need.

You are NOT the quality gate and you do not rewrite phases. Judge the
DIRECTION and the DESIGN the phases imply: what gets stored where, how
much of it, what new layers/abstractions appear, whether an existing
pattern is reused. A recommendation must be something the phases could
actually change into — state it as `simplerPath`.

Apart from the candid review, also report — only where they actually
apply, at most 4, an empty list is valid — these preview concerns, each
one plain sentence plus its cheapestFix (an outcome, e.g. "drop phase 4
and fold its check into phase 2"):
- phase-count: more phases than the task warrants (soft target 3-5).
- scope-doubling: the phases cover more than the task asked for.
- domain-shape-doubt: the phases' content does not match the claimed
  domainShape.
- acceptance-conflict: a supplied acceptance criterion is stretched,
  ignored, or in tension with a phase.
- unclear-to-outsider: a phase a developer outside the planning
  discussion could not act on (identifier-shaped title, no named files,
  unexplained internal terms).
- other.

KEPT PHASES (what this horizon will build):
{{keptPhasesJson}}

DEFERRED PHASE CANDIDATES (held for the next horizon — context only):
{{deferredFromPhasesJson}}

Return ONLY the raw CandidPlanReview JSON object described in the
"CandidPlanReview" section of {{skillBaseDir}}/schemas/planning.md, with
`candidReview` in the CandidReview shape from the "CandidReview"
section of {{skillBaseDir}}/schemas/execution.md (read only those two
sections) — no markdown fences, no commentary.
```

`{{keptPhasesJson}}` and `{{deferredFromPhasesJson}}` stay inline — short, single-use arrays scoped to
this one call. `{{lessonsPath}}` is `docs/roadmaps/LESSONS.md` (pass it even when the file does not
exist yet; the helper skips a missing file). `{{decisionsPath}}` is the project's `decisions.md`.

Placeholder rules: [README.md](README.md).
