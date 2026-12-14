# review-pipeline JSON shapes

The orchestrator validates every subagent response against the matching shape. All fields are required unless marked optional.

## ReviewContext (Stage 1 output)

```json
{
  "mode": "pr | path | local",
  "ref": "string — PR number, path glob, or branch",
  "intent": "string — one sentence, what the change is trying to do",
  "claims": ["string — each behavioral claim the PR/commits make"],
  "testPlan": [
    {
      "item": "string — the test-plan checkbox text",
      "delivered": true
    }
  ],
  "changedFiles": [
    {
      "path": "string",
      "summary": "string — one line on what changed"
    }
  ]
}
```

`testPlan` may be empty for local/path reviews.

## ImpactItem

```json
{
  "symbol": "string — the changed export or file",
  "kind": "caller | shared-lib | db-query | api-contract | feature-flag | job | subtree-mirror",
  "consumers": ["string — who depends on it"],
  "risk": "string — one line on what breaks downstream if this is wrong"
}
```

Stage 2 output envelope: `{ "impact": [ImpactItem, ...] }`

## Finding

```json
{
  "dimension": "correctness-security | architecture | blast-radius | regression | stability",
  "severity": "CRITICAL | HIGH | MEDIUM | LOW",
  "file": "string",
  "line": 0,
  "summary": "string — one-line title of the problem",
  "evidence": "string — grep or file:line proof, never speculation",
  "fix": "string — a concrete change"
}
```

Stage 3 output envelope (per dimension): `{ "findings": [Finding, ...] }` — may be empty.

## VerifyVerdict (Stage 4 output, per finding)

```json
{
  "verdict": "CONFIRMED | PLAUSIBLE | REFUTED",
  "adjustedSeverity": "CRITICAL | HIGH | MEDIUM | LOW",
  "evidence": "string — file:line / grep proof behind the verdict"
}
```

`REFUTED` findings are dropped by the orchestrator. Surviving findings take `adjustedSeverity` and append `evidence`.

## ReviewReport (assembled + healer output)

```json
{
  "ref": "string",
  "intent": "string",
  "context": ReviewContext,
  "impact": [ImpactItem],
  "findings": [Finding],
  "strengths": ["string — at least one"],
  "skipTrustTooling": ["string — what is delegated to CI/lint/typecheck/tests"],
  "verdict": "BLOCK | WARN | PASS"
}
```

`verdict` rule: BLOCK if any CRITICAL finding (or CI failing due to the PR); WARN if a HIGH is present with no hard blocker; else PASS.

## CriticIssue

```json
{
  "dimensionId": "string — must match a rubric dimension id",
  "pass": true,
  "score": 8,
  "reason": "string",
  "fixProposal": "string"
}
```

Critic output envelope: `{ "pass": boolean, "summary": "string", "issues": [CriticIssue — exactly one per rubric dimension] }`
