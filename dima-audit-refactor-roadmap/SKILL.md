---
name: dima-audit-refactor-roadmap
description: Turn a codebase audit request into a quality-gated, phased refactoring roadmap — find real violations (DDD layering, god classes, duplication, security, performance, general tech debt) in a bounded target, ruthlessly YAGNI-triage which ones are worth fixing, then decompose only the approved ones into safe, reviewable, Strangler-Fig / Branch-by-Abstraction phases with mandatory rollback plans. Sibling of dima-plan-roadmap-ddd-v2, inverted for transformative work: instead of "here's a goal, plan how to build it," this is "go look at the code, find where it's actually wrong, then plan a safe migration to fix it." Reuses the same critic/healer quality gate, mechanical dependency/layer checks, and blocker-only adversarial verification. Trigger on "/dima-audit-refactor-roadmap <target>", "audit this codebase", "plan a refactor of X", "find tech debt in X and plan how to fix it", "DDD violation audit", "strangler fig plan". Not for reviewing a diff that already exists (use /dima-review-pipeline or arch-principles-audit) and not for planning new features (use /dima-plan-roadmap-ddd-v2).
---

# dima-audit-refactor-roadmap — grounded audit → safe refactor pipeline

Sibling of [dima-plan-roadmap-ddd-v2](../dima-plan-roadmap-ddd-v2/SKILL.md), built on the same
critic/healer backbone but inverted for **transformative** work instead of **additive** work:

- **v2's Discovery stage becomes the main event.** Where v2 reads the repo to ground an *invented*
  plan, this skill's Stage 1 *is* the plan's raw material — an Audit Agent with real read access that
  finds concrete violations, not a step that merely de-risks assumptions.
- **YAGNI gets promoted to its own triage stage**, not just a checklist gate on phases. Developers
  reliably want to refactor code that doesn't matter; a dedicated ruthless-Tech-Lead pass exists to
  stop that before a single phase is planned.
- **Phases are remediations, not deliverables**, and carry a stricter bar than v2: blast radius must
  be **strictly small** (not small-or-medium), every phase names a `rollbackPlan`, and phase order is
  mechanically checked for the Branch-by-Abstraction sequence (seam before behavior change, behavior
  change before deletion) the same way v2 mechanically checks layer direction.
- **The quality gate is regression-shaped, not completeness-shaped.** Pass criteria center on "the
  existing test suite still passes" and "the old code is gone and CI is green," and the critic's two
  named failure modes are dependency-safety violations (deleting before migrating) and scope creep
  (fixing two unrelated architectural issues in one phase).

You are the orchestrator; every LLM stage runs as a subagent via the Agent tool. Reference files (read
all four before starting):

- [principles.md](principles.md) — Audit / YAGNI-Triage / Decomposition / Critique checklists
- [prompts.md](prompts.md) — the stage prompts
- [schemas.md](schemas.md) — JSON shapes each stage must return
- [rubric.md](rubric.md) — the quality rubric for the gate
- [CHANGELOG.md](CHANGELOG.md) — exactly what carried over from v2, what inverted, what was dropped

## Input

The target text comes from the skill args — usually a path, module, or free-text description of what
to audit ("the billing service", "src/domain/payments"). Reject targets longer than 4000 characters;
this pipeline is for a bounded context, not a monorepo (see Pitfalls below).

**Step 0 — scope the audit, once.** Always resolve these before Stage 1 runs. Use **one**
`AskUserQuestion` round (max 3 questions, sensible defaults offered) for anything not already given in
the target text; never ask twice, and record any reasonable assumption instead of blocking on it.

| Question | Ask when |
|---|---|
| **Target** — which directory/module/service is in scope? | The target text is vague enough that "audit the codebase" could mean the whole repo. Refuse to default this one silently — see Pitfall 1. |
| **Focus** — `ddd-layering` \| `god-class-duplication` \| `security` \| `performance` \| `general-debt` (pick 1–2) | Not stated or implied by the target text. |
| **Constraints** — any freeze window, team boundary, or code nobody may touch right now? | The target sounds shared/high-traffic (auth, billing, a widely-imported utility). |

State the resolved `target`, `focus`, and any constraints in one line before continuing.

## Choosing the path

| Path | When | What runs |
|---|---|---|
| **Lite** | Target is a single file or small module, Stage 1 is expected to surface ≲5 findings | Stages 1, 2, 3, 4 → assemble → **one** critic pass, blocker-only verify, heal blockers only. |
| **Full** | A directory with multiple modules, or `focus` includes `ddd-layering`/`security`, or Stage 1 in practice returns >5 findings | All stages, gate up to 3 iterations. |

Path is provisional until Stage 1 returns — if Stage 1 finds more than 5 findings on a target scoped
for lite, upgrade to full before Stage 2 runs. State which path you chose and why in one line.

## Orchestration rules

- Every LLM stage is one Agent call using `subagent_type: general-purpose`, and none of them may edit
  or write files — reasoning only — **except Stage 1**, which uses `subagent_type: Explore`
  specifically because it needs real read access to the repo (same rationale as v2's Discovery stage).
- Build each subagent prompt from the matching template in [prompts.md](prompts.md), substitute
  placeholders, and append the stage's exact JSON shape from [schemas.md](schemas.md) plus: "Your
  final message must be ONLY the raw JSON object — no markdown fences, no commentary."
- After each stage, validate the returned JSON against [schemas.md](schemas.md). On malformed output,
  retry that stage's Agent call ONCE with the validation error appended; if it fails again, stop and
  report which stage failed.
- Pass stage outputs forward as pretty-printed JSON (2-space indent) inside the next stage's prompt.
- Stages 1, 3 and 5 additionally receive the relevant checklist from [principles.md](principles.md)
  rendered in place of `{{principlesRendering}}`.

## Pipeline

### Stage 1 — Deep Discovery (the Audit Agent)

One Agent call, `subagent_type: Explore`, with the **Audit** prompt (inject `target`, `focus`,
constraints, and the **Audit checklist**). The agent actually reads the code — it does not report
formatting or lint issues (those belong to `eslint-gate` / `arch-principles-audit`, not here), and it
does not investigate outside `target`. Returns `{ auditFindings: AuditFinding[], areasSkipped: string[] }`.

Every finding must name a concrete location and cite the actual evidence observed (an import, a class
size, a fan-in count) — "this feels like a god class" without a cited symptom is not a finding.

**Mechanical churn signal (orchestrator, no LLM).** For each finding's `location`, run
`git log -1 --format=%cd -- <path>` (skip silently if the path isn't tracked or git is unavailable) and
attach the result as `lastTouched` on the finding before Stage 2. This is the single most useful piece
of ground truth for the triage that follows — a violation nobody has touched in two years is a
different call than one in a file that changed last week, and a script can establish that fact more
reliably than an LLM guessing at it.

### Stage 2 — YAGNI Triage (the ruthless Tech Lead)

One Agent call with the **Triage** prompt (inject `auditFindings` with `lastTouched` attached + the
**YAGNI Triage checklist**). This agent's entire job is to say no. Returns
`{ triage: TriageDecision[] }` — exactly one decision per finding, `approved` or `deferred`, each with
a `reason`.

A finding with no bug history, no incoming-change pressure, and no direct impact on `focus` is
deferred by default; the burden of proof is on approval, not on deferral. Only `approved` findings
continue to Stage 3.

### Stage 3 — Remediation Decomposition (the Strangler Fig Planner)

One Agent call with the **Decompose Remediation** prompt (inject `target`, approved findings from
Stage 2, and the **Decomposition checklist**). Returns `{ phases: RefactorPhaseSkeleton[],
deferredFromPhases: [] }`.

Hard rules — every phase is **strictly small** blast radius with exactly one deliverable, traces to at
least one `approvedForRefactor` finding via `addressesFindings`, and carries a non-empty
`rollbackPlan` (even a pure-addition phase gets one — "revert the commit," at minimum). Behavior-only
changes are sequenced Branch-by-Abstraction: a phase that changes behavior in `targetCode` must
`dependsOn` a prior phase that introduced the seam/abstraction/tests for that same `targetCode`, and a
phase that deletes old code must `dependsOn` the phase that migrated the last caller — no phase may
delete first and verify later.

### Stage 4 — Invent per-phase rubrics (parallel)

One Agent call PER phase skeleton, all launched **in a single message**, using the **Invent Phase**
prompt (inject the phase JSON + the finding(s) it addresses). Returns `{ rubric: [3..6 dimensions],
healerHint: string }`. Every rubric must include at least one dimension whose `passCriteria` is
regression-shaped: the existing test suite passes unmodified, or the old code is fully deleted and CI
is green — never "the refactor looks cleaner."

Merge each result into its skeleton to form `RemediationPhase` objects.

### Assemble the roadmap (no LLM call)

```json
{
  "auditScope": { "target": "...", "focus": ["..."], "constraints": ["..."] },
  "auditFindings": [ ... ],
  "triage": [ ... ],
  "phases": [ ... ],
  "successCriteria": [
    "Every approved finding is addressed by at least one phase",
    "<phase.name>: <phase.expectedResult>"
  ],
  "deferred": [ "<triage 'deferred' entries, plus anything a phase pushed out, each with its reason>" ]
}
```

Before the gate, run these checks yourself — mechanical, no LLM:

- every `dependsOn` id exists; no cycles; `order` is consistent with dependencies
- every phase `blastRadius` is exactly `"small"` — a phase claiming `medium` or larger fails
  mechanically and must be sent back to Stage 3 for a split, not waved through to the critic
- every phase has a non-empty `rollbackPlan`
- **seam-before-behavior, migrate-before-delete**: for any two phases sharing overlapping
  `targetCode`, a phase whose `refactorStrategy` is not `introduce-seam` may not have a lower `order`
  than the seam-introducing phase for that code; a phase whose `refactorStrategy` is
  `delete-dead-code` must `dependsOn` every phase that migrated a caller of that code. A violation here
  is a broken-mid-refactor state, not a style issue — fix the ordering directly if it's a simple
  reorder, or flag the phase pair for Stage 3 re-run if the dependency is genuinely missing.
- for phases where `layer` is applicable (the target has real DDD layers): dependency direction is
  valid using the same rank check as v2 (`domain`=3, `application`=2, `infrastructure`=1,
  `interface`=0, `cross-cutting` exempt); a phase may only `dependsOn` a phase of equal or higher rank.
- every phase's `addressesFindings` references an id present in the `approved` triage list

Fix mechanical violations directly and note the fix. Send only judgement-level problems (is this
rollback plan actually sufficient, does this phase really need this dependency, is this two unrelated
fixes wearing one phase) to the critic.

### Stage 5 — Quality gate (critic → verify blockers → heal, max 3 iterations)

1. **Critic** Agent call with the **Roadmap Critic** prompt: rubric from [rubric.md](rubric.md) as
   `{{rubricRendering}}`, roadmap JSON as `{{roadmapJson}}`, **Critique checklist** as
   `{{principlesRendering}}`. The prompt states plainly that blast radius, rollback-plan presence,
   ordering, and layer direction were already checked mechanically — the critic must not re-litigate
   them and should treat any remaining concern in those areas as necessarily a judgment call (e.g. "the
   rollback plan exists but doesn't actually undo the schema change"). Returns `{ pass, summary,
   issues[] }`, one issue per rubric dimension, each with `severity`.
2. Compute failing issues yourself: `pass === false` **or** `score < minScore`; an unmatched
   `dimensionId` also fails. The critic's `pass` is advisory.
3. **Adversarially verify `blocker`-severity issues only, by default.** One Agent call per blocker
   issue, all in a single message, using the **Verify Issue** prompt (same rationale as v2: a false
   `blocker` misleads the executor of the refactor into thinking a real defect exists; a `major`
   costs rework the healer can absorb directly without a verification round-trip). If the caller wants
   majors verified too, they may say so explicitly.
4. Route by severity: heal surviving (verified) `blocker` issues and all `major` issues. Record
   surviving `minor` issues as accepted debt and do not heal them.
5. No surviving blocker/major issues → gate passed, done.
6. Otherwise **Healer** Agent call with the **Roadmap Healer** prompt: current roadmap as
   `{{roadmapJson}}`, surviving issues as `{{failingIssuesJson}}`. Returns the FULL corrected roadmap.
   The healer may not add phases no issue asked for, but **may split one phase into two, or merge two
   into one, when a surviving issue's `fixProposal` specifically calls for it** (e.g. "this phase fixes
   two unrelated architectural issues" is a request to split). Must preserve `deferred` unless an issue
   names it.

   **Escape hatch.** If the surviving issues describe a decomposition broken at the structural level —
   more than patch/split/merge can fix (the whole phase set attacks the wrong seam, or a
   dependency-safety blocker means the Strangler Fig sequence was wrong from the start) — the healer
   returns `{ needsRedecomposition: true, reason: string, failingIssueIds: [...] }` instead of a
   patched roadmap. The orchestrator re-runs **Stage 3** once (not the whole pipeline) with the failing
   issues as extra constraints, regenerates Stage 4 for the new phase set, and re-enters the gate at
   step 1. Fires **at most once per roadmap** — a second `needsRedecomposition` falls through to the
   bail-out in step 7.
7. **Stop when the gate stops paying.** Bail — keeping the best-so-far roadmap and recording unresolved
   issues — if the critic is malformed after retry, the healer fails after retry, 3 iterations are
   exhausted, the one-time re-decomposition already fired and still failed, or an iteration produces no
   score improvement on any failing dimension.

## Output

Derive a kebab-case slug (≤6 words) from `target`, then write:

1. `docs/roadmaps/<slug>-refactor-roadmap.json` — the final roadmap, pretty-printed, exactly the
   `RemediationRoadmap` shape.
2. `docs/roadmaps/<slug>-refactor-roadmap.md` — human-readable twin:
   - **Audit Scope** — target, focus, constraints
   - **Audit Findings** — table: location / violationType / evidence / impact / lastTouched
   - **YAGNI Triage** — table: finding / decision / reason (both approved and deferred, so the reader
     sees what was deliberately left alone and why)
   - **Phases** — order, name, targetCode, refactorStrategy, layer (if applicable), blast radius
     (always small), inputs, expected result, depends on, rollback plan, rubric table, `healerHint`,
     addresses (finding ids)
   - **Dependency map** — a mermaid `graph TD` of phase ids and `dependsOn` edges
   - **Success Criteria** — the list
   - **Deferred** — the union of triage-deferred findings and anything Stage 3 pushed out, each with
     its reason
   - **Quality Gate** — path taken, iterations run, issues raised → verified (blockers only) → healed,
     accepted debt, final verdict

Finish with a short chat summary: target/focus, path taken, finding count → approved count, phase
count, gate verdict, accepted-debt count, and both file paths.

## Pitfalls to actively guard against

1. **Context-window exhaustion.** Never let Step 0 resolve `target` to "the whole repo" or "everything
   under src/". If the user's request is that broad, ask them to name a bounded context or the largest
   directory they'd accept auditing in one pass — Stage 1 will fail quietly (shallow, sampled findings
   presented as complete) rather than loudly if given too much surface.
2. **The infinite-refactor hallucination.** Stage 2 exists specifically to stop Stage 3 from turning a
   100-line CRUD script into a CQRS/event-sourced system nobody asked for. If Stage 2 approves more
   than roughly half of Stage 1's findings, treat that as a signal the triage was too soft, not as
   evidence the code is unusually bad — reread the YAGNI Triage checklist's burden-of-proof framing
   before accepting Stage 3's phases.
3. **Missing cross-boundary context.** Stage 1 only reads `target`; it cannot see that a function it
   thinks is unused is called from a different service or repo. This is exactly what `rollbackPlan` and
   the migrate-before-delete mechanical check exist to catch — never let a phase delete something on
   the strength of "no callers found in `target`" alone without that phase depending on a migration
   step, and say so explicitly in the phase's `inputs` if the deletion's safety rests on an assumption
   about external callers.

## Tone

Classify honestly: `blocker` means executing this roadmap as written would leave the codebase broken
mid-refactor or would destroy something before it was safe to. `major` means real rework. `minor` is
taste. State plainly what was found and deliberately left alone, and why. Passing this gate means the
roadmap is structurally safe to execute in order — it is not a guarantee every finding in Stage 1 was
worth fixing in the first place; that judgment call was Stage 2's, and it is visible in the Triage
table for the reader to override.
