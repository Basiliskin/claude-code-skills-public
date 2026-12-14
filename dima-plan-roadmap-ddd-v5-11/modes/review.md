# REVIEW mode

Loaded from `SKILL.md`. Uses shared conventions from [../conventions.md](../conventions.md) — **§ S1** (project + memory), **§ S2** (roadmap
resolve — ledger optional), **§ S3** (subagent calls + scratch files), **§ S4** (readability),
**§ Honesty**.

A read-only assessment of a roadmap that **already exists** — this skill's own output, a roadmap a
colleague wrote, or one carried in from another tool. It answers two questions and does nothing else:

1. **Is it grounded, or is it science fiction?** Does the plan match the actual repository, or does
   it assume APIs, files, modules, database schemas, libraries, or an architecture that aren't there?
   Such a roadmap fails in EXECUTE one contract check at a time, expensively; REVIEW catches it in
   one pass.
2. **Does it hold up to the same bar a freshly-planned roadmap passes?** Every mechanical check the
   Assemble step and the post-Stage-3 checks run, plus **one** Stage 5 critic pass over
   [../rubric.md](../rubric.md) verbatim — DDD boundaries, layer direction, YAGNI scope, testable
   rubrics, `domain-shape-fit`, success coverage, the phase-count target. No adversarial verify, no
   healer, no iterations — REVIEW reports, it does not repair.

REVIEW is priced like REPLAN, not like PLAN: **at most two Agent calls** (one `Explore` reality
check, one `general-purpose` critic). It never edits the roadmap, the ledger, or project memory; its
only disk write is the review report file.

## When to use REVIEW vs. the other modes

| Situation | Mode |
|---|---|
| A roadmap exists and you want to know if it's safe to execute | **REVIEW** |
| PLAN just produced a roadmap (it already passed the gate) and you want a second opinion before executing | **REVIEW** (the gate ran against the plan in isolation; REVIEW adds the repo reality check) |
| EXECUTE hit a wrong contract and stopped with `REPLAN_REQUIRED` | REPLAN |
| A phase was implemented and needs its gates + grade | VERIFY |
| You want to review a code change / diff, not a plan | `/dima-review-pipeline` |

## Input

Skill args: `review`, then a roadmap JSON path.

- **The path may be omitted in a follow-up conversation** — if exactly one roadmap has been planned,
  read, executed, or reviewed in this conversation, that is the target; say which one you resolved.
  If more than one, or none, ask for the path.
- Read and schema-validate `<roadmap-file>` per **§ S2** step 1. Never "review" a file that isn't a
  roadmap.
- A ledger (`<roadmap-file-without-extension>.status.json`) is **optional**. If it exists, read it
  and note which phases are already `done` — REVIEW still assesses every phase, but a finding against
  a `done` phase is reported as "already executed — new work, not a plan fix" rather than as
  something REPLAN can amend.
- Detect the project directory per **§ S2** step 4; if present, read its memory per **§ S1** so the
  critic call and the reality check know what `decisions.md` has already settled and what
  `discoveries.md` already established — a roadmap is not "science fiction" for assuming something
  project memory records as true.
- State in one line before continuing: the resolved roadmap task, phase count, `domainShape`,
  whether a ledger was found (and how many phases are `done`), and whether project memory was read.

## Orchestration rules for REVIEW mode

- Like REPLAN, REVIEW is **direct orchestrator work** for everything except its two Agent calls. The
  mechanical checks below are the orchestrator's own; it does not delegate them.
- Both Agent calls are reasoning-only and must not edit files (they may `Read` the roadmap, the skill
  reference files, and — the reality check only — the repository). The `Explore` call needs real repo
  read access; the critic call does not.
- File the two call outputs to `docs/roadmaps/.tmp/<slug>/review-reality.json` and
  `docs/roadmaps/.tmp/<slug>/review-critic.json` (§ S3 scratch convention), and delete the
  `docs/roadmaps/.tmp/<slug>/` directory once the report file is written.
- REVIEW makes **no** entry in `state.md`, `decisions.md`, `discoveries.md`, or `blockers.md`, and
  never writes a scratch ledger. Reviewing a plan is not a project event.

## Step 1 — mechanical checks (no LLM)

Run every check `modes/plan-gate.md`'s Assemble step and `modes/plan-decompose.md`'s post-Stage-3 checks run, against the roadmap as
written. **Report each result; fix nothing** — in REVIEW a mechanical violation is a finding for the
user, not something the orchestrator silently repairs.

- **Dependency graph** — every `dependsOn` id exists; no cycles; `order` is consistent with
  dependencies.
- **Layer direction** (`business`-shaped phases only) — rank layers innermost-first (`domain`=3,
  `application`=2, `infrastructure`=1, `interface`=0; `cross-cutting` exempt); a phase may only
  `dependsOn` a phase of rank ≥ its own. A reversed arrow is a finding.
- **Oversize phase** — any phase whose `expectedResult` enumerates 3+ distinct artifacts, or whose
  `inputs` has 5+ entries.
- **Plain name** — any phase `name` that is kebab/identifier-shaped, built on an abstract verb
  (`rewire`, `align`, `consolidate`, `integrate`, `finalize`, …), exceeds 8 words, or can't be
  understood without the plan.
- **Bookkeeping-as-a-phase** — any phase whose `expectedResult` names only a roadmap file, a ledger,
  a project-memory file, or "gates green" with no code/config/doc deliverable.
- **Stylesheet / accreting-asset structure** — any phase that creates or grows one monolithic
  `.css`/`.scss`/`.less`/styled style file past ~400 lines, or funnels several components' styles
  into one file.
- **Phase count** — against the 3–5 soft target and the hard ceiling of 7. More than 7 is a finding;
  6–7 is a note ("at the ceiling — consider whether a later slice should have been deferred"); a
  padded-looking count (bookkeeping phases, or phases that only exist to reach three) is a finding.
- **Envelope invariants** — `analysis.outOfScope` non-empty; `deferred` non-empty with reasons;
  every `requiredMaterials` entry consumed by some phase's `inputs`; every phase `boundedContext`
  appears in `ubiquitousLanguage` or the objective; `successCriteria` collectively cover
  `analysis.successDefinition` and don't depend on anything in `deferred`.

Each violation becomes a `mechanicalFindings[]` entry in the report with a severity: dependency
cycles, reversed layer arrows, empty `outOfScope`, and bundled-deliverable phases are `blocker`; the
rest default to `major` unless clearly cosmetic.

## Step 2 — reality check (one Agent call, `Explore`)

`subagent_type: Explore`, the **Roadmap Reality Check** prompt ([../prompts/roadmap-reality-check.md](../prompts/roadmap-reality-check.md))
(inject the roadmap file path, the project `decisions.md` / `discoveries.md` paths if they exist).
The agent reads the repository scoped to what the roadmap touches — the paths in every phase's
`filesAffected`, the modules/APIs/schemas/conventions the phases' `goal` / `changes` / `inputs` name,
and the actual output of each phase's `dependsOn` — and returns `{ realityFindings: RealityFinding[]
}` (see [../schemas/planning.md](../schemas/planning.md)). Each finding carries a `verdict`:

- `grounded` — the roadmap's assumption matches what's on disk. (Reported only when it's a
  load-bearing assumption worth confirming.)
- `drifted` — the thing exists but not as the roadmap describes it (a path moved, a function's
  signature differs, a schema has changed). Usually an `amend` in REPLAN terms.
- `fictional` — the roadmap assumes something that does not exist in the repo and isn't in
  `requiredMaterials` or `deferred` as work to create it. This is the "science fiction" finding.
- `unverifiable` — the agent could not confirm or refute it from the repo alone (needs a running
  system, an external service, credentials).

**Skip this call only** when the roadmap is genuinely greenfield — `discoveryFindings` is `[]` **and**
every `filesAffected` path is a new path the roadmap proposes to create. Even then, do a reduced
check: confirm the parent directories exist and the stated project conventions (language, framework,
build tool named in the phases) match the repo. State that you ran the reduced check and why.

Validate the response against [../schemas/planning.md](../schemas/planning.md); on malformed output retry once, then
proceed with whatever findings validated rather than looping.

## Step 3 — critic pass (one Agent call, `general-purpose`)

`subagent_type: general-purpose`, the **Roadmap Critic** prompt ([../prompts/roadmap-critic.md](../prompts/roadmap-critic.md)),
**unchanged** — rubric from [../rubric.md](../rubric.md), roadmap JSON by file path, **Critique**
checklist from `principles.md`. It returns `{ pass, summary, issues[] }`, one issue per rubric
dimension with a `severity`.

Then:

- Compute failing issues yourself: `pass === false` **or** `score < minScore`; an unmatched
  `dimensionId` also fails. The critic's `pass` is advisory.
- Force-escalate any failing `domain-shape-fit` issue to `blocker` regardless of the severity the
  critic assigned — a wrong `domainShape` means the whole roadmap was decomposed and scored under
  the wrong checklist.

**Do not** run the adversarial Verify Blockers call, the healer, or any iteration. REVIEW's critic
pass is a single read — its job is to tell the user what a gate would have caught, not to fix it. (If
the user wants the surviving blockers adversarially verified before they act, that is a
`revise-phases` REPLAN run or a fresh PLAN run — say so rather than extending REVIEW's budget.)

## Step 4 — verdict and report

**Combine** the three inputs — `mechanicalFindings`, `realityFindings`, and the failing critic issues
— into one overall verdict:

| Verdict | When | What it means / next step |
|---|---|---|
| `grounded-and-sound` | No `fictional` reality finding; no `blocker` mechanical or critic finding; no failing `domain-shape-fit`. `drifted` findings and `major` issues may exist but are individually small. | Safe to execute. List any `major`/`drifted` items as "worth a look first, not blocking." Point at `/dima-plan-roadmap-ddd-v5-11 execute <roadmap-file>`. |
| `needs-revision` | Real `blocker`/`major` findings or `drifted` reality findings, **but** the horizon's objective still stands and the phase set is mostly right. | Point at **REPLAN mode**: `amend` for `drifted` contracts and wrong paths/inputs; `revise-phases` for decomposition, layer, YAGNI, or rubric findings. Name which findings map to which. |
| `not-grounded` | One or more `fictional` reality findings on load-bearing assumptions, **or** a failing `domain-shape-fit`, **or** the mechanical/critic findings together show the plan was cut along the wrong axis. | The plan is built against something that isn't there or under the wrong frame. Point at a **fresh PLAN run** for this objective (or, if the roadmap belongs to a project and the *objective itself* is now wrong, REPLAN's `escalate`). Executing as-is would build fiction. |

A `done` phase (from an optional ledger) is never counted toward `needs-revision` / `not-grounded` —
a finding against it is reported separately as "already executed; this is new work for a later phase
or horizon, not a plan repair."

**Write the report** to `<roadmap-file-without-extension>.review.md`. Overwrite a previous review.
Structure — plain language, every skill term glossed on first use (§ S4):

- **Verdict** — one of the three above, in bold, plus one plain sentence on what it means for the
  reader.
- **Short answer** — 2–4 sentences: is this plan realistic, does it follow good practice, what (if
  anything) to do before executing.
- **Reality check** — a table: assumption / what the roadmap expects / what the repo actually has /
  verdict (`grounded` / `drifted` / `fictional` / `unverifiable`) / affected phases. Omit the section
  only if the reduced greenfield check ran, and say so.
- **Best-practice findings** — the failing critic issues and the mechanical findings, each: dimension
  or check, severity, the specific field (`phases[2].dependsOn`), what's wrong, and the smallest fix
  in outcome terms.
- **What's fine** — one or two lines on what the roadmap gets right, so the report isn't only a
  defect list.
- **Recommended next step** — the exact command from the verdict table, with the findings that drive
  it named.

**Then delete** the `docs/roadmaps/.tmp/<slug>/` scratch directory.

Finish with a chat summary: the verdict in one line, the count of `fictional` / `drifted` reality
findings and `blocker` / `major` best-practice findings, the single most important thing to fix, the
report file path, and the recommended next command. Point at the report for the detail rather than
dumping every finding into chat.

## What REVIEW must not do

- Edit the roadmap, the ledger, any project-memory file, or any source file. Its only write is the
  `.review.md` report (and its own scratch files, which it then deletes).
- Heal, patch, split, merge, or re-decompose anything. REVIEW produces a verdict and findings;
  REPLAN and PLAN produce changes.
- Run the repo's build / lint / test gates. Those prove *implemented code* correct and are VERIFY
  mode's job against an `awaiting-verification` phase — REVIEW judges the *plan*.
- Run the adversarial Verify Blockers call or more than one critic iteration.
- Spend more than two Agent calls, or re-run the PLAN pipeline under another name. A roadmap that
  needs the full pipeline gets a `not-grounded` verdict and a pointer to PLAN.
- Treat "the roadmap doesn't cover the whole task" as a finding — horizons are deliberately partial
  (same rule as the Critique checklist).

## Tone

Per **§ Honesty**. `not-grounded` means the plan assumes things that aren't there and executing it
would waste real work — say which assumptions and why, not "looks mostly fine." If the reality check
came back mostly `unverifiable`, say the review is limited and why.

---

**Schema note (v5.12):** `schemas.md` split in two. The stage envelopes and gate shapes this mode
uses are in [../schemas/planning.md](../schemas/planning.md); the `Roadmap` / `PhaseSkeleton` /
`RubricDimension` shapes it assembles, and the project-memory conventions it writes, are in
[../schemas/execution.md](../schemas/execution.md). This mode reads both.
