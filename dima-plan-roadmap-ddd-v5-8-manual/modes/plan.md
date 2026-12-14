# PLAN mode

Loaded from `SKILL.md`. Uses shared conventions from [../conventions.md](../conventions.md) — **§ S1** (project + memory), **§ S3** (subagent calls
+ scratch files), **§ S4** (readability), **§ Honesty**.

## Input

The task text comes from the skill args. Reject tasks longer than 8000 characters. Optionally accept
`acceptanceCriteria` — user- or spec-supplied acceptance bullets, if the caller has them. When
present, they are injected into Stage 1 and Stage 4 so invented rubrics do not override real ones.
Acceptance criteria are authoritative for *scope and expectations*, never for *silently dropping a
known security or correctness invariant* (skipping auth, skipping input validation, storing secrets in
plaintext, and the like). If a supplied criterion would require that, Stage 1 and Stage 4 must keep
the criterion but also surface the conflict — as a `risks[]` entry and as a flagged rubric dimension
respectively — rather than rubber-stamping it.

**Step -1 — resolve the project (mechanical, no LLM).** Resolve the project slug, check for
`docs/roadmaps/<project-slug>/vision.md`, and — if it exists — read and compact the project memory,
all per **§ S1**.

- **`vision.md` exists → continuation horizon.** This PLAN run plans the *next* horizon of an
  already-underway project. Next horizon number =
  `1 + count of docs/roadmaps/<project-slug>/horizons/horizon-*-roadmap.json`. If
  `docs/roadmaps/<project-slug>/next-horizon-brief.md` exists (Stage 3.5 wrote it for this horizon),
  read it too — it is the most targeted input Stage 1 gets.

  **Stalled-horizon check.** Before planning horizon N+1, look at horizon N (and any earlier horizon
  not recorded `completed` in `state.md`). Three cases:
  - **No `.status.json` at all** — planned, never executed. **Do not plan the new horizon yet.** Ask
    the user, in one `AskUserQuestion` round (§ S4), whether to execute horizon N as planned, replan
    it with REPLAN mode's `revise-phases` against what's changed since, or supersede it. Only
    "supersede" proceeds to a new horizon.
  - **A ledger with `not-started` phases and no block** — execution stalled part-way. Same question,
    same three options; name the phases already `done` in the question so the user sees what they'd
    walk away from.
  - **A ledger with a `blocked` phase** — this is REPLAN mode's own case. Say so and stop.

  **Superseding is a recorded act.** When the user chooses to supersede, write one line to `state.md`
  — `<date> | horizon <N> | superseded | by horizon <N+1>: <one-line reason>` — and set every
  non-`done` ledger row's `status` to `superseded` with that reason in `notes` (creating the ledger
  first if there wasn't one).

  **Orphan and drift checks.** Three mechanical checks, one line of output each:
  - The only files that belong in the project directory are `vision.md`, any `vision.rev<n>.md`,
    `state.md`, `decisions.md`, `discoveries.md`, `blockers.md`, `next-horizon-brief.md`, plus
    `horizons/`, `archive/`, and a `MAP.md` if MAP mode wrote one.
    Anything else a session dropped there is reported once and offered a move to `archive/`. Do not
    read it as memory.
  - Every file in `horizons/` must match `horizon-<NN>-<slug>-roadmap.{json,md,status.json}` (or
    `.rev<n>.json`, which REPLAN writes). Anything else is invisible to the horizon-count glob —
    report it and ask whether to rename or move it before planning. Do not silently plan around it.
  - **Vision drift.** Compare `vision.md`'s objective against the last three `state.md` horizon lines
    and `decisions.md`. This is a cheap read of memory you have already loaded — not a repo look, not
    an Agent call. Report `vision: consistent`, or `vision: drifted — <what the horizons are actually
    pursuing, one line>`. On `drifted`, say it once, name REVISE-VISION mode, and **continue
    planning**: the vision is authoritative until the user revises it, and a planning run is not the
    place to rewrite the goal. Never edit `vision.md` here, in this or any other stage.
  - The horizon slug is derived from `analysis.objective`, not today's task wording, and **must
    differ from the previous horizon's slug**. Two consecutive horizons sharing a slug means either a
    replan that should have been a REPLAN run, or two horizons doing the same work — say which you
    believe it is. If Stage 1 lands on the previous slug anyway, append the distinguishing verb from
    the objective.
- **`vision.md` doesn't exist → horizon 1 of a new project.** Proceed as an ordinary PLAN run; the
  project directory and its memory files get created once Stage 1 completes (see "PLAN output").

**Continuation-horizon checklist — you must emit all six lines before Stage 1 runs; a missing line
means a check didn't run, and stop rather than proceed:**

1. `project: <slug>, continuing horizon <N>, brief: found|none`
2. `memory: <t> truncated, <l> marked landed, <d> deduped, <a> archived, <KB> read` (§ S1) — or
   `memory clean`
3. `horizon <N-1>: <completed | stalled: no ledger | stalled: <k> not-started | blocked>` — and if
   not `completed`, the user's answer to the run/replan/supersede question
4. `layout: clean` or the orphan/loose-file findings
5. `slug: <this horizon's slug>` and that it differs from the previous horizon's
6. `vision: consistent` or `vision: drifted — <one line>`

On a new project, instead state one line: project slug, new-project, and that no memory was read.

**Step 0 — scope it, once.** If the task leaves something open that would change the phase cut, ask
**one** `AskUserQuestion` round (max 3 questions, sensible defaults offered, § S4 readability), then
proceed. Never ask twice, and never block on an answer you can reasonably assume — record the
assumption in `analysis.assumptions` instead. Ask only about the three topics below, and only the
ones whose "Ask when" actually applies:

| Topic | `header` (chip) | Ask when |
|---|---|---|
| Scope boundary — what is explicitly out of scope | `Scope` | The task is open-ended enough that a plausible reading doubles the work. |
| Existing system — greenfield or extending code | `Codebase` | Determines whether Discovery (Stage 1.5) runs at all. |
| Done-ness bar — prototype / production / production + migration | `Quality bar` | The task says "build X" with no quality bar. |

Do not ask a fourth question about domain shape or DDD-fit — Stage 1 infers that from the task text;
asking would be answerable-by-the-model, which Step 0 already forbids.

## Choosing the path

| Path | When | What runs |
|---|---|---|
| **Lite** | Code-local, single bounded context (or `technical` shape), Stage 1 implies ≲3 phases | Stages 1, [1.5 Discovery if existing system], 3, 3.4 (preview shown, non-blocking, no concerns call), 4 → assemble → **one** critic pass, evidence-screened blockers, heal blockers only. Materials stage skipped; `requiredMaterials: []`. |
| **Full** | Anything else — multiple contexts, external materials, migration/rollback, cross-team | All stages, including the Stage 3.4 preview checkpoint (blocking, with concerns call); Stage 2 only when Discovery did not run; **one** gate iteration, with a second authorized only by the narrow escalation in Stage 5 step 7. |

State which path you chose and why in one line before continuing. If a lite run's critic reports a
blocker, upgrade to full for the *remaining* stages — but do not re-run a gate iteration that already
ran purely because the path label changed.

## Orchestration rules

Subagent calls, JSON validation, file-backed handoff, and scratch-file cleanup all follow **§ S3**.
PLAN-specific points on top of that:

- Every PLAN stage is one Agent call — **including Stage 4, which is one call for the whole horizon,
  not one per phase.** Stages 1, 2, 3, 4, the Stage 3 patch calls, the Stage 3.4 concerns call, Stage
  3.5, and all of Stage 5 are `general-purpose` (reasoning only). Stage 1.5 (Discovery) is `Explore`.
  The Stage 3.4 preview assembly is orchestrator work (no Agent call); only its optional concerns
  critique is a subagent.
- The phase-count cap is applied mechanically right after Stage 3, before Stage 4 — see "Phase cap
  and auto-split" below.
- **Fan-out is the cost, not depth.** Parallel calls are faster, never cheaper: each one pays a full
  context load. Whenever a stage would make N similar calls over N items, make one call over the
  whole set instead, unless the items genuinely cannot be judged together (Discovery is the only
  stage that needs its own repository context, and it is already a single call). Stage 4 and the
  Stage 5 blocker verification both follow this rule.
- **A call budget, stated up front.** Before Stage 1, state the expected Agent-call count for the
  chosen path and keep a running count in the final report. Full path with Discovery:
  1 (Stage 1) + 1 (1.5) + 1 (3) + 1 (3.4) + [1 (3.5) if phases were deferred] + 1 (4)
  + 1 (critic) + [≤1 verify] + [≤1 heal] = **8–10 calls**, plus at most 2 Stage 3 patch calls.
  Lite path: **5–7**. If a run is heading past its budget, say so in the final report and name which
  stage overran — do not absorb it silently.

## Phase cap, size target, and auto-split

A roadmap's phase count drives Stage 4's output size and Stage 5's per-iteration JSON size, so it is
bounded directly rather than left to Stage 3's judgment alone. There are two
numbers: a **soft target** the horizon should normally land on, and a **hard ceiling** it may never
exceed — a ceiling that every horizon hits just produces maximum-size horizons and spills the rest
forward.

| Path | Soft target | Hard ceiling | On overflow past the ceiling |
|---|---|---|---|
| Lite | ≤3 (target = ceiling) | 3 | N/A — a task needing more than 3 phases doesn't qualify for lite |
| Full | **3–5 phases** | 7 phases | Auto-split (below) |

Right after Stage 3, before Stage 4, do this mechanically (no LLM call):

**The 3–5 target is a ceiling-shaped target, not a quota.** A horizon whose dependency-closed slice
is genuinely one or two phases ships as one or two phases. Never invent a third.

**Bookkeeping is never a phase.** Updating the ledger, appending to `state.md` / `discoveries.md` /
`blockers.md` / `decisions.md`, re-running gates that already ran, and writing the roadmap's own
artifacts are *steps inside* a phase (or mechanical orchestrator work), never phases of their own.
Applied mechanically right after Stage 3, alongside the oversize and plain-name checks: a phase whose
`expectedResult` names **only** a roadmap file, a ledger, a project-memory file, or "gates green"
with no accompanying code/config/doc deliverable is invalid. Drop it, fold its work into the phase
that actually produces the change, and note the fold in the one-line state note. This is a deletion,
not a redecomposition — do not re-run Stage 3 for it.

1. **Cut to the smallest dependency-closed slice that is still a coherent increment.** If Stage 3
   returned ≤5 phases, keep them all. Otherwise walk `phases` in `order`, building a kept set, and
   stop as soon as the kept set (a) contains **≥3 phases** (or every phase there is, when the whole
   dependency-closed slice is smaller than 3 — the floor never justifies inventing a phase), (b) is
   dependency-closed (every kept phase's `dependsOn` are also kept — pull in forward-referenced
   dependencies), and (c) delivers something a reviewer could point at as newly working toward
   `analysis.objective` — not just scaffolding (at least one kept phase's `expectedResult` is an
   observable capability, not only a type/config/port with no consumer yet). The first prefix meeting
   all three is the horizon. Only continue past **5** kept phases when no dependency-closed prefix of
   ≤5 satisfies (c) — and never past the hard ceiling of 7 (if even the dependency-closed prefix
   needed to reach (c) exceeds 7, keep the closure and flag it in the one-line state note; do not cut
   a dependency).
2. Every phase pushed out goes into `deferredFromPhases` (and from there into the assembled roadmap's
   `deferred`) with the reason `"held for the next Planning Horizon to keep this one small and
   reviewable — the Planning Brief and project memory carry the context forward"`.
3. State the split in one line: how many phases were kept against which target, how many deferred, and
   which success criterion the kept slice delivers.
4. Stage 4 runs only for the kept phases. Between this cut and Stage 4, the kept-phase set goes
   through **Stage 3.4 — Alignment Preview** and, if phases were deferred, **Stage 3.5**. A redirect
   at Stage 3.4 re-runs Stage 3 and returns to step 1 here.

A task that genuinely needs more than 5 phases still gets all of them, just across more than one
Planning Horizon, chained by `deferred` and by Stage 3.5's Planning Brief. That chain is lossless
(the brief + the project memory files carry every deferred concern forward with better grounding than
a frozen plan would), so cutting a horizon short is safe by construction.

## Stage 3.4 — Alignment Preview

Moves the user's first look at the plan **before** the expensive half (Stage 4 fan-out, Stage 5
gate), to the point where the phase list first exists. It runs on every PLAN path; it only *blocks*
on the full path.

**1. Assemble the preview — mechanical, no Agent call.** From outputs already in hand (Stage 1
analysis, Discovery findings, the post-cap kept-phase set), write a plain-language preview to chat
(§ S4). In this order:

- one sentence: what this horizon will produce
- objective and success bar; `domainShape` with a plain gloss ("business — mostly business rules, so
  phases follow DDD boundaries")
- **in scope** / **out of scope (deferred)** — short bullet lists
- **the phases** — one line each: `<plain name> — <what it delivers>` (from `expectedResult`), in
  `order`; add the one-line `rationale` under any phase whose need isn't obvious from the name
- what was cut to the next horizon, if anything, and a one-line pointer that it isn't lost
- on existing-system tasks only: 2–3 discovery facts that shaped the decomposition

**2. Light critique — one Agent call, full path only.** `general-purpose`, the **Preview Concerns**
prompt ([../prompts/preview-concerns.md](../prompts/preview-concerns.md)) (inject the analysis + discovery scratch file paths, kept
phases inline, deferred candidates inline). Returns `PreviewConcerns` — up to 5 advisory concerns, no
fixes, no severity. Validate against [../schemas/planning.md](../schemas/planning.md); on malformed output retry once,
then proceed with an empty concerns list. File it to `stage3.4-concerns.json`. Skip this call
entirely on the lite path. Show any concerns to the user under the preview, each as one line with its
`cheapestFix`.

**3. User checkpoint.**

- **Lite path:** print the preview, state in one line that planning is continuing, and proceed to
  Stage 4. Do not open an `AskUserQuestion` round.
- **Full path:** one `AskUserQuestion` round (§ S4). Options:
  - "Build the full roadmap from this (Recommended)"
  - "Simplify — it's more than I need"
  - "Change what's in scope"
  - "Change the phase breakdown"

  On "Recommended" → proceed to Stage 3.5 / Stage 4. On anything else → read the user's own words
  (their "Other" text, or one plain follow-up: "In a sentence or two, what should be different?"),
  then **re-run Stage 3 only** with their feedback plus any concern they endorsed appended as an
  explicit constraint, re-apply the phase-cap cut, and return here with a fresh preview.

**Redirect budget.** At most **2 redirect rounds**. If the third preview still isn't right, proceed
with the current decomposition, record a one-line note into the roadmap `.md` twin's Quality Gate
section and the chat summary, and continue. Do not loop a fourth time.

## Stage 3.5 — Prepare next horizon

Runs only when Stage 3's size-cut deferred phases (`deferredFromPhases` non-empty) — with the 3–5
phase soft target, the common case. Skip it only when everything fit in one small horizon with
nothing left over.

One Agent call with the **Prepare Next Horizon** prompt (`prompts/prepare-next-horizon.md`) (inject the deferred phase candidates, the
kept-phase set, the task analysis, and discovery findings). Its job is **not** to plan the next
horizon's phases — that is the next PLAN run's Stage 3 — but to reduce the next planner's
uncertainty. Returns a `PlanningBrief`: `unknowns[]`, `research[]`, `decisionsNeeded[]`,
`artifactsToInspect[]`, and `recommendedNextHorizonScope` (one paragraph — a scope hint, not a phase
list).

Write the result to `docs/roadmaps/<project-slug>/next-horizon-brief.md` (overwrite — it always
describes the *next* unstarted horizon). This is the Planning Brief the next PLAN run's Step -1 reads.

## Pipeline

### Stage 1 — Analyze task, bound the scope, classify domain shape

One Agent call with the **Analyze Task** prompt (`prompts/analyze-task.md`) (inject the task, Step 0 answers, any
`acceptanceCriteria`, the **Scoping** checklist, and — on a continuation horizon only — the project
memory file paths from Step -1). Returns `TaskAnalysis`: `objective`, `successDefinition`,
`assumptions[]`, `risks[]`, `outOfScope[]`, `ubiquitousLanguage[]`, and `domainShape` (`business` |
`technical`) with a one-line `domainShapeReason`.

On a continuation horizon, `vision.md` is authoritative for the long-term objective — this stage's
`objective` must be this horizon's slice of it, not a competing restatement. `state.md` and
`discoveryFindings` accumulated so far supersede assumption where they conflict — do not assume
something `state.md` already states as fact. `decisions.md` entries are binding: do not re-open a
decision already recorded there; if the task text seems to contradict one, keep the decision and
surface the conflict as a `risks[]` entry instead of silently reversing it. `blockers.md` entries are
open questions the previous horizon left unresolved — resolving one is a legitimate objective for
this horizon, but an unresolved blocker must not be silently assumed away.

`outOfScope` must be non-empty. `domainShape` drives how strictly Stage 3 and the `ddd-boundaries`
rubric dimension apply — see [../principles.md](../principles.md).

`domainShape` is a claim, not a fact, until Stage 5 checks it. A `business` task misclassified as
`technical` strips away bounded-context and layer-direction protection from real domain logic — the
exact failure mode this pipeline exists to prevent. Stage 1's classification is re-scored, not just
trusted, by the `domain-shape-fit` rubric dimension in Stage 5; nothing before Stage 5 should treat
`domainShape` as settled.

### Stage 1.5 — Discovery (full and lite paths, only when extending an existing system)

Skip this stage entirely on greenfield tasks — there is nothing to discover. Otherwise, one Agent
call with `subagent_type: Explore` and the **Discovery** prompt (`prompts/discovery.md`) (inject task + Stage 1 JSON). The
agent actually reads the repo (file structure, relevant modules, existing schemas/APIs/conventions)
and returns `{ discoveryFindings: DiscoveryFinding[] }` — grounded facts, not enumerated needs. This
directly replaces assumptions Stage 1 would otherwise have had to record blind.

This is the single highest-leverage stage in the PLAN pipeline: grounding the plan in what actually
exists improves accuracy more than another critic iteration would.

### Stage 2 — Gather resources (full path, and only when Discovery did NOT run)

**Skip this stage whenever Stage 1.5 ran.** Discovery has real repository access and already
established what exists; Stage 2 is a reasoning-only enumeration on top of the same inputs, and what
it can still add — genuinely external materials (a credential, a third-party API contract, a document
nobody has) — is something Stage 3 can name in a phase's `inputs` directly. So:

- **Discovery ran** → skip Stage 2, set `requiredMaterials: []`, and instruct Stage 3 (in the same
  call it was already going to get) to list any genuinely external, not-yet-available material as an
  `inputs` entry on the phase that needs it, prefixed `EXTERNAL: `. The orchestrator lifts those into
  `requiredMaterials` mechanically after Stage 3, with `whyNeeded` set to that phase's goal. State
  `stage 2: skipped (discovery ran); N external materials lifted from phase inputs`.
- **Greenfield task, so Discovery was skipped** → run Stage 2 as below. This is the only case where
  no stage has looked at reality yet and the enumeration is load-bearing.

When it runs: one Agent call with the **Gather Resources** prompt (`prompts/gather-resources.md`) (inject task + Stage 1 JSON + Stage 1.5 findings,
if any). Returns `{ requiredMaterials: MaterialResource[] }`. The subagent enumerates only — it must
not fetch anything (Discovery already did the reading Stage 2 used to lack). Every material must name
the phase-level need it unblocks and must not duplicate something Discovery already found; a material
no phase consumes is speculative and must be dropped.

### Stage 3 — Decompose phases along boundaries

One Agent call with the **Decompose Phases** prompt (`prompts/decompose-phases.md`) (inject task + analysis + discovery findings +
materials + the **Decomposition** checklist, which branches on `domainShape`). Returns
`{ phases: PhaseSkeleton[] }`, at least 1 phase.

Hard rules — every phase is small or medium blast radius with exactly one deliverable. For
`business`-shaped tasks, every phase carries a `boundedContext` and a `layer`
(`domain`|`application`|`infrastructure`|`interface`|`cross-cutting`), and a phase spanning two
bounded contexts must be split. For `technical`-shaped tasks, `boundedContext` becomes the pipeline
stage or subsystem name (still required, just not a DDD bounded context) and `layer` is still
required but judged loosely — see [../principles.md](../principles.md).

**How a failed post-Stage-3 check is fixed — the patch call.** The three checks below (oversize,
plain-name, stylesheet) each detect a *local* defect in named phases: the decomposition axis is fine,
a few phases are shaped wrong. Fixing that never justifies re-running Stage 3, which reloads the task,
analysis, discovery findings, and the whole Decomposition checklist to re-derive phases that were
mostly correct. Instead:

1. **Fix it with no call at all where the fix is mechanical.** A name that is identifier-shaped or
   over 8 words is rewritten in place to `<imperative verb drawn from the phase goal> <object>`; a
   bookkeeping-only phase is deleted and folded (see above). Note the substitution in the one-line
   state note. Only a defect needing judgment — how to split a phase, how to structure a stylesheet
   directory, how to rewrite an abstract name whose intent is unclear — reaches step 2.
2. **One `general-purpose` Agent call with the Patch Phases prompt** ([../prompts/patch-phases.md](../prompts/patch-phases.md)), carrying **only**
   the offending phase objects and one instruction string. Splice the returned phases back into the
   full set by `id`. Validate afterwards that no non-offending phase changed, that `dependsOn` still
   resolves, and that layer direction still holds; if the splice broke any of those, discard the patch
   and fall through to step 3.
3. **Budget: at most 2 patch calls per PLAN run, across all three checks combined.** Batch every
   defect outstanding at the same moment into one call — run the oversize, plain-name, and stylesheet
   checks together, collect every flagged phase, and send one instruction listing each phase id with
   what is wrong with it. If defects remain after the budget, keep the phases, record each in the
   roadmap's `deferred`-adjacent notes, and let the Stage 5 `phase-blast-radius` dimension carry it —
   do not loop and do not re-run Stage 3.

Stage 3 is re-run in exactly two situations, both of which mean the decomposition *axis* is wrong, not
its phrasing: a Stage 3.4 user redirect, and the Stage 5 healer's one-time `needsRedecomposition`
escape hatch.

**Oversize-phase check, mechanical, run with the other two checks right after Stage 3 and before the
phase-cut step above.** A
phase whose `expectedResult` enumerates **more than two distinct artifacts** (heuristic: split the
string on top-level `" and "`, `";"`, and comma-joined noun phrases — 3+ concrete deliverables such
as separate modules, types, files, or a port *and* its adapter in the same phase), **or** whose
`inputs` list has **more than 4 entries**, is over one deliverable regardless of its `blastRadius`
label. Send those phase ids to the patch call with the instruction "split each of these into
one-deliverable phases".

**Every phase must be executable by a developer who was not in the planning discussion.** Stage 3's
prompt requires each phase to carry, in plain language: `name` (WHAT — a concrete-verb phrase),
`rationale` (WHY, assuming zero knowledge of this codebase or of any prior architecture discussion),
`filesAffected` (WHERE), `changes` (HOW it should work), plus the `rubric` Stage 4 adds (HOW to
verify) and `expectedResult` (what DONE means). No ADR terminology, internal abbreviations,
LLM-planning vocabulary, or unexplained internal-abstraction names — technical terms are allowed but
explained on first use.

**Plain-name check, mechanical, right after Stage 3 (alongside the oversize check).** Flag any phase
whose `name`:
- contains a `-`-joined kebab token or otherwise reads as an identifier, **or**
- is built on an abstract verb — `rewire`, `repin`, `re-pin`, `align`, `realign`, `finalize`,
  `consolidate`, `integrate`, `orchestrate`, `harmonize`, `unify`, or contains `semantics`,
  `methodology`, `sign-off`/`signoff`, `ADR`, **or**
- exceeds 8 words, **or**
- can't be understood without the plan (uses an internal-abstraction name absent from
  `analysis.ubiquitousLanguage`).

Rewrite mechanically (patch-call step 1) every name that is identifier-shaped or over 8 words —
that needs no model. Only a name built on an abstract verb, or one that can't be understood without
the plan, goes to the patch call, with the instruction "rename to a plain concrete-verb phrase a
developer who wasn't in planning understands, and fill any thin `rationale` / `filesAffected` /
`changes`". A missing `rationale`/`filesAffected`/`changes` after that is a Stage 3.4
`unclear-to-outsider` concern, surfaced to the user rather than healed silently.

**Stylesheet-structure check, mechanical, right after Stage 3 (alongside the oversize, plain-name,
and bookkeeping checks).** Flag any phase whose `filesAffected` or `changes`:
- create or append to **one** `.css` / `.scss` / `.sass` / `.less` / styled-`.ts`/`.js` style file
  that the phase's own `changes` imply will exceed ~400 lines, **or**
- route more than one component's / feature's / route's styles into a single shared style file, **or**
- name an existing style file already over ~400 lines as a place to add more.

Send those phase ids to the patch call with the instruction: "split the styles into a
maintainable directory — one file per component/feature, or a layer structure
(`styles/base/`, `styles/components/`, `styles/layouts/`, `styles/utilities/` or the project's
existing convention) — with a single small entry/barrel stylesheet that imports them; the phase's
`filesAffected` must name the directory and the split files, not one monolith". On a greenfield
styling phase, the check applies to the paths the phase proposes to create.

### Stage 4 — Invent per-phase rubrics (one call for the whole horizon)

**One Agent call total**, not one per phase. Write the kept phase set to its scratch file first
(§ S3), then make a single call with the **Invent Rubrics** prompt (`prompts/invent-rubrics.md`) (inject the phases *file path* +
objective + domain shape + ubiquitous language + `acceptanceCriteria` if supplied). It returns
`{ rubrics: { "<phaseId>": { rubric: [3..6 dimensions], healerHint: string }, ... } }` — one entry per
kept phase.

A horizon is at most 7 phases, and rubric dimensions are heavily stereotyped across the phases of one
roadmap, so judging them together costs roughly one call's context instead of N and makes the set more
coherent: the model can see that it is about to give three phases the same dimension and sharpen them
apart. Fanning out bought latency, never tokens.

**Validate the mapping before merging.** Every kept phase id must appear exactly once as a key, and no
key may name a phase that isn't in the kept set. On a mismatch, retry the call once with the missing
or extra ids named (the § S3 single-retry budget). If it fails again, generate the missing phases'
rubrics with one further call scoped to just those phases, and if *that* fails, stop and report —
never ship a phase with no rubric, and never copy another phase's rubric onto it.

**Watch for flattening.** One call over all phases risks near-duplicate rubrics. After merging, check
mechanically: if any two phases share more than half their `dimensionId`s *and* those shared
dimensions' `passCriteria` are byte-identical, the call flattened. Retry once with those phase ids
named and "these phases received interchangeable rubrics — give each dimensions grounded in that
phase's own deliverable". If still flat, keep them and record it as a Stage 3.4-style note in the
final report; the `testable-rubrics` dimension at the gate will score it.

This rubric is not just documentation — EXECUTE/VERIFY grades the finished deliverable against exactly these dimensions, so a
vague or ungrounded rubric here becomes an execution-time problem later.

If `acceptanceCriteria` were supplied, at least one rubric dimension must be derived from them
directly rather than invented — the rubric must not silently override the caller's stated bar with
the planner's architectural preferences. The reverse failure is just as real: if honoring a supplied
criterion would mean dropping a rubric dimension that guards a known security or correctness
invariant, keep both — do not let the caller's criteria silently delete the safeguard. Flag the
conflict in that dimension's `ruleStatement` so it is visible at the gate.

**Calibrate the scale, or the gate stops discriminating** — a rubric everything passes at full marks
is measuring nothing. Two requirements on every invented dimension, enforced in the Stage 4 prompt
and spot-checked here:
- `failureExamples` must include at least one **plausible-implementation** failure — a way a
  competent developer's honest attempt would still miss this bar — not only an absurd one ("the file
  is empty"). A dimension whose only failure mode is "they didn't do it" is a restatement of the
  goal; drop it.
- `minScore` is the bar for *acceptable*, not for *perfect*. The prompt states the calibration
  explicitly: 10 means no reviewer could ask for more; 8 is the expected score for a competent,
  complete implementation. Grading (VERIFY, Stage V step 5) is given the same calibration.

Merge each entry into its skeleton by `id` to form `RoadmapPhase` objects.

### Assemble the roadmap (no LLM call)

```json
{
  "task": "<task>",
  "analysis": { ... },
  "discoveryFindings": [ ... ],
  "requiredMaterials": [ ... ],
  "phases": [ ... ],
  "successCriteria": [
    "<analysis.successDefinition>",
    "<phase.name>: <phase.expectedResult>"
  ],
  "deferred": [ "<analysis.outOfScope items, plus anything a phase pushed out>" ]
}
```

Before the gate, run these checks yourself — mechanical, no LLM:

- every `dependsOn` id exists; no cycles; `order` is consistent with dependencies
- for `business`-shaped phases only: layer direction is valid. Rank layers innermost-first
  (`domain`=3, `application`=2, `infrastructure`=1, `interface`=0; `cross-cutting` is exempt from
  ranking, it may depend on or be depended on by anything). A phase may only `dependsOn` a phase
  whose rank is **≥** its own. A phase depending on a strictly lower rank (e.g. `domain` dependsOn
  `infrastructure`) is a reversed arrow — fix it directly (re-point the dependency, or flag for
  Stage 3 re-run if unfixable mechanically) rather than spending a critic/verifier round-trip on it.
- every phase `boundedContext` appears in `ubiquitousLanguage` or the objective — soft check only: if
  it fails, add the missing term to `ubiquitousLanguage` yourself rather than treating it as a
  defect.
- every `requiredMaterials` entry is consumed by some phase's `inputs`

Fix mechanical violations directly and note the fix. Send only judgement-level problems (is this
really one bounded context, is this port modeling right, does this phase actually deliver the
objective) to the critic.

### Stage 5 — Quality gate (critic → screen blockers → heal, ONE iteration)

**The gate runs once.** A second iteration is authorized only by the narrow escalation in step 7, and
a third never is. Self-critique's return falls off sharply after the first pass: iteration 1 catches
the real structural defects, while 2 and 3 mostly re-litigate wording and churn scores, at the price
of a full critic + verify + heal cycle each. The lite path has always capped at one pass; the full
path now does too, and what used to be spent on iterations 2–3 is spent instead on showing the user
the residual issues, which they can judge in seconds and the gate cannot.

1. **Critic** Agent call with the **Roadmap Critic** prompt (`prompts/roadmap-critic.md`). Substitute `{{roadmapFilePath}}` and
   `{{skillBaseDir}}` only: the prompt already tells the critic to read
   `{{skillBaseDir}}/rubric.md` in full and the **Critique** checklist section of
   `{{skillBaseDir}}/principles.md` for itself. Do not paste the rubric or the checklist into the
   prompt (§ S3). The prompt states plainly that dependency existence/cycles and layer
   direction were already checked mechanically — the critic must not re-litigate them and should
   treat any remaining `valid-dependencies` concern as necessarily semantic (e.g., "this dependency
   exists and points the right way, but the phase doesn't actually need it"). Returns
   `{ pass, summary, issues[] }`, one issue per rubric dimension, each with `severity`. The rubric
   always includes `domain-shape-fit` regardless of the claimed `domainShape` — the critic checks
   whether the phases' actual content (business nouns, rule-heavy goals) matches what `domainShape`
   claims. Any failure of this dimension is escalated to `blocker` by the orchestrator *regardless of
   the severity the critic assigned it* — a wrong `domainShape` silently switches off the protections
   this whole pipeline exists to apply, so it is treated with the same weight as a dependency cycle.
2. Compute failing issues yourself: `pass === false` **or** `score < minScore`; an unmatched
   `dimensionId` also fails. The critic's `pass` is advisory.
3. **Screen blockers against their own quoted evidence — no Agent call.** The critic is now required
   to return an `evidenceQuote` with every `blocker`: the verbatim text out of the roadmap field at
   `evidencePath` that demonstrates the defect. Most false blockers die here, for free, because a
   critic objecting to something the roadmap doesn't say cannot produce the quote. For each blocker,
   check mechanically:
   - **No `evidenceQuote`, or `evidencePath` doesn't resolve to a real field** → the issue is not
     evidence-backed. Downgrade to `major` and note it; it still reaches the healer.
   - **The quote is not a substring of the field at `evidencePath`** (normalizing whitespace) → the
     critic paraphrased or invented it. **Discard the issue entirely** and record the discard in the
     gate report.
   - **The quote resolves and sits inside the roadmap's `deferred` array, or restates something
     `analysis.outOfScope` names** → discard; objecting to declared non-goals is the single most
     common false blocker.
   - **The quote resolves and the defect is visible in it** → confirmed. Send to the healer.
   State one line: `blockers: <n> raised, <d> discarded on evidence, <g> downgraded, <c> confirmed`.
4. **Verification call — at most one, and only for what the screen left undecided.** A blocker whose
   quote resolves but whose defect is a judgment call the quote alone doesn't settle goes into a
   single `general-purpose` call with the **Verify Blockers** prompt (`prompts/verify-blockers.md`), carrying *all* such issues at
   once. If the screen left none undecided — the common case — **make no call**. `major` issues never
   reach verification; they go straight to the healer (a `blocker` misleads the executor; a `major`
   costs rework the healer absorbs directly — see the parent skill's `../dima-plan-roadmap-ddd-v5-8/CHANGELOG.md` items 1 and 6). If the caller says
   so explicitly ("verify major issues too"), honor it.
5. Route by severity: heal surviving (screened or verified) `blocker` issues and all `major` issues.
   Record surviving `minor` issues as accepted debt and do not heal them.
6. No surviving blocker/major issues → gate passed, done.
7. Otherwise **Healer** Agent call with the **Roadmap Healer** prompt (`prompts/roadmap-healer.md`): current roadmap as
   `{{roadmapJson}}`, surviving issues as `{{failingIssuesJson}}`. Returns the FULL corrected
   roadmap. The healer may not add phases no issue asked for, but **may split one phase into two, or
   merge two into one, when a surviving issue's `fixProposal` specifically calls for it** — e.g.
   "this phase spans two bounded contexts" is a request to split, not just to relabel.
   Splitting/merging in direct response to a named issue is a fix; adding unrelated phases is still
   forbidden growth. Must preserve `deferred` unless an issue names it.

   **Escape hatch: the healer is a patcher, not a rewriter, and must say so when that's not enough.**
   If the surviving issues describe a decomposition that is broken at the structural level — more
   than patch/split/merge can fix (e.g. the whole phase set was cut along the wrong axis, or a
   `domain-shape-fit` blocker means Stage 3 ran under the wrong checklist entirely) — the healer
   returns `{ needsRedecomposition: true, reason: string, failingIssueIds: [...] }` instead of a
   patched roadmap. The orchestrator then re-runs **Stage 3** once (not the whole pipeline), feeding
   it the corrected `domainShape` if that was the cause plus the failing issues as extra constraints,
   regenerates Stage 4 for the new phase set (still one call), and re-enters the gate at step 1. This
   is the **only** thing that authorizes a second gate iteration, it may fire **at most once per
   roadmap**, and a `needsRedecomposition` returned on that second iteration is refused — fall through
   to step 8. Otherwise the healed roadmap is the deliverable: **do not re-run the critic on it.**
   Healing is patching against named issues, and re-scoring a patch is what the removed iterations 2–3
   were spending their budget on. Record what was healed and go to step 8.
8. **Close the gate honestly.** The run ends after one iteration (or two, if the re-decomposition
   escape hatch fired). Keep the roadmap as it stands and report, per **§ Honesty**:
   - every issue healed, every issue discarded on evidence with why, and every unresolved `major` or
     `minor` issue carried as accepted debt, each in one plain line;
   - a bail-out note if the critic was malformed after retry, the healer failed after retry, or the
     re-decomposition fired and still failed — in those cases keep the best roadmap so far and say so.

   **Do not offer to "run the gate again" as a fix, and do not run it again unprompted.** If the
   residual issues look serious to the user, the right next move is REVIEW mode (a fresh read-only
   pass with repository access, which a second critic iteration does not have) or REPLAN — both of
   which see something the gate has already seen twice and cannot.

## PLAN output

Derive a kebab-case slug (≤6 words) from the task (or reuse the project's established slug — § S1),
and the horizon number from Step -1. Two files per horizon, in a per-project directory:

1. `docs/roadmaps/<project-slug>/horizons/horizon-<NN>-<slug>-roadmap.json` — the final roadmap for
   this horizon, pretty-printed, exactly the `Roadmap` shape; EXECUTE reads it identically whether or
   not it's part of a multi-horizon project. `<NN>` is zero-padded (`01`, `02`, …).
2. `docs/roadmaps/<project-slug>/horizons/horizon-<NN>-<slug>-roadmap.md` — human-readable twin, two
   layers: Layer 1 orients a reader in ~30 seconds; Layer 2 is executable by a developer who was not
   in the planning discussion. Every skill term is glossed on first use; no identifier-shaped phase
   names in prose.

   **Layer 1 — Executive Summary** (top of the file):
   - **🎯 What are we trying to achieve?** — 2–4 plain sentences, `analysis.objective` +
     `successDefinition` with the jargon removed.
   - **🧠 Why does this change need to happen?** — the current problem in plain language, assuming no
     knowledge of this codebase, drawn from `analysis` + discovery findings.
   - **At a glance** — a compact block: number of phases; **complexity** (Low / Medium / High — your
     call from blast radii, phase count, and how much the gate had to heal); **main risk** (the top
     `analysis.risks` entry, plainly stated); **quality/performance target** (from
     `acceptanceCriteria` or the success definition, if any — omit the line if none); **testing
     focus** (themes recurring across the phase rubrics).

   **Layer 2 — Implementation plan:**
   - **Order of work** — the dependency chain as a vertical list of **plain phase names** with a
     one-line "why this comes after the previous" per step, in this arrow form:
     ```
     Phase 1 — Add streaming SSE parser
             ↓  (Phase 2 checks the parser didn't change existing output)
     Phase 2 — Confirm existing transformer output is unchanged
     ``` Keep a mermaid `graph TD` below it, nodes labelled with the plain name and the
     Technical ID in parentheses.
   - **Per phase**, in this order:
     - `### Phase N — <name>` (the plain name)
     - one line: `Technical ID: <id>` · bounded context · layer · blast radius
     - **Goal** — what will exist after this phase (`goal` + `expectedResult`)
     - **Why** — `rationale`
     - **Changes** — `changes[]` as bullets
     - **Files / areas** — `filesAffected[]`
     - **How to verify** — one bullet per rubric dimension: its `label` + lead `passCriteria`
     - **Done when** — `expectedResult`, and "every check under *How to verify* passes its bar"
     - **Depends on** — plain names of `dependsOn` phases, or "nothing — can start immediately"
     - **Rollback** — `compensation`, only if the phase has one
     - **Reference** (collapsed sub-block) — the full rubric table (`ruleStatement`, `passCriteria`,
       `failureExamples`, `minScore`) and `healerHint`, kept for EXECUTE mode but no longer the
       primary read
   - **Discovery Findings** — table: area / finding / file path / implication (omit on greenfield
     tasks where Stage 1.5 was skipped)
   - **Out of Scope** — the `deferred` list, each with its reason
   - **Required Materials** — table (omit entirely on lite path rather than printing empty)
   - **Success Criteria** — the list
   - **Alignment Preview** — concerns raised at Stage 3.4 (if any), whether the user redirected and
     how many rounds, and any best-effort note if the redirect budget was exhausted (omit the section
     entirely if the user accepted the first preview with no concerns)
   - **Quality Gate** — path taken; issues raised → discarded on evidence (with why) → healed;
     accepted debt; whether the one optional verification call ran; final verdict
   - **Cost** — Agent calls actually made against the budget stated before Stage 1, and a note naming
     any stage that overran it
   - **Full analysis** — `domainShape` + reason, ubiquitous language table, assumptions, full risks
     list (moved here from the top so Layer 1 stays short)

**Project memory writes** — mechanical, no LLM, after the gate passes and before the chat summary.
Follow the "When each file is written" table in [../schemas/execution.md](../schemas/execution.md) "Project memory files"
— it is the single source for which file gets which entry on horizon 1 vs. every horizon, and it
covers the Stage 3.5 case (`next-horizon-brief.md` is already written by Stage 3.5; its `unknowns[]`
also get appended to `blockers.md`).

Before the chat summary, delete the `docs/roadmaps/.tmp/<slug>/` scratch directory (§ S3).

Finish with a chat summary in two parts:

**Short answer** — 2–4 plain sentences a non-expert reads in one pass: what the roadmap will and
won't do, and why. If the original task was posed as a question (e.g. "do we need a stream
abstraction?"), answer that question first, in plain words, before anything else.

**At a glance** — a compact block, one item per line:
- Implementation: N phases (and, if the size cut deferred phases, how many went to the next horizon +
  a one-line pointer to the Planning Brief)
- Complexity: Low / Medium / High
- Main risk: the top risk, plainly stated
- Target: the quality/performance bar, if any (omit if none)
- Testing focus: the recurring test themes
- Then the mechanical details: project slug, horizon number, path taken, domain shape (glossed on
  first use — e.g. "business: mostly business rules, so phases follow DDD boundaries"), whether
  Discovery ran, whether the user redirected at the Alignment Preview and how many rounds, gate
  verdict, accepted-debt count
- Both roadmap file paths, and a one-line pointer that the roadmap can now be executed with
  `/dima-plan-roadmap-ddd-v5-8-manual execute docs/roadmaps/<project-slug>/horizons/horizon-<NN>-<slug>-roadmap.json`

Gloss every skill term on first use (§ S4). The per-phase detail the user executes from lives in the
`.md` twin's Executive Summary and Implementation plan — point there rather than dumping the phase
list into chat.

---

**Schema note (v5.12):** `schemas.md` split in two. The stage envelopes and gate shapes this mode
uses are in [../schemas/planning.md](../schemas/planning.md); the `Roadmap` / `PhaseSkeleton` /
`RubricDimension` shapes it assembles, and the project-memory conventions it writes, are in
[../schemas/execution.md](../schemas/execution.md). This mode reads both.
