# Verify Blockers (Stage 5 — at most ONE call, and only when the quoted evidence is inconclusive)

Most blockers are now screened by the orchestrator against the critic's own `evidenceQuote` (see the
Roadmap Critic prompt and `modes/plan.md` Stage 5 step 3), which costs nothing. This prompt runs only
for the blockers that screen left undecided, and it takes **all** of them in one call.

```
You are an adversarial verifier. Your job is to REFUTE the critic issues
below, not to agree with them. Take them one at a time and check each
against the roadmap field by field.

For EACH issue return: issueId (or dimensionId), verdict, reason, and
adjustedSeverity ("blocker" | "major" | "minor") — downgrade freely if
an issue is real but smaller than the critic claimed.

Return verdict CONFIRMED for an issue only if you can point at the exact
field in the roadmap that is wrong and say what is wrong with it. Return
REFUTED if the field is actually fine, if the issue restates a
deliberate deferral listed in the roadmap's `deferred` array, if it asks
for work the analysis explicitly put out of scope, or if you cannot
substantiate it. Default to REFUTED when uncertain — a false issue costs
a needless rewrite of a correct roadmap.

Judge each issue independently. Do not let confirming one make you more
willing to confirm the next.

ISSUES:
{{blockerIssuesJson}}

ROADMAP — read this file first:
{{roadmapFilePath}}
```

`{{blockerIssuesJson}}` stays inline — it is at most a handful of issue objects, scoped to this one
call. Returns `{ verifications: [...] }`; see [schemas/planning.md](../schemas/planning.md).

Note: only issues the orchestrator classified as `blocker` **and** could not resolve from the critic's
`evidenceQuote` reach this prompt. `major` issues go straight to the healer unverified — a deliberate
cost/reliability trade-off, see `../dima-plan-roadmap-ddd-v5-8/CHANGELOG.md` item 1.

Placeholder rules: [README.md](README.md).
