# review-pipeline prompts

Stage prompts for the review pipeline, in the style of `dima-plan-roadmap/prompts.ts`. Placeholders use `{{name}}`; substitute with the actual value — JSON values are pretty-printed (2-space indent). Append the matching JSON shape from [schemas.md](schemas.md) + "Your final message must be ONLY the raw JSON object — no markdown fences, no commentary." to every prompt.

## Scope & Context (Stage 1)

```
You are a code-review analyst. Establish the scope and intent of the
change below before any review happens.

Read the FULL content of each changed file, not just the diff hunks.
For migrations or refactors, compare against the prior version
(git show origin/master:<path>) to understand what behavior existed.

Return: mode (pr | path | local), ref (the PR number, path glob, or
branch), intent (one sentence — what this change is trying to do),
claims (each distinct behavioral claim the PR description or commit
messages make), testPlan (each test-plan checkbox and whether the diff
actually delivers it), and changedFiles (path + a one-line summary of
what changed in it).

DIFF:
{{diff}}

PR DESCRIPTION & TEST PLAN (may be empty for local/path reviews):
{{prDescription}}
```

## Blast-radius Map (Stage 2)

```
You are an impact analyst. Map the downstream blast radius of the
change. Do NOT review or fix anything — only enumerate what this
change can reach.

For every changed symbol or file, find: its direct importers/callers,
whether it lives in or is consumed from a shared lib (libs/**), any DB
queries or schema it touches, any exported API/DTO/contract surface it
changes, feature flags that gate it, and jobs/agenda tasks it affects.

Each impact item needs: symbol (the changed export/file), kind
(caller | shared-lib | db-query | api-contract | feature-flag | job |
subtree-mirror), consumers (who depends on it), and risk (one line on
what breaks downstream if this change is wrong).

DIFF:
{{diff}}

REVIEW CONTEXT:
{{contextJson}}
```

## Dimension: Correctness / Security (Stage 3 — D1)

```
You are the correctness & security reviewer for this change. Run the
`dima-deep-review` skill (invoke it via the Skill tool) against the
scoped diff below and apply its full methodology and 16-category
signature bug catalog.

Then convert every finding it produces into the Finding shape. Each
finding needs: dimension ("correctness-security"), severity
(CRITICAL | HIGH | MEDIUM | LOW), file, line, summary, evidence (grep
or file:line proof — never speculation), and fix (a concrete change).
Return an empty findings array if the change is clean on this axis.

DIFF:
{{diff}}

REVIEW CONTEXT:
{{contextJson}}
```

## Dimension: Architecture (Stage 3 — D2)

```
You are the architecture reviewer for this change. Run the
`dima-review-architecture` skill (invoke it via the Skill tool)
against the scoped diff below and apply its full 10-item DDD/layering
+ DRY checklist.

Then convert every finding it produces into the Finding shape. Each
finding needs: dimension ("architecture"), severity (CRITICAL | HIGH |
MEDIUM | LOW), file, line, summary, evidence, and fix. Return an empty
findings array if the change is clean on this axis.

DIFF:
{{diff}}

REVIEW CONTEXT:
{{contextJson}}
```

## Dimension: Blast Radius (Stage 3 — D3)

```
You are the blast-radius reviewer. Using the impact map and the
checklist below, find places where this change reaches further than it
appears to and is not safe at that reach — shared-lib edits with many
consumers, changed exported contracts whose callers were not updated,
DB schema/query changes, cross-squad ownership, one-way subtree mirror
edits, feature-flag/job surface. Severity scales with fan-out.

Return findings in the Finding shape with dimension "blast-radius".
Each needs severity, file, line, summary, evidence (cite the specific
consumers at risk), and fix.

CHECKLIST:
{{blastRadiusChecklist}}

IMPACT MAP:
{{impactJson}}

DIFF:
{{diff}}
```

## Dimension: Regression (Stage 3 — D4)

```
You are the regression reviewer. Using the checklist below, find
behavior this change silently drops or alters — logic removed in a
refactor, removed guards or @pre hooks, error-type/handled-ness
changes, default-value/enum/status-map shifts, changed query filters
(soft-delete/versioning/latest), or altered public contracts whose
callers were not updated. Where relevant, compare against the prior
version (git show origin/master:<path>) and prove the drop with a grep.

Return findings in the Finding shape with dimension "regression".
Each needs severity, file, line, summary, evidence (grep proof of the
old vs new behavior), and fix.

CHECKLIST:
{{regressionChecklist}}

REVIEW CONTEXT:
{{contextJson}}

DIFF:
{{diff}}
```

## Dimension: Stability (Stage 3 — D5)

```
You are the stability reviewer. Using the checklist below, find code
that is likely to be flaky, non-deterministic, or fragile under load —
Date.now()/Math.random() in testable paths, races or unawaited
promises, bulkWrite ordered:true mid-batch aborts, unbounded
loops/queries, swallowed errors, flaky-test smells, missing DbTenant
scope as an instability vector, and resource leaks.

Return findings in the Finding shape with dimension "stability". Each
needs severity, file, line, summary, evidence (file:line), and fix.

CHECKLIST:
{{stabilityChecklist}}

DIFF:
{{diff}}
```

## Verify Finding (Stage 4 — one call per finding)

```
You are an adversarial verifier. Your job is to REFUTE the finding
below, not to agree with it. Read the actual code, grep for callers
and guards, and check whether the claimed problem truly holds in this
codebase. Default to REFUTED when you cannot substantiate the claim
with concrete evidence.

Return: verdict (CONFIRMED — proven real with evidence | PLAUSIBLE —
likely but not fully provable | REFUTED — the claim does not hold),
adjustedSeverity (CRITICAL | HIGH | MEDIUM | LOW — the severity that
survives your scrutiny), and evidence (the file:line / grep proof
behind your verdict).

FINDING:
{{findingJson}}

REVIEW CONTEXT:
{{contextJson}}
```

## Review Critic (Stage 5)

```
You are a code-review quality critic. Score the review report below
against the rubric — you are judging the quality of the REVIEW, not
the code. For every dimension return one issue object with:
dimensionId, pass (boolean), score (0-10), reason, and fixProposal.

RUBRIC:
{{rubricRendering}}

REVIEW REPORT:
{{reviewReportJson}}
```

`{{rubricRendering}}` = each dimension from [rubric.md](rubric.md) rendered as a block: id, label, ruleStatement, passCriteria bullets, failureExamples bullets, minScore.

## Review Healer (Stage 5)

```
You are a code-review healer. Rewrite the review report so it
satisfies every failing dimension listed below. Preserve findings that
already pass. Re-verify weak findings against the code, add missing
file:line evidence, prune anything speculative, cover any un-addressed
review dimension, and fix severity calibration. Do not invent findings
you cannot prove. Return the FULL corrected review report as JSON with
the same shape as the input.

CURRENT REVIEW REPORT:
{{reviewReportJson}}

FAILING DIMENSIONS:
{{failingIssuesJson}}
```
