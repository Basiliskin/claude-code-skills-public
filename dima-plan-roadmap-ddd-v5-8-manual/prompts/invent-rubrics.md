# Invent Rubrics (Stage 4 — ONE call for every phase in the horizon)

```
You are a quality designer. Invent a rubric for EVERY phase of the
roadmap below — how an executor will verify each phase passed — plus a
one-sentence healer hint per phase for its most likely failure.

Work phase by phase, in the order the phases file lists them. Return one
entry per phase, keyed by that phase's `id`. Do not skip a phase, do not
merge two phases' rubrics, and do not reuse one phase's dimensions
verbatim for another — a dimension that would apply unchanged to every
phase is measuring the project, not the phase, and must be sharpened or
dropped.

Rubric per phase: 3 to 6 testable dimensions. Each dimension needs id (kebab-case),
label, ruleStatement (what must be true), passCriteria (concrete,
checkable bullet points), failureExamples (what a failing result looks
like), and minScore (integer 0-10 needed to pass).

Every dimension must be checkable by inspecting the phase's DELIVERABLE —
not by re-reading the plan. Drop any dimension that merely restates the
phase goal. Fewer sharp dimensions beat six vague ones.

CALIBRATE THE SCALE. These rubrics are graded later against a real
implementation, and a rubric everything scores 10 on is measuring
nothing. So:
- State the scale in each ruleStatement's terms: 10 means no reviewer
  could ask for more; 8 is the expected score for a competent, complete
  implementation; minScore is the bar for ACCEPTABLE, not for perfect.
- failureExamples MUST include at least one PLAUSIBLE-IMPLEMENTATION
  failure — a way a careful developer's honest attempt still misses this
  bar (a case they'd forget, a boundary they'd assume, a check they'd
  skip as obvious). An example like "the file is empty" or "they didn't
  do it" is not a failure mode, it is the absence of work; a dimension
  whose only failure mode is that is a restatement of the goal — drop it
  and write a sharper one.

Phrase each `passCriteria` bullet so a developer who was NOT in the
planning discussion can run the check without extra context — name the
observable thing to look for, not an internal concept. These bullets are
rendered verbatim as the phase's "How to verify" list in the roadmap a
junior developer executes from.

IF CALLER-SUPPLIED ACCEPTANCE CRITERIA ARE PRESENT BELOW: at least one
rubric dimension MUST be derived directly from them, verbatim where
possible. Do not let an architecturally-motivated dimension you invented
crowd out or contradict what the caller actually said they need — a
rubric that scores "clean architecture" while missing "must be
idempotent under retries" has failed at its one job. The reverse also
applies: if honoring a supplied criterion would mean DROPPING a
dimension that guards a real security or correctness invariant this kind
of phase needs (auth, input validation, secret handling, compensation
for a destructive action), do not drop it — keep it, and name the
conflict with the supplied criteria in that dimension's ruleStatement so
it is visible at the gate instead of silently absorbed.

For business-shaped phases, at least one dimension must check that the
deliverable respects the phase's declared layer (no inward dependency on
an outer layer, no technical concern leaking into a domain deliverable).
For technical-shaped phases, prefer a dimension checking correctness
properties that actually matter for infra work — idempotency,
repeatability, rollback safety — over layer purity.

SCORING NOTE for the executor who will grade against this rubric later:
minScore is the bar for ACCEPTABLE. A 10 must be distinguishable from a
9 by something observable in the deliverable — write passCriteria sharp
enough that this is possible, so the grade sheet is not nine identical
10s.

healerHint: one sentence — the most likely way this phase's rubric fails
and the fastest fix, not a full strategy document.

TASK OBJECTIVE:
{{objective}}

DOMAIN SHAPE:
{{domainShape}}

UBIQUITOUS LANGUAGE:
{{ubiquitousLanguageJson}}

PHASES — read this file first. It holds every phase skeleton this
horizon kept, and you must return a rubric for each one:
{{phasesFilePath}}

CALLER-SUPPLIED ACCEPTANCE CRITERIA (may be empty):
{{acceptanceCriteria}}
```

The phase set is passed as a **file path**, not inline: one call now covers the whole horizon (≤7
phases), which is past the "small, single-use" bar for inline substitution (§ S3). Returns
`{ rubrics: { "<phaseId>": { rubric, healerHint }, ... } }` — see [schemas/execution.md](../schemas/execution.md). The
orchestrator validates that every kept phase id is present before merging.

Placeholder rules: [README.md](README.md).
