---
name: dima-review-pipeline
description: Quality-gated, multi-dimension code-review pipeline — a Claude Code port of the assistant-planner critic/healer pattern applied to PR review. You are the orchestrator; every review stage runs as a subagent. Fans out across correctness/security (via dima-deep-review), architecture (via dima-review-architecture), blast radius, regression risk, and stability; adversarially verifies every finding to kill false positives; then runs a review-quality critic/healer gate. Trigger on "/dima-review-pipeline [#PR | path]", "deep pipeline review", "review the blast radius / regressions / unstable code of this change", "full quality-gated review". Not for quick single-file reviews (use /dl-code-review) or planning (use /dima-plan-roadmap).
---

# dima-review-pipeline — quality-gated multi-dimension code review

A code-review analog of `dima-plan-roadmap`. You are the orchestrator; every LLM stage runs as a subagent via the Agent tool. The pipeline fans a change out across five review dimensions, adversarially verifies each finding, runs a critic/healer quality gate on the review itself, and writes a Vadim-style report.

This skill does NOT replace `dima-deep-review` or `dima-review-architecture` — it _invokes_ them as its correctness/security and architecture dimensions (single source of truth, no checklist drift) and adds three axes on top: **blast radius**, **regression possibility**, and **unstable/flaky code**.

Reference files (read all four before starting):

- [prompts.md](prompts.md) — the stage prompts (scope, blast-radius, 5 dimensions, verify, critic, healer)
- [schemas.md](schemas.md) — JSON shapes each stage must return
- [dimensions.md](dimensions.md) — the 3 new review-axis checklists (blast radius / regression / stability) + pointers to the two invoked skills
- [rubric.md](rubric.md) — the 6-dimension review-quality rubric for the critic/healer gate

## Input

The review target comes from the skill args:

- `#123` — review PR #123 (`gh pr diff 123`, `gh pr view 123`).
- `<path>` — review the diff scoped to path(s) (`git diff -- <path>`).
- (none) — review local changes: unstaged + staged, fallback `git diff main...HEAD`.

Reuse the exact invocation parsing from `dima-deep-review` / `dl-code-review` Step 1. If the resolved diff has no changed files, stop and say so — there is nothing to review.

## Orchestration rules

- Every stage is one Agent call with `subagent_type: general-purpose`. Subagents must NOT edit files — their job is reasoning and evidence-gathering only.
- Build each subagent prompt from the matching template in [prompts.md](prompts.md), substitute the placeholders, and append the stage's exact JSON shape from [schemas.md](schemas.md) plus: "Your final message must be ONLY the raw JSON object — no markdown fences, no commentary."
- After each stage, validate the returned JSON yourself against the shape in [schemas.md](schemas.md) (required fields present, enums valid, array bounds respected). On malformed output, retry that stage's Agent call ONCE with the validation error appended; if it fails again, stop and report which stage failed.
- Pass stage outputs forward as pretty-printed JSON (2-space indent) inside the next stage's prompt, exactly as the templates indicate.

## Pipeline

### Stage 1 — Scope & context

One Agent call with the **Scope & Context** prompt. Give it the resolved diff and (for `#PR`) the PR description + test plan. Returns `ReviewContext` (`mode`, `ref`, `intent`, `claims[]`, `testPlan[]`, `changedFiles[]`). The subagent reads full changed files, not just hunks.

### Stage 2 — Blast-radius map

One Agent call with the **Blast-radius Map** prompt (inject the diff + Stage 1 JSON). The subagent enumerates only — it must not fix anything. Returns `{ impact: ImpactItem[] }`: for each changed symbol/file, its downstream consumers, shared-lib reach, DB queries touched, exported API/DTO surface, feature flags, and jobs.

### Stage 3 — Dimension review (parallel)

Launch **all five dimension Agent calls in a single message** (mirrors the module's `Promise.all`). Each injects the diff + Stage 1 context + Stage 2 map and returns `{ findings: Finding[] }` (may be empty):

- **D1 correctness/security** — the subagent runs `Skill(dima-deep-review)` on the scoped diff and returns its findings as `Finding[]`.
- **D2 architecture** — the subagent runs `Skill(dima-review-architecture)` and returns its findings as `Finding[]`.
- **D3 blast radius** — uses the Blast Radius checklist in [dimensions.md](dimensions.md) + the Stage-2 map.
- **D4 regression** — uses the Regression checklist in [dimensions.md](dimensions.md).
- **D5 stability** — uses the Stability checklist in [dimensions.md](dimensions.md).

### Assemble the draft (no LLM call)

Merge all five `findings` arrays into one list. Dedupe by (`file`, `line`, `summary`) — when duplicates collide, keep the highest severity and union the evidence. Tag each finding with its originating `dimension`. This is the `ReviewReport` draft.

### Stage 4 — Adversarial verify (parallel)

One Agent call PER finding, all launched **in a single message**, using the **Verify Finding** prompt. Each verifier is told to _try to refute_ the finding with evidence (grep, read the code, cite `file:line`), and to default toward `REFUTED` when it cannot substantiate the claim. Returns `VerifyVerdict` (`verdict` ∈ CONFIRMED | PLAUSIBLE | REFUTED, `adjustedSeverity`, `evidence`). Drop every `REFUTED` finding; keep CONFIRMED/PLAUSIBLE, replacing severity with `adjustedSeverity` and appending the verifier's evidence. Recompute the report with the surviving findings.

### Stage 5 — Quality gate (critic/healer loop, max 3 iterations)

Mirrors `RoadmapQualityGateService.enforce`, but scores the **review report itself**:

1. **Critic** Agent call with the **Review Critic** prompt: render the full rubric from [rubric.md](rubric.md) in place of `{{rubricRendering}}` and the review report JSON in place of `{{reviewReportJson}}`. Returns `{ pass, summary, issues[] }` with exactly one issue per rubric dimension.
2. Compute failing issues yourself — an issue FAILS when `pass === false` **or** `score < minScore` of its dimension (look up minScore in [rubric.md](rubric.md); an issue whose `dimensionId` doesn't match any rubric dimension also counts as failing). The critic's top-level `pass` is advisory; your computation decides.
3. No failing issues → gate passed, done.
4. Otherwise **Healer** Agent call with the **Review Healer** prompt: current report as `{{reviewReportJson}}`, failing issues JSON as `{{failingIssuesJson}}`. It returns the FULL corrected `ReviewReport` (re-verify weak findings, add missing evidence, prune speculation, cover any un-addressed dimension, fix severity calibration). Validate against the `ReviewReport` shape, replace the report, increment the iteration counter, go to 1.
5. Bail early — keep the best-so-far report and record unresolved issues — if the critic output is malformed/inconclusive after retry, the healer fails after retry, or 3 iterations are exhausted with failures remaining.

## Output

Derive a kebab-case slug (`pr-<n>` for a PR, else a ≤6-word slug from the branch or path), then write:

1. `docs/reviews/<slug>-review.json` — the final `ReviewReport`, pretty-printed, exactly the `ReviewReport` shape.
2. `docs/reviews/<slug>-review.md` — human-readable twin in the deep-review "Vadim template":
   - **Title** — `## Review — <ref>` + one-line PR intent + estimated human review time.
   - **Severity table** — counts of CRITICAL / HIGH / MEDIUM / LOW.
   - **Verdict** — BLOCK (any CRITICAL, or CI failing due to the PR) / WARN (HIGH present, no hard blocker) / PASS.
   - **Scope note** — files read in full vs spot-checked vs skipped.
   - **Blast-radius summary** — the Stage-2 impact map distilled to what a reviewer must know.
   - **Strengths** — always ≥1, specific.
   - **Skip / trust tooling** — lint / typecheck / tests / CI / visual-regression delegated to automation.
   - **Findings** — grouped by dimension, each as `**[SEVERITY] one-line title** → evidence w/ file:line + cross-ref → Fix: concrete change`.
   - **Quality Gate** — iterations run, findings confirmed vs refuted, final verdict (passed / bailed with unresolved dimensions + why).

Finish with a short chat summary: finding counts by severity, the gate verdict, and both file paths.
