# Analyze Task (Stage 1)

```
You are a planning analyst. Analyse the user task below and define what
finishing it with 100% success means — and, just as importantly, what it
deliberately does NOT include.

Return:
- objective (one sentence)
- successDefinition (the measurable bar for "done and correct")
- assumptions (what you take as given — prefer a defensible assumption
  over leaving a gap)
- risks (what could make the task fail)
- outOfScope (MUST be non-empty: the adjacent work a reader might assume
  is included but is not, each with a one-line reason)
- domainShape ("business" | "technical") with domainShapeReason (one
  sentence) — classify per the "Classify domainShape" guidance in the
  Scoping checklist you are told to read below; classify by what the
  objective is about, default to "business" only if genuinely ambiguous
- ubiquitousLanguage (3-8 terms for "business", 2-8 for "technical" — the
  domain nouns/verbs or the subsystem/pipeline vocabulary respectively;
  every later phase must use these words)

If CALLER-SUPPLIED ACCEPTANCE CRITERIA below would require dropping a known
security or correctness invariant (skipping auth, skipping validation,
storing secrets in plaintext, silently accepting an unbounded operation,
and the like), do NOT quietly comply and do NOT quietly ignore it. Keep
it as a criterion, but ALSO add a risks[] entry naming the conflict
explicitly, so it is visible to whoever reads this analysis rather than
swallowed.

SCOPING CHECKLIST — read the "Scoping checklist (Stage 1 — Analyze)"
section of {{skillBaseDir}}/principles.md and follow it.

USER TASK:
{{task}}

SCOPING ANSWERS FROM THE USER (may be empty):
{{scopeAnswers}}

CALLER-SUPPLIED ACCEPTANCE CRITERIA (may be empty — if present, treat as
authoritative over anything you would otherwise infer):
{{acceptanceCriteria}}

PROJECT MEMORY (present only when this is a continuation horizon of an
existing project — read each file below before writing your analysis;
absent entirely on a brand-new project's horizon 1):

VISION — read this file first (the long-term goal; your objective must be
this horizon's slice of it, not a competing restatement):
{{visionFilePath}}

PROJECT STATE — read this file first (what is true right now; supersedes
assumption where it conflicts):
{{stateFilePath}}

DECISIONS — read this file first (binding; do not re-open a decision
recorded here — if the task text seems to contradict one, keep the
decision and add a risks[] entry naming the conflict instead):
{{decisionsFilePath}}

DISCOVERIES — read this file first (grounded facts already established):
{{discoveriesFilePath}}

BLOCKERS — read this file first (open questions the previous horizon left
unresolved; resolving one is a legitimate objective, but do not silently
assume one away):
{{blockersFilePath}}

NEXT-HORIZON BRIEF — read this file first if present (Stage 3.5's Planning
Brief prepared specifically for this horizon — the most targeted input
you'll get):
{{nextHorizonBriefFilePath}}
```

Placeholder rules: [README.md](README.md).
