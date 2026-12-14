# PLAN — Stages 1 to 3.5 (analyze, discover, decompose, cut, preview)

Part of PLAN mode — read it when Step 0 / Step 0.7 are done and Stage 1 is next, not before. Starts from [plan.md](plan.md), whose
rules (orchestration, call budget, path choice, § S1/S3/S4/Honesty) still apply.

**Read at this point too:** the `TaskAnalysis`, `LanguageTerm`, `DiscoveryFinding`, `MaterialResource`, `CandidPlanReview` and `PlanningBrief` sections of [../schemas/planning.md](../schemas/planning.md) and the `PhaseSkeleton` section of [../schemas/execution.md](../schemas/execution.md); each stage's prompt file only when that stage runs. Not `principles.md` — the Stage 1 and Stage 3 helpers read their checklists from disk themselves.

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
call with `subagent_type: Explore` and the **Discovery** prompt (`prompts/discovery.md`) (inject task + Stage 1 JSON + the Step 0.5 guards file path). The
agent actually reads the repo (file structure, relevant modules, existing schemas/APIs/conventions)
and returns `{ discoveryFindings: DiscoveryFinding[] }` — grounded facts, not enumerated needs. This
directly replaces assumptions Stage 1 would otherwise have had to record blind.

This is the single highest-leverage stage in the PLAN pipeline: grounding the plan in what actually
exists improves accuracy more than another critic iteration would.

### Stage 1.6 — Prerequisite check (v5-11, every path, orchestrator — no extra Agent call)

The main cause of nested horizons: a horizon starts while something it relies on is missing or
undecided. Before decomposing, take the prerequisite list — Discovery's `needs:` findings when
Discovery ran, otherwise derived by the orchestrator from the analysis — and give each one a
status:

- `present` — verified in the repo (file path / symbol cited). No question.
- `decided` — settled in `decisions.md` or by a Step 0 answer. No question.
- `unknown` — the repo cannot answer it → a grilling question (Step 0 format) with a recommended
  answer.
- `missing` — needed but absent. Choose one resolution and confirm it with the user: **fold in**
  (add a prerequisite phase at the front of this horizon, only if it fits the phase cap),
  **prerequisite horizon first** (stop: plan the smaller horizon now, record this one's task in
  `next-horizon-brief.md`), or **out of scope with a stub** (record in `analysis.assumptions` and
  `blockers.md`). Recommend the one that keeps the final goal closest.

**A live run is a prerequisite too (v5.20).** When the task or the analysis implies a phase will be
graded on a live run — a real AI provider, an external API, a browser against a running server — add
"`<that command>` finishes" to the list. It is `present` only when an earlier log or ledger note shows
that same command finishing (cite the path); otherwise it is `missing`, and the three resolutions read:
**a measuring phase first** (fold in), **a separate horizon first**, or **drop the live check** (the
rubric then grades only what runs offline, and the gap is recorded in `blockers.md`). In one past
project 29 live-run checks were waived because nobody had proved the run finishes.

Emit one line: `prerequisites: <p> present, <d> decided, <u> asked, <m> missing → <resolutions>`.
Pass the resolved list to Stage 3 as an explicit constraint: no phase may rely on a prerequisite
that is not `present`, `decided`, or folded in.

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
materials + the Step 0.5 guards file path + the **Decomposition** checklist, which branches on
`domainShape`). Returns
`{ phases: PhaseSkeleton[] }`, at least 1 phase.

Hard rules — every phase is small or medium blast radius with exactly one deliverable. For
`business`-shaped tasks, every phase carries a `boundedContext` and a `layer`
(`domain`|`application`|`infrastructure`|`interface`|`cross-cutting`), and a phase spanning two
bounded contexts must be split. For `technical`-shaped tasks, `boundedContext` becomes the pipeline
stage or subsystem name (still required, just not a DDD bounded context) and `layer` is still
required but judged loosely — see [../principles.md](../principles.md).

**How a failed post-Stage-3 check is fixed — the patch call.** The five checks below (oversize,
plain-name, stylesheet, guard, limit) each detect a *local* defect in named phases: the decomposition axis is fine,
a few phases are shaped wrong. Fixing that never justifies re-running Stage 3, which reloads the task,
analysis, discovery findings, and the whole Decomposition checklist to re-derive phases that were
mostly correct. Instead:

1. **Fix it with no call at all where the fix is mechanical.** A name that is identifier-shaped or
   over 8 words is rewritten in place to `<imperative verb drawn from the phase goal> <object>`; a
   bookkeeping-only phase is deleted and folded (see "Bookkeeping is never a phase" below). Note the substitution in the one-line
   state note. Only a defect needing judgment — how to split a phase, how to structure a stylesheet
   directory, how to rewrite an abstract name whose intent is unclear — reaches step 2.
2. **One `general-purpose` Agent call with the Patch Phases prompt** ([../prompts/patch-phases.md](../prompts/patch-phases.md)), carrying **only**
   the offending phase objects and one instruction string. Splice the returned phases back into the
   full set by `id`. Validate afterwards that no non-offending phase changed, that `dependsOn` still
   resolves, and that layer direction still holds; if the splice broke any of those, discard the patch
   and fall through to step 3.
3. **Budget: at most 2 patch calls per PLAN run, across all five checks combined.** Batch every
   defect outstanding at the same moment into one call — run the oversize, plain-name, stylesheet, guard
   and limit checks together, collect every flagged phase, and send one instruction listing each phase id with
   what is wrong with it. If defects remain after the budget, keep the phases, record each in the
   roadmap's `deferred`-adjacent notes, and let the Stage 5 `phase-blast-radius` dimension carry it —
   do not loop and do not re-run Stage 3.

Stage 3 is re-run in exactly two situations, both of which mean the decomposition *axis* is wrong, not
its phrasing: a Stage 3.4 user redirect, and the Stage 5 healer's one-time `needsRedecomposition`
escape hatch.

**Oversize-phase check, mechanical, run with the other two checks right after Stage 3 and before the
phase-cut step ("Phase cap, size target, and auto-split", below).** A
phase whose `expectedResult` enumerates **more than two distinct artifacts** (heuristic: split the
string on top-level `" and "`, `";"`, and comma-joined noun phrases — 3+ concrete deliverables such
as separate modules, types, files, or a port *and* its adapter in the same phase), **or** whose
`inputs` list has **more than 4 entries**, is over one deliverable regardless of its `blastRadius`
label. **Exempt:** a phase planned under the small-slice rule (Decomposition checklist) — `layer:
"cross-cutting"` with a `rationale` that says it is one small slice across layers. For those the
test is size instead: more than 10 `filesAffected` entries, or `changes` implying well over ~250
changed lines, is oversize. Send those phase ids to the patch call with the instruction "split each of these into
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

**Guard check, mechanical, right after Stage 3 (alongside the other checks).** Skip when
`repoGuards` is empty. For every phase, compare `filesAffected` and `changes` against the Step 0.5
inventory and flag the phase when:
- a path in `filesAffected` falls under a guard's `paths` and the phase has no `guardNotes` entry
  beginning with that guard's `id`, **or**
- `changes` contains a bypass — `--no-verify`, a lint-disable comment, editing a hook script or its
  config, loosening `permissions` — and the task text did not ask for that guard to change, **or**
- a `guardNotes` entry names a guard `id` that is not in the inventory.

Send flagged phase ids to the patch call with the instruction: "these phases collide with repo
guards <ids + each guard's `enforces` line>; rewrite `changes` / `filesAffected` so the phase complies
(include whatever the guard requires — the companion test, the regenerated file, the allowed import
path), and add a `guardNotes` entry per guard saying how; do not disable or bypass the guard". A
collision that cannot be resolved by complying — the task genuinely needs what the guard forbids — is
not patched: it is shown at Stage 3.4 as a concern on **every** path (lite included), in plain words,
with the guard's source file named, and the user decides.

**Limit check, mechanical, alongside the guard check (v5.20).** Skip when `stage0-limits.json` is
empty. Run `python3 <skill>/scripts/plancheck.py limits docs/roadmaps/.tmp/<slug>/stage3-phases.json
docs/roadmaps/.tmp/<slug>/stage0-limits.json` (from the repo root).
It counts the real files in every folder a phase adds a file to (counting files earlier phases add)
and the real lines of every file a phase grows. Each flagged phase goes to the patch call with: "this
phase adds a file to a folder at its limit / grows a file near its line limit (<the script's line>);
put the new code in a new or split folder, or split the file, and list those paths in
`filesAffected`". The text-only guard check cannot see these numbers — in one past project, plans
collided with a folder or file-size hook 47 times.

Repo-wide guards (empty `paths` — e.g. a pre-commit that runs lint and tests) need no per-phase note:
they apply to every phase, Stage 4 is told about them, and VERIFY runs their commands as gates.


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
- when Step 0.5 found guards: one line naming how many the plan works under, plus one line per
  guard that actually shaped a phase (`<what it enforces> → <which phase, how it complies>`), and
  any unresolved guard collision from the guard check

**2. Candid review — one Agent call, every path (v5.21).** `general-purpose`, the **Candid Plan
Review** prompt ([../prompts/candid-plan.md](../prompts/candid-plan.md)) (inject the skill base dir,
`docs/roadmaps/LESSONS.md`, the analysis + discovery scratch file paths, `decisions.md`, kept phases
inline, deferred candidates inline). It judges the decomposition against the fixed standard in
`candid.md` — right problem, simplest that works, reliable (with the size check), fits the repo — and
returns a `CandidPlanReview`. Validate against [../schemas/planning.md](../schemas/planning.md); retry
once on malformed output (including empty `evidence`), then proceed with a one-line note
`candid review: unavailable` and treat it as Go. A `go` whose `sizeChecks` has an `ok: false` is a
`rethink` — apply that mechanically. File it to `stage3.4-candid.json`.

Show it under the preview, always, in this form (§ S4 plain words):

- `Candid review: Go` or `Candid review: Rethink`
- `Biggest worry: <biggestWorry>`
- each size check as `<what>: <math> vs <limit> — ok | over`
- on Rethink: `Simpler path: <simplerPath>`
- the other `concerns`, one line each with its `cheapestFix`

**3. User checkpoint.**

- **Closing assumptions list (v5-11, both paths).** Under the preview, list every unconfirmed
  `analysis.assumptions` entry and every minor decision the planner made on its own, one line each
  with the chosen answer, in the § S4 list format (numbered, ≤ 12 words a line, ≤ 8 lines, the rest
  grouped as "+ N minor items"). Plus one line per prerequisite with status `missing` and its resolution
  (Stage 1.6). The user confirms or corrects it in this same checkpoint; corrections that change
  scope or phases count as a redirect.
- **Rethink blocks, on every path.** When the candid verdict is `rethink`, the checkpoint is one
  `AskUserQuestion` (§ S4) asked before anything else, the question stating the Rethink in one plain
  sentence. Options:
  - "Change the plan along the simpler path (Recommended)" → a redirect: re-run Stage 3 with
    `simplerPath` appended as an explicit constraint, then return here (counts toward the redirect
    budget below; the candid review runs again on the new preview).
  - "Go ahead as planned" → ask for the reason in one sentence, append one `decisions.md` line
    `<date> | horizon <N> | rethink-overruled: <biggestWorry, shortened> — <user's reason>`, and
    continue to the normal checkpoint below.
  - "Drop the part it objects to" → re-run Stage 3 with that part moved to `outOfScope`.
  Never pick for the user; never treat silence or "ok" to a different question as go-ahead.
- **Lite path:** print the preview and the assumptions list, then one `AskUserQuestion` with
  "Looks right — continue (Recommended)" / "Correct something". With no assumptions and no missing
  prerequisites, state in one line that planning is continuing and proceed without asking.
- **Full path:** one `AskUserQuestion` round (§ S4). Options:
  - "Build the full roadmap from this (Recommended)"
  - "Simplify — it's more than I need"
  - "Change what's in scope"
  - "Change the phase breakdown"

  On "Recommended" → proceed to Stage 3.5 / Stage 4. On anything else → read the user's own words
  (their "Other" text, or one plain follow-up: "In a sentence or two, what should be different?"),
  then **re-run Stage 3 only** with their feedback plus any concern they endorsed (and, when the
  user names it, the candid `simplerPath`) appended as an
  explicit constraint, re-apply the phase-cap cut, and return here with a fresh preview.

**Redirect budget.** At most **2 redirect rounds**, Rethink redirects included. If the third preview still isn't right (or still a Rethink — then record it as `rethink-overruled: redirect budget spent` in `decisions.md`), proceed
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


When the preview is accepted (and Stage 3.5 has run, if phases were deferred), read [plan-gate.md](plan-gate.md).
