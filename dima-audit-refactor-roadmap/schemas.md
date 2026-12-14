# dima-audit-refactor-roadmap JSON shapes

The orchestrator validates every subagent response against the matching shape. All fields are
required unless marked optional.

## AuditFinding (Stage 1 output, per finding)

```json
{
  "id": "kebab-case string",
  "location": "string — file or module path",
  "lineRange": "string (optional) — e.g. '42-88'",
  "violationType": "string — e.g. Layer Inversion, God Class, Duplication, Blast-Radius Risk, Missing Interface, Security, Performance",
  "description": "string — what is wrong",
  "impact": "string — why it matters",
  "evidence": "string — the concrete thing observed: an import line, a count, both duplicate locations",
  "severityHint": "low | medium | high",
  "lastTouched": "string (optional) — ISO date, attached by the orchestrator via git log, not by the agent"
}
```

Stage 1 output envelope: `{ "auditFindings": [AuditFinding, ...], "areasSkipped": ["string", ...] }`.
`auditFindings` may be empty (a genuinely clean target). `lastTouched` is filled in by the
orchestrator after Stage 1 returns, not by the Audit Agent itself.

## TriageDecision (Stage 2 output, per finding)

```json
{
  "findingId": "string — matches an AuditFinding.id",
  "decision": "approved | deferred",
  "reason": "string"
}
```

Stage 2 output envelope: `{ "triage": [TriageDecision, ...] }`. Exactly one entry per finding from
Stage 1 — no finding may be left undecided.

## RefactorPhaseSkeleton (Stage 3 output, per phase)

```json
{
  "id": "kebab-case string",
  "order": 0,
  "name": "string",
  "goal": "string",
  "targetCode": "string — file/module this phase touches",
  "refactorStrategy": "introduce-seam | branch-by-abstraction | strangler-fig-route | extract-and-test | delete-dead-code | other",
  "layer": "domain | application | infrastructure | interface | cross-cutting | n/a",
  "blastRadius": "small",
  "inputs": ["string"],
  "expectedResult": "string — the single deliverable",
  "dependsOn": ["phase ids"],
  "rollbackPlan": "string — mandatory, minimum 'revert the commit'",
  "addressesFindings": ["finding ids — non-empty, must be findings Stage 2 marked approved"]
}
```

`blastRadius` accepts only the literal `"small"` — any other value fails validation and the phase must
be sent back to Stage 3 for a split.

Stage 3 output envelope:

```json
{
  "phases": [RefactorPhaseSkeleton, ...],
  "deferredFromPhases": ["string — candidate phase + which decomposition rule it failed"]
}
```

Minimum 1 phase unless `triage` approved zero findings, in which case `phases: []` is valid and the
roadmap short-circuits to a report with no remediation to execute.

## RubricDimension

```json
{
  "id": "kebab-case string",
  "label": "string",
  "ruleStatement": "string",
  "passCriteria": ["string"],
  "failureExamples": ["string"],
  "minScore": 7
}
```

`minScore` is an integer 0–10. Stage 4 output envelope (per phase):

```json
{ "rubric": [3 to 6 RubricDimension, at least one regression-shaped], "healerHint": "string" }
```

## RemediationPhase

RefactorPhaseSkeleton + `rubric` + `healerHint`.

## RemediationRoadmap (assembled + healer output)

```json
{
  "auditScope": {
    "target": "string",
    "focus": ["string"],
    "constraints": ["string"]
  },
  "auditFindings": [AuditFinding],
  "triage": [TriageDecision],
  "phases": [RemediationPhase],
  "successCriteria": ["string"],
  "deferred": ["string — triage-deferred findings and anything Stage 3 pushed out, each with its reason"]
}
```

`phases` may be `[]` (nothing approved warranted a remediation — a valid, honest outcome). `deferred`
may be empty only if `phases` is also non-empty and `triage` approved everything (rare; do not force a
non-empty `deferred` when there is genuinely nothing to defer).

## CriticIssue

```json
{
  "dimensionId": "string — must match a rubric dimension id",
  "pass": true,
  "score": 8,
  "severity": "blocker | major | minor",
  "reason": "string",
  "fixProposal": "string",
  "evidencePath": "string — JSON path of the offending field, e.g. phases[1].rollbackPlan"
}
```

`evidencePath` is required whenever `pass` is `false`; an issue with `pass: false` and no
`evidencePath` is dropped rather than healed.

Critic output envelope: `{ "pass": boolean, "summary": "string", "issues": [CriticIssue — exactly one per rubric dimension] }`

## VerifyVerdict (Stage 5 verify — blocker-severity issues only)

```json
{
  "dimensionId": "string — echoes the issue under verification",
  "verdict": "CONFIRMED | REFUTED",
  "adjustedSeverity": "blocker | major | minor",
  "evidence": "string — the field inspected and what is actually there"
}
```

Only `CONFIRMED` blocker issues proceed to healing under blocker rules. `major` issues bypass
verification entirely and are passed to the healer as-is.

## HealerOutput (Stage 5 heal) — a union

The Healer prompt returns ONE of two shapes:

```json
{ "...": "the FULL RemediationRoadmap shape, unchanged from before" }
```

or, when the failing dimensions describe a sequence broken beyond what splitting/merging named phases
can fix:

```json
{
  "needsRedecomposition": true,
  "reason": "string — what is structurally wrong that patching can't address",
  "failingIssueIds": ["string — dimensionId", "..."]
}
```

The orchestrator distinguishes the two by the presence of `needsRedecomposition`. On the second shape,
it re-runs Stage 3 once, regenerates Stage 4 for the resulting phases, and re-enters the gate — this
path fires **at most once per roadmap**; a second `needsRedecomposition` response is treated as a
bail-out, not a second re-run.
