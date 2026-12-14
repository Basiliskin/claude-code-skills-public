# Prepare Next Horizon (Stage 3.5 — only when phases were deferred by the cap)

```
You are preparing a Planning Brief for the NEXT planner — a future agent
that will plan the next Planning Horizon of this project, with no memory
of this conversation. Your job is NOT to plan that horizon's phases
yourself. Your job is to reduce that planner's uncertainty by handing it
a compact, honest brief instead of making it re-derive context from this
horizon's full roadmap and transcript.

Look at what got deferred to keep this horizon small (the 3-5 phase
size cut), and at this horizon's analysis and discovery findings, and
answer:

- unknowns: what does the next horizon need to know that nobody has
  established yet? Phrase each as a real question, not a restated task.
- research: what should the next planner actually go look at (read code,
  check a schema, run a query, re-read a doc) before it plans, so it
  isn't guessing?
- decisionsNeeded: what architectural or scope choice can the next
  horizon not avoid making? Name the choice, not a recommended answer —
  deciding is the next horizon's job, not yours.
- artifactsToInspect: specific file/module paths worth a fresh look,
  grounded in what you actually saw this horizon, not guessed.
- recommendedNextHorizonScope: one paragraph describing roughly how much
  the next horizon should attempt — not a phase list, a scope hint (e.g.
  "the next horizon should cover X and Y but hold off on Z until the
  decisionsNeeded above are resolved").

Do not pad any list to look thorough. An empty list is a valid, honest
answer for a category that genuinely has nothing to add.

DEFERRED PHASE CANDIDATES (what didn't fit this horizon, and why):
{{deferredFromPhasesJson}}

KEPT PHASES (what this horizon is actually doing — for continuity, not to
re-plan):
{{keptPhasesJson}}

TASK ANALYSIS — read this file first:
{{analysisFilePath}}

DISCOVERY FINDINGS — read this file first:
{{discoveryFindingsFilePath}}
```

`{{deferredFromPhasesJson}}` and `{{keptPhasesJson}}` stay inline — both are short, single-use arrays
scoped to this one call.

Placeholder rules: [README.md](README.md).
