# v5.21.0 (folder `v5-11`) — candid review of plans and code

Grilled with the user. The gap: the Stage 5 critic scores a plan's *form*, and the Stage V grade
scores code against the rubric the plan *itself* wrote — so a plan heading the wrong way passes
both, and so does code that follows it faithfully. Evidence, from boky: on 2026-10-18 the
`chapter-plan-reviewer` plan wrote down that inline deltas risk MongoDB's 16 MB document limit; the
next day `desktop-widget` horizon 6 kept ~28 KB per prose Turn inline in the same run record; on
2026-12-09 a 64-Chapter book failed every save from Chapter 41 (587 deltas), found only after a long,
costly full run (fix: `stage-delta-store.ts`). The knowledge existed; it never crossed projects and
nobody did the arithmetic.

- **`candid.md`** — the fixed outside standard: four questions (right problem, simplest that works,
  reliable, fits the repo), each answered with evidence; a hard **size check** (`per-item × largest
  real count = total` vs the storage limit; missing math on an accumulating store, unbounded growth,
  or within 2× of the limit is a Rethink); verdict **Go / Rethink**; a **biggest worry** always, even
  on Go; "no real concern" only with evidence of what was checked; taste is never a Rethink.
- **Plan side.** Stage 3.4's optional "preview concerns" call is replaced by the **candid plan
  review** (`prompts/candid-plan.md`, output `CandidPlanReview`), now on **every** path — the lite
  path gains one call (budget 7–9). The `over-engineered` concern kind is folded into question 2.
  `plan --like` gives one inside its single call (a flaw the reference already has is a Rethink, not
  a precedent); REPLAN's delta gives one over the changed phases only. **Rethink blocks** for the
  user: change along `simplerPath` (recommended, counts as a redirect), go ahead (reason appended to
  `decisions.md` as `rethink-overruled:`), or drop that part. The roadmap `.md` twin gains a
  **Candid Review** section.
- **Code side.** The Stage V helper (`prompts/verify-phase.md`) adds Step C in the same call — no
  extra call. Stage V step 5b: a Rethink blocks the phase (`RETHINK:` reason, `PhaseFailure`
  `kind: "rethink"`) before any healer runs; the user picks redo along the simpler path (one per
  phase, `resolvedBy: "redo"`), replan, or keep (`resolvedBy: "kept"`, reason in `decisions.md`).
- **Lessons file.** `docs/roadmaps/LESSONS.md`, repo-wide, ≤30 lines, read by every candid review;
  a line is offered after a Rethink resolved by redo/replan, a `missed-prereq:` a rule would have
  prevented, or a cross-project RETRO pattern — written only on the user's yes.
- **RETRO** reads `rethink` failures and `rethink-overruled:` lines and reports how many overruled
  Rethinks later became problems — the signal to tune `candid.md`.
- **Formats.** Additive only: optional `candidReview` on `PhaseExecutionStatus` and `VerifyResult`
  and `ReplanDelta`; `PhaseFailure.kind` gains `rethink`, `resolvedBy` gains `redo` / `kept`;
  `phase.py --check-ledger` accepts them and requires a `rethink` failure whenever a row's candid
  review is a Rethink or has a failing size check. Older horizons run unchanged.
- **`GLOSSARY.md`** added: Candid review, Verdict, Biggest worry, Size check, Lessons file, Rubric grade.

# v5.20.0 (folder `v5-11`) — PLAN checks its claims against the repo; ledgers are checked

From RETRO on `boky/runthar-workflow-manager` (61 horizons, 1,207 events), grilled with the user.
Patterns traced to the skill: rubric lines that misstated existing code (41), phases that touched
files they did not list (59), plans that collided with folder/file-size hooks (47), user questions
carried for up to 25 horizons (52), live-run checks waived because the run was never proven (29),
values dropped by an unlisted schema or helper (16). None of the project's 291 ledger rows carried a
`failures` history, and some ledgers used undefined field names.

- **Stage 4 reads the repo** (`plan-gate.md`, `prompts/invent-rubrics.md`). Same one call. It returns,
  beside `rubrics`: `citations` (file, line, literal for every rubric statement about existing
  behaviour — `plancheck.py citations` confirms each within two lines; one scoped retry, then the
  bullet is dropped if the phase keeps ≥3 dimensions), `fileAdditions` / `ruledOut` for every
  candidate from `plancheck.py candidates` (files that use a code name the phase mentions), and
  `valueHops` (each schema / mapper / export a cross-layer value passes; a dropping hop joins the
  phase). Folded into `filesAffected` / `changes` mechanically — the `Roadmap` format is unchanged.
- **Limit check** (`plan-decompose.md`, post-Stage-3). The memory-brief helper returns `limits` —
  numbers the repo's hooks enforce (files per folder, lines per file). `plancheck.py limits` counts
  real files and lines per phase, cumulative across the horizon, and flags collisions to the patch
  call; re-run after Stage 4 adds files.
- **Old questions** (`plan.md` Step 0). The brief returns `agedQuestions` — open blockers carried 3+
  horizons, counted across `archive/`. The oldest 3 are asked each run: answer (decision line +
  blocker resolved), make it part of this horizon, or drop it.
- **Live runs are prerequisites** (`plan-decompose.md` Stage 1.6). A phase graded on a live run needs
  an earlier log proving the command finishes; otherwise it is `missing` and the user picks a
  measuring phase first, a separate horizon first, or dropping the live check.
- **Ledger check** (`conventions.md` § S2 "Ledger writes" step 4, `scripts/phase.py --check-ledger`).
  After every ledger write: the row just written must match the shape and record every failure its
  own state shows (retries, failing grades, blocks, overrides, unresolved failures on a `done` row).
  Exit 6 stops the mode until the row is fixed. Other rows and the top level only warn. `PhaseFailure.by`
  gains `replan`, which REPLAN already wrote.
- New scratch files: `stage0-limits.json`, `stage4-candidates.json`, `stage4-citations.json`.
  Call budget unchanged.

# v5.19.0 (folder `v5-11`) — PLAN loads its stages one at a time

Follow-up to v5.18 (option A from that review): PLAN still read ~59 KB of `modes/plan.md` plus all of
`principles.md` (25 KB), both schema files and the rubric table before Stage 1.

- **`modes/plan.md` split by stage.** `plan.md` (~15 KB) keeps Input, Step -1 … Step 0.7, path choice,
  orchestration rules and a table of the stage files. `plan-decompose.md` holds Stages 1, 1.5, 1.6, 2,
  3 with the post-Stage-3 checks, the phase cap and auto-split, 3.4 and 3.5; `plan-gate.md` holds
  Stage 4, assembly and Stage 5; `plan-output.md` the roadmap files, memory writes and chat summary.
  Each is read only when its stage is next, so a run that stops early never loads the rest. Text moved
  verbatim; only cross-references changed.
- **Step 0.5 shortened.** The guard-source table duplicated `prompts/memory-brief.md`, which the
  helper reads; `plan.md` keeps the binding rules and the output line.
- **Up-front reads cut.** At the start PLAN reads only `prompts/README.md`, the "Scratch file naming"
  and `MemoryBrief` schema sections, the `RepoGuard` section and the "Horizon-sizing checklist".
  Every other schema section, the rubric minScore table and the memory write table are named at the
  top of the stage file that needs them. The rest of `principles.md` is never read by the
  orchestrator — the Stage 1, 3 and 5 helpers read their checklists from disk already.
- References in `SKILL.md`, `principles.md`, `rubric.md`, `schemas/*`, `replan.md`, `review.md`,
  `map.md`, `plan-template.md` and `prompts/verify-blockers.md` point at the new files.

# v5.18.0 (folder `v5-11`) — smaller starting context on long projects

User report: on a large codebase with many horizons, a run started with 20%+ of the context window
already used, in both PLAN and EXECUTE. Measured on `boky/runthar-workflow-manager` (61 horizons):
PLAN read ~180 KB of skill reference plus ~60 KB of memory (`decisions.md` alone 61 KB, read in full
by rule); EXECUTE read ~100 KB of reference before touching code. MEASURE baseline: average context
per turn 151k (plan), 168k (execute).

- **Brief read (§ S1).** PLAN no longer opens memory files whole. `scripts/memory.py compact` runs the
  five compaction passes mechanically and prints the mandatory report line (`decisions.md` is never
  archived). One `general-purpose` helper reads all memory in full, does the Step 0.5 guard
  inventory, and maps the code the task touches; it returns a `MemoryBrief` (`schemas/planning.md`)
  with every possibly-binding decision verbatim, conflicts with the task, open blockers and
  discoveries, state, vision drift, guards and a code map. Decisions remain binding — the change is
  who reads them. Anything the brief misses is a targeted `grep -i -F` on `decisions.md`.
  Templates are passed to helpers by path ("launcher" prompt), never read by the orchestrator.
  Call budget +1 (full 9–11, lite 6–8). Fallback to the bounded read if the brief fails twice.
- **Stage V helper.** New `modes/stage-v.md` (EXECUTE inline and VERIFY) and
  `prompts/verify-phase.md`. The helper runs every gate and, only when all are green, grades against
  the rubric verbatim with the calibration and "earn each 10" rule; it edits nothing and returns a
  `VerifyResult` (`schemas/execution.md`). The orchestrator records `PhaseFailure`s, fixes red gates,
  applies the mechanical 10→9 demotion, the `healerHint` retry (re-grade pass with `preHealRef`) and
  closure, exactly as before. `GRADER_UNAVAILABLE` rules unchanged. `verify.md` shrank to invocation
  rules (17 KB → 4.5 KB); EXECUTE no longer reads it.
- **Schema split.** `schemas/memory.md` holds the project-memory conventions (10 KB) and is read by
  the modes that manage memory; `schemas/execution.md` keeps a short "Memory writes during a phase"
  card. `TaskAnalysis`, `DiscoveryFinding`, `MaterialResource`, `LanguageTerm` moved to
  `schemas/planning.md`. `schemas/execution.md` 29 KB → ~20 KB.
- **v5-9 and v5-10 archived** out of the skill list (`~/.claude-shared/skills-archive/`) so their
  descriptions stop loading in every session. `v5-8-manual` kept.
- **Roadmap, ledger and memory file formats unchanged.** Not done yet: splitting `modes/plan.md`.

# v5.17.2 (folder `v5-11`) — plain questions, not just short ones

User report (screenshot): questions met the v5.17.1 length limits but were still unreadable —
telegraphic shorthand ("Switch on: ... that retry renames ids"), code ids in chips and labels
("seeded word", "seeded-N"), labels that didn't answer the question.

- **§ S4:** clear beats short; question shape "symptom → ask"; labels answer that exact ask.
- **No-shorthand rule:** no code ids / internal check names unless the user used them; no fragment
  openers, dropped verbs or `;` half-sentences; same word for the same thing throughout.
- **Read-aloud check** before sending; optional ≤3-line context note in chat.
- Limits loosened slightly so sentences can be complete: question ≤35 words, label ≤6, description ≤18.
- Bad/good pair taken from the real report. SKILL.md and plan.md updated to match.
- **File formats still frozen.**

# v5.17.1 (folder `v5-11`) — compact, readable questions

User report: questions and options were hard to read — v5-11's grilling (example + why + consequence
fields per option) piled into long question texts and descriptions.

- **§ S4 rewritten** with hard limits: question ≤25 words, label ≤5 words, description ≤15 words,
  one decision per question, banned-jargon list, good/bad example.
- **Rich options use `preview` cards** (≤6 `Key: value` lines): horizon options, surprise fork.
- **Lists before a question** (assumptions, phase preview): numbered, ≤12 words a line, ≤8 lines.
- **Answer echo** as `✓ topic: choice` lines. SKILL.md, plan.md, execute.md point at § S4.
- **File formats still frozen.**

# v5.17 (folder `v5-11`) — alignment and prerequisites, to stop nested horizons

Problem: horizons nested. A horizon started, found a missing piece or a contradiction mid-way, and
another horizon had to be planned and finished first.

- **Alignment gate** (SKILL.md): horizon options carry unblocks / blocks / rework risk /
  prerequisites, checked against north-star metric + vision.
- **Step 0 grilling**: replaces the single capped round; rounds of ≤3 questions with recommended
  answers until no plan-shaping decision is open. Minor ones go into a closing assumptions list.
- **Step 0.7 contradiction check** against decisions / vision / blockers.
- **Stage 1.6 prerequisite check**: Discovery reports `needs:` / `conflict:` findings; missing
  prerequisites are resolved (fold in / prerequisite horizon first / stub) with user confirmation.
- **Stage 3.4**: closing assumptions list confirmed on both paths.
- **Stage 5**: scope-changing heals need user confirmation.
- **EXECUTE surprise fork**: three options with a recommendation, confirmed by the user; logs
  `missed-prereq:` for RETRO.
- **File formats still frozen.**

# v5.16 (folder `v5-10`) — scoped roadmap read

Measured on boky (392 sessions before 2026-10-06): reading `docs/roadmaps/**` was 16.4MB of 66.3MB
of all tool output; a horizon's roadmap JSON is 60–130KB and its ledger up to 70KB, read whole to
run one phase.

- **`scripts/phase.py`**: validates the roadmap shape, parses and reconciles the ledger, prints the
  status table and one phase's contract, ledger row, repo guards and matching discovery findings
  (about 30KB for a 200KB pair). Read-only.
- **§ S2 "Scoped roadmap read"**: EXECUTE and VERIFY read the roadmap and ledger through it.
- **File formats frozen.** No field added, renamed or removed.

# v5.15 (folder `v5-10`) — cost, measured

Measured on one real project (174 sessions, 16 horizons, 80 finished phases): PLAN on the strongest
model was about half of each horizon's cost, mostly from carrying a ~180k-token context for ~35 turns
and starting ~8 subagents; every horizon was one small tool cut into 5 phases; EXECUTE and VERIFY ran
as separate sessions, each reloading the skill and the project memory (120KB of memory files); the
repo gates never failed a phase on record; of 23 failing grades, ~7 found real code or test
weaknesses and ~16 were about how a memory-file line was worded.

- **`plan --like <horizon>`** (`modes/plan-template.md`, `prompts/template-horizon.md`): one Agent
  call, on a cheaper model, plans a repeat-pattern horizon from a finished one. No Discovery, Stage 4
  or Stage 5. One phase per item. Explicit token only. Returns `fits: false` rather than forcing a
  non-repeat through.
- **Small-slice rule** (Decomposition checklist, oversize check, `phase-blast-radius`): a small
  feature is not cut into one phase per layer.
- **EXECUTE verifies inline by default**; `--implement-only` is the opt-out (named so it cannot be
  confused with git's `--no-verify`, which the skill forbids); `--and-verify` is accepted and a no-op.
  Stage V itself — gates, subagent grade, one `healerHint` retry, block — is unchanged.
- **No paperwork rubric dimensions** (Stage 4 prompt + a mechanical drop after merging).
- **Scoped memory read** for EXECUTE / VERIFY (§ S1): this horizon's lines by `grep`, no compaction.
- **File formats frozen.** No field added, renamed or removed in `Roadmap` or `ExecutionLedger`.

# v2 changelog — response to external critique

This version was written directly against a 7-point critique of `dima-plan-roadmap-ddd`. Each point
below: what was said, what changed, and — where the critique's own suggestion was a trade-off rather
than a free win — what was deliberately kept as a limitation and why.

## 1. "Adversarial verification is weaker than it sounds"

Critique: critic/verifier/healer are all LLMs sharing blind spots; this is model cross-checking, not
independent verification. Suggested: use deterministic checks wherever possible, reserve adversarial
review for genuinely semantic questions.

**Changed:**
- Dependency-id existence, cycle detection, and (business-shaped phases) layer-direction validity are
  now checked mechanically by the orchestrator before Stage 5 ever runs (SKILL.md Assemble step,
  `rubric.md` `valid-dependencies`). These used to be things the critic could raise as findings; now
  they can't be, by construction — there's no LLM judgment involved in "does this dependency graph
  have a cycle."
- Adversarial verification (Stage 5.3) now runs on `blocker`-severity issues only by default; `major`
  issues heal directly.

**Deliberately not fixed:** the core critique — that critic and verifier share blind spots — is
structural to using an LLM at all, and no amount of prompting removes it. Reducing verification scope
to blockers does not make the remaining verification more independent; it just spends the
verification budget where a wrong call is most costly (a blocker actively misleads the executor). The
`reliability by check type` table in SKILL.md's tone section exists specifically so users don't mistake
"passed the gate" for "formally verified."

## 2. "Per-phase rubrics are generated before implementation"

Critique: rubrics encode the planner's assumptions, not the user's true acceptance criteria. Example:
rubric emphasizes architecture purity while the real requirement was idempotency under retries.
Suggested: let users or project conventions contribute acceptance criteria.

**Changed:** SKILL.md's Input section and `prompts.md`'s Analyze Task / Invent Phase prompts now
accept an optional `acceptanceCriteria` argument. When present, Stage 4 must derive at least one
rubric dimension per phase directly from it, and `rubric.md`'s `testable-rubrics` dimension fails a
phase whose rubric ignores supplied criteria in favor of invented architectural preferences.

**Deliberately not fixed:** if the caller supplies nothing, the rubric is still the planner's best
guess — there is no way around that without a human review step, which would defeat the point of an
automated gate. The fix here is "make it easy to override," not "eliminate the guess."

## 3. "DDD may be over-applied to some tasks"

Critique: build tooling, infra automation, compilers, ML pipelines, migrations, and frontend-only
work don't naturally have bounded contexts; forcing the vocabulary makes plans less intuitive.

**Changed:** Stage 1 now classifies `domainShape` (`business` | `technical`) from the task text
(`schemas.md` `TaskAnalysis.domainShape`). `principles.md`'s Decomposition checklist branches on it —
`technical` tasks get subsystem/pipeline-stage cuts instead of bounded contexts, skip
ports-for-domain-concepts, and are scored on idempotency/repeatability instead of layer purity.
`rubric.md`'s `ddd-boundaries` dimension has a lower minScore (5 vs 7) and different pass criteria for
`technical` tasks, and now explicitly fails a `technical` roadmap for *over*-applying DDD vocabulary
it wasn't asked for.

## 4. "Ubiquitous language validation is somewhat artificial"

Critique: checking that a phase's `boundedContext` appears in `ubiquitousLanguage`/the objective is a
lexical proxy, not a conceptual one; a valid bounded context could use a synonym.

**Changed:** SKILL.md's Assemble step now treats this check as soft — a miss adds the term to
`ubiquitousLanguage` rather than being flagged as a defect. It exists to catch vocabulary drift across
stages, not to gate correctness.

**Deliberately not fixed:** making this check "smarter" would mean asking an LLM to judge conceptual
equivalence, which reintroduces exactly the semantic-LLM-checking-LLM problem item 1 is trying to
reduce. A cheap, occasionally-wrong lexical smoke test that never blocks anything is the better trade
than a expensive, still-imperfect semantic one that does.

## 5. "Resource gathering is intentionally shallow"

Critique: Stage 2 enumerates materials but never inspects them — the roadmap can still rest on
assumptions about existing APIs, schemas, or legacy architecture. Suggested: a discovery stage that
actually reads the repo would improve accuracy more than another critic iteration.

**Changed — the largest structural change in this version.** New Stage 1.5 ("Discovery"), which runs
whenever Step 0 establishes the task extends an existing system. Unlike every other stage, it uses
`subagent_type: Explore` (real read access to the repo, not reasoning-only) and returns
`discoveryFindings[]` — facts, not enumerated needs. Stage 2 and Stage 3 both consume it; Stage 2 is
now told explicitly not to re-list what discovery already found. A new rubric dimension,
`grounded-in-discovery`, fails the roadmap if a finding's stated implication isn't reflected anywhere
in the phases, materials, or deferred list.

## 6. "Token and latency cost"

Critique: a full 6-phase run can be 10-20 model calls; justified for architecture planning, excessive
for many tickets.

**Changed:**
- `major`-severity issues no longer get a verification call (item 1) — removes up to N calls per gate
  iteration, N = number of major issues.
- Per-phase healer output collapsed from a 3-field object (`strategy`, `instructions`,
  `maxIterations`) to a single `healerHint` string (item 7 below) — smaller output per Stage 4 call,
  not fewer calls, but less for the model to deliberate over per call.
- The lite-path threshold is unchanged, but `technical`-shaped tasks (item 3) will more often qualify
  for it in practice since they skip the bounded-context modeling that used to inflate phase counts.

**Deliberately not fixed:** Discovery (item 5) *adds* one call on the full path for existing-system
tasks. This is intentional — the critique itself named grounding as worth more than another critic
iteration, so this version spends the saved verification budget there rather than banking it as pure
cost reduction.

## 7. "Healing constraints can preserve bad decomposition"

Critique: the healer is forbidden from adding phases unless an issue asks for one; this protects
against plan growth but can block the correct fix when a phase genuinely needs to be split.

**Changed:** `prompts.md`'s Roadmap Healer prompt now explicitly permits splitting one phase into two,
or merging two into one, when a surviving issue's `fixProposal` names that specific structural
problem (e.g. "spans two bounded contexts"). Unrelated phase growth is still forbidden — the
constraint is narrowed, not removed.

## Not from the critique, but adjacent: per-phase healer spec

Critique suggested removing per-phase healer specs unless something actually consumes them.
`PhaseHealerSpec` (`strategy` + `instructions` + `maxIterations`) is now a single `healerHint` string.
It is kept, not removed — a future execution agent working through the roadmap phase-by-phase is a
real (if external-to-this-pipeline) consumer — but reduced to the minimum useful form instead of a
structured object nothing in this skill's own pipeline reads.

## Net effect on the reliability table

| Validation type | v1 | v2 |
|---|---|---|
| JSON schema correctness | High | High |
| Dependency graph correctness | High | High (now includes layer direction, mechanically) |
| Missing materials | Medium-high | High (discovery removes the biggest source of missing-material blindness) |
| DDD layer violations | Medium-high | High for `business` tasks (mechanized); N/A misapplied for `technical` tasks (no longer forced) |
| Scope creep prevention | High | High |
| Business requirement completeness | Medium | Medium-high (acceptance criteria injection) — still bounded by whether the caller supplies them |
| Architectural quality | Medium | Medium — unchanged; still an LLM judgment call, now spent on fewer, more genuinely semantic questions |
| Correctness of critic findings | Medium | Medium for majors (unverified by design), Medium-high for blockers (same verification as v1, now cheaper to justify since it's reserved for the highest-cost error) |

Structural reliability was already high in v1 and stays high. Semantic reliability is still bounded by
the LLM — this version does not claim otherwise. What changed is where the semantic budget is spent:
less on re-deriving what a script could already tell you, more on grounding in the actual repository
and on the acceptance criteria that actually matter to the caller.

---

## v2.1 — response to a follow-up critique

Applied as edits in place (not a new skill version) since these are targeted patches to v2's own
design, not a rescope of the whole pipeline. Three points, all about v2's own new features cutting
both ways.

### "Misclassification risk (v2)"

Critique: if Stage 1 misclassifies a complex `business` task as `technical`, the pipeline strips away
bounded-context/layer protection, and domain logic can leak into infrastructure with nobody catching
it — `domainShape` was trusted the moment Stage 1 produced it.

Changed: `domainShape` is no longer trusted past Stage 1. A new rubric dimension, `domain-shape-fit`
(`rubric.md`), has the critic re-check the classification against what the phases actually describe —
independent of what `analysis.domainShape` claims — every gate run, not just when something else looks
wrong. Any failure is force-escalated to `blocker` by the orchestrator regardless of the severity the
critic assigned it, because a misclassification isn't ordinary rework cost (major); it's a category
error that invalidates how every other dimension was scored.

Deliberately not fixed: this is still an LLM judgment call checking another LLM's judgment call — the
same structural limit as item 1 above. What changed is that the check now exists at all and is
weighted at the cost commensurate with what it silently breaks, not that it's now infallible.

### "Healer constraints can trap bad plans"

Critique: the healer can only split/merge existing phases or tweak text; if Stage 3 produced a
fundamentally broken decomposition, the healer has no way to throw it out and start over — it is a
patcher, not a rewriter, and the v2 split/merge allowance doesn't change that ceiling.

Changed: the healer now has an explicit escape hatch. When the failing issues describe damage beyond
what patch/split/merge can address, it returns `{ needsRedecomposition: true, reason, failingIssueIds
}` instead of a patched roadmap (see `schemas.md` `HealerOutput`). The orchestrator then re-runs Stage
3 once — not the whole pipeline — with the failing issues as extra constraints, regenerates Stage 4 for
the new phase set, and re-enters the gate. Capped at one use per roadmap so a healer that leans on it
by default can't turn into an infinite re-decomposition loop.

Deliberately not fixed: the cap means a genuinely twice-broken decomposition still falls through to the
normal bail-out rather than getting a third attempt. That is intentional — past one re-cut, the
pipeline has spent its budget on structural rescue and should surface the unresolved problem to a human
rather than keep guessing.

### "Over-reliance on user acceptance criteria (v2)"

Critique: v2 lets supplied `acceptanceCriteria` override invented rubrics for alignment — but if the
caller's criteria are bad or insecure, the AI was instructed to prioritize them over its own
architectural judgment, potentially rubber-stamping a bad design (e.g. criteria that omit an auth or
validation requirement, and the rubric silently drops it to match).

Changed: `acceptanceCriteria` is now authoritative for scope/expectations only, never for silently
dropping a known security or correctness invariant. Stage 1's prompt now requires keeping a conflicting
criterion but adding a `risks[]` entry naming the conflict; Stage 4's prompt requires keeping a rubric
dimension that guards a real invariant even when the supplied criteria don't mention it, flagging the
conflict in the dimension's `ruleStatement` instead of dropping it. The critic checklist now escalates
a rubric that silently drops such a safeguard to `blocker`.

Deliberately not fixed: the pipeline still has no fixed list of "known invariants" to check against —
it relies on the same LLM judgment that decides everything else in this skill to recognize when a
criterion is actually dangerous versus just a legitimate scope choice the caller is entitled to make.
A hardcoded checklist of forbidden patterns was considered and rejected: it would either be too narrow
to catch real cases or so broad it second-guesses every reasonable scope decision a caller makes,
which is its own failure mode.

### Net effect

None of these three add a new pipeline stage or model call in the common case — `domain-shape-fit` is
one more dimension in an existing critic call, the acceptance-criteria guardrail is a prompt
instruction not a new stage, and the re-decomposition escape hatch only fires when a roadmap was
already failing badly enough to need real repair. The cost this version added over v2 is bounded to
the failure cases it targets, not paid on every run.

---

## v3 — EXECUTE mode

Motivated directly by `migrate-external-pipeline`'s two-mode shape (PLAN produces a resumable ledger,
EXECUTE drives it forward one unit of work at a time) — the same pattern generalized from "port one
pipeline step" to "implement one roadmap phase," for any task this skill plans, not just cross-repo
migrations.

**What changed:**

- Every PLAN-mode stage (1 through 5, Discovery, lite/full path selection, the critic/healer gate) is
  **unchanged from v2**. `principles.md`, `prompts.md`, `rubric.md`, and the `Roadmap`/`RoadmapPhase`
  shapes in `schemas.md` are copied verbatim — a v2 roadmap file is a valid v3 EXECUTE input with no
  migration step of its own.
- New **Mode dispatch** at the top of SKILL.md: no roadmap-file argument (or a bare task string) means
  PLAN, exactly as v2 always ran; a roadmap-file argument means EXECUTE.
- New **Stage 6 — the port loop**, modeled on `migrate-external-pipeline`'s Stage 5: read the target
  phase's contract from the roadmap file, implement it directly (the orchestrator writes the code —
  this is not a subagent-delegated stage, same reasoning as the sibling skill's "porting is direct
  work"), run the repo's real gates, grade the diff against the phase's own Stage-4 rubric (no new
  rubric invented at execution time — reusing the planning-time rubric is the whole point of having
  generated it up front), and update a new **ExecutionLedger** file (`schemas.md`) that tracks
  per-phase status, attempts, and grade results without ever mutating the roadmap file itself. This
  mirrors the sibling skill's Migration Ledger for the same reason: resumability across sessions
  without the plan and the progress-tracking living in the same mutable file.
- New **Execution checklist** in `principles.md` — contract-before-code, layer discipline at execution
  time (not just planning time), one phase per reviewable change, real gates not vibes, grade against
  the phase's own rubric, compensation readiness, and ledger-divergence as a hard stop — lifted
  directly from the sibling skill's pitfalls list and generalized past agent ports.
- Default EXECUTE behavior runs exactly **one** phase per invocation, same as the sibling skill's port
  loop — "one step at a time, resumable" is deliberately preserved rather than defaulting to draining
  the whole roadmap unattended. An explicit `--all` flag opts into chaining phases until one blocks or
  the roadmap is exhausted, for callers who want that.

**Deliberately not changed:** PLAN mode's reliability trade-offs (item 1 above — verification budget
spent on blockers, not majors; discovery over another critic pass) are untouched. EXECUTE mode adds no
new LLM judgment call except the one grading pass per phase against a rubric that was already invented
and gated during PLAN — the execution loop's correctness leans on the repo's own gates (tsc, lint,
tests — deterministic) far more than on model judgment, by design.

---

## v4 — orchestrator context budget

Prompted directly by a user request: v3 works well but its orchestrator context grows large enough on
a full-path run to be uncomfortable, and the user specifically wanted PLAN runs to stay under roughly
32K tokens of orchestrator context without weakening the gate. This version does not touch a single
planning or execution *decision* — no stage was removed, no rubric dimension changed, no verification
scope changed. It only changes how payloads move between stages.

**Where the growth actually came from, diagnosed before changing anything:** the orchestrator's own
transcript accumulates every Agent-tool result *and* every Agent-tool call's prompt text. v3 embedded
each stage's full JSON output inline in the next stage's prompt, so every payload appeared at least
twice in the orchestrator's own context — once as a result, once as the next call's input. The
assembled roadmap JSON was the worst offender: it got re-embedded whole for the critic, for every
per-issue verify call, and for the healer, on every one of up to 3 gate iterations — the same tens-of-KB
blob duplicated potentially 6+ times in one run. `rubric.md` (150 lines) and the relevant
`principles.md` section were also pasted verbatim into every Stage 1/3/5 call, on top of that.

**Changed:**

- **File-backed handoff.** Every stage output above a trivial size — `TaskAnalysis`,
  `discoveryFindings`, `requiredMaterials`, and above all the assembled/healed `Roadmap` — is written to
  a scratch file under `docs/roadmaps/.tmp/<slug>/` (naming convention in `schemas.md`) the moment it
  validates. Downstream prompts pass the file path and tell the subagent to `Read` it, instead of the
  orchestrator pasting the JSON into the prompt text. This alone removes the "appears as a result, then
  again as the next call's input" duplication for every large payload, on every gate iteration.
- **Checklists and rubric referenced by path, not pasted.** `{{principlesRendering}}` /
  `{{rubricRendering}}` are gone from `prompts.md`; the relevant calls instead get the skill's own base
  directory and a named section to `Read` directly from `principles.md` / `rubric.md`. The rendered
  content a subagent sees is identical to v3 — only whether the orchestrator's own transcript carries a
  copy of it changed.
- **Small payloads deliberately stay inline.** A single phase skeleton (Stage 4), a single critic issue
  (Verify), the short failing-issues array (Healer) are not filed — filing something that small trades
  a negligible context saving for an extra tool round-trip, which is not the trade this version is
  making. The rule (`SKILL.md` "Orchestration rules") is explicit about which payloads move and which
  don't, so this isn't left to per-run judgment.
- **Phase-count cap with auto-split, the "small steps" half of the request.** The full path now caps at
  7 phases per roadmap (lite already implied ≤3). If Stage 3 returns more, the orchestrator mechanically
  keeps a dependency-closed prefix up to the cap and pushes the rest into `deferred` with an explicit
  continuation reason, *before* Stage 4 runs — so Stage 4's per-phase fan-out and every later gate
  iteration are bounded by the cap, not by however many phases Stage 3 happened to propose. A task that
  genuinely needs more than 7 phases still gets all of them, just split across a roadmap and a chained
  follow-up roadmap rather than one arbitrarily large file.
- **Scratch cleanup.** The `docs/roadmaps/.tmp/<slug>/` directory is deleted once both PLAN output files
  are written — it's working state for one run, not a deliverable, and leaving it around would be the
  one place this version could visibly regress "small and tidy" even though it doesn't affect context.

**Deliberately not changed:**

- No stage was removed, reordered, merged, or added (the phase-cap step is mechanical, not a stage).
- No rubric dimension, minScore, severity rule, or verification-scope rule changed. The gate is exactly
  as strict as v3's.
- EXECUTE mode's actual port loop (Stage 6) is unchanged — the guidance to summarize a phase's diff
  once gates pass, rather than keep the full diff resident in the conversation, is a stated preference
  for the orchestrator's own narration, not a new rule with teeth (EXECUTE mode's cost is dominated by
  real code and real gate output, which this version does not attempt to compress, since compressing
  that would risk hiding the thing the gate exists to surface).
- This version does not add token-budget accounting or a hard context ceiling the orchestrator checks
  against. 32K was the user's stated target, not a value this skill measures itself against at runtime —
  the changes above are the structural fixes that get a typical full-path run well under it, not a
  meter that stops the pipeline if it's exceeded anyway.

**Net effect:** for a full-path run with N gate iterations, v3's orchestrator context scaled roughly
with `(stage outputs pasted inline) × (iterations they're re-pasted for)`; v4's scales with
`(stage outputs, each written once) + (small per-call deltas)` — the iteration count no longer multiplies
the large payloads. Reliability is unaffected because nothing about what gets checked, by whom, or how
strictly changed — only how the orchestrator's own transcript carries the data between checks.

## v4 addendum — SETUP mode

Added on request, alongside the context-budget work above but independent of it: a third mode,
triggered by `setup` as the first skill arg, that writes a project-level `CLAUDE.md` making the
PLAN/EXECUTE workflow mandatory for future sessions in that repo — so a session that has never read
this skill's own docs is still told, by the project's own CLAUDE.md, to run PLAN before touching code
and EXECUTE to implement it, rather than implementing directly. See SKILL.md's "SETUP mode" section for
the full template and merge behavior.

**Why a mode, not a separate skill:** SETUP mode has no pipeline of its own — no Agent calls, no
roadmap, no ledger, no gate — it is a single mechanical file write. It belongs here rather than as its
own skill because the thing it installs *is* this skill's PLAN/EXECUTE contract; keeping the generator
next to the thing it generates means the template can't drift from what PLAN and EXECUTE mode actually
do.

**Deliberately not changed:** nothing about PLAN mode, EXECUTE mode, the gate, or the phase cap. SETUP
mode reads no roadmap and writes no file under `docs/roadmaps/` — its only output is the one target
`CLAUDE.md`, merged in place rather than overwritten, so it is safe to run against a project that
already has its own CLAUDE.md content.

## v5 — horizon-based planning for genuinely large projects

Prompted by a user report, backed by an external LLM's architecture proposal (vision / project state /
planning horizon / next-horizon preparation / replanning trigger), that v4 could not be driven through a
huge, long-running roadmap — not because any single PLAN run got too large (the v4 phase cap already
fixed that) but because nothing connected one capped roadmap to the next. v4's `deferred` array was the
only thread between horizons, and it carried a one-line reason, not the discoveries, decisions, and open
questions the next planning pass actually needed.

**The reframe, matching the proposal's core distinction:** v4 already behaved like "plan as far as the
cap allows, defer the rest" — it just didn't *say* that's what it was doing, and it threw away everything
learned once a roadmap file was written. v5 names the thing v4 was already producing (one roadmap file =
one **Planning Horizon**) and gives horizons a shared, persistent, append-only memory instead of a single
deferral reason.

**Changed:**

- **Project memory files.** Five small Markdown files under `docs/roadmaps/<project-slug>/` —
  `vision.md` (written once, stable), `state.md`, `decisions.md`, `discoveries.md`, `blockers.md`
  (append-only journals) — persist across every horizon of one project. PLAN mode's new Step -1 detects,
  mechanically, whether a project's `vision.md` already exists; if so this run plans the *next* horizon
  and reads all five files before Stage 1 runs (`SKILL.md` "Step -1", `prompts.md` "Analyze Task").
  `decisions.md` entries are binding — Stage 1 must not re-litigate one; a task that seems to contradict
  a recorded decision gets a `risks[]` entry, not a silent reversal.
- **Roadmap files move under a per-project directory.** `docs/roadmaps/<slug>-roadmap.json` becomes
  `docs/roadmaps/<project-slug>/horizons/horizon-<NN>-<slug>-roadmap.json`. The `Roadmap` JSON shape
  itself is byte-for-byte unchanged — EXECUTE mode reads a v5 horizon file exactly as it read a v4
  roadmap file; a bare roadmap file outside this layout still works, it just isn't part of a project with
  memory (additive, not required).
- **Stage 3.5 — Prepare Next Horizon.** Runs only when the existing v4 phase cap actually deferred
  phases. Instead of a `deferredFromPhases` reason string, a dedicated Agent call produces a
  `PlanningBrief`: `unknowns`, `research`, `decisionsNeeded`, `artifactsToInspect`, and a
  `recommendedNextHorizonScope` paragraph — written to `next-horizon-brief.md` and read by the next PLAN
  run's Step -1. This is the "next-horizon preparation isn't execution, its job is to reduce the next
  planner's uncertainty" idea from the proposal, implemented as one more capped, single-purpose Agent
  call rather than a new kind of pipeline.
- **REPLAN_REQUIRED — a real replanning trigger inside EXECUTE mode's port loop.** Previously a phase
  that turned out to rest on a wrong premise had exactly one path: apply the `healerHint`, retry once,
  and if that failed, mark it `blocked` with a reason — a dead end the caller had to diagnose by hand.
  v5 adds an explicit branch in Stage 6 step 3: when the premise itself is invalidated (not just a
  fixable snag), stop immediately, write the fact to `discoveries.md` and the open question to
  `blockers.md`, and report that the next step is re-running PLAN mode — which will pick the discovery up
  automatically via Step -1, rather than a `--retry` that would just re-run the same broken contract.
- **Live discovery writes, not end-of-phase summaries.** Stage 6 step 3 now appends a `discoveries.md`
  line the moment a grounded fact surfaces, rather than deferring it to a phase-completion report — a
  mid-phase interruption no longer loses it.
- **Horizon closure.** When a horizon's last phase reaches `done`, Stage 6 appends a completion line to
  `state.md` and reports the pointer to re-run PLAN mode for the next horizon. EXECUTE mode never invokes
  PLAN mode itself — closure is a report, not an auto-chain, keeping the same "resumability over
  unattended draining" stance v4 already took with `--all`.
- **Horizon-sizing checklist** (`principles.md`) — the judgment calls the mechanical phase cap can't make
  on its own: plan only as far as is actually known, treat the roadmap as a hypothesis past this horizon,
  put binding choices in `decisions.md` and facts (not recommendations) in `discoveries.md`, and never let
  a Planning Brief substitute for running the gate on the next horizon too.

**Deliberately not changed:**

- Every PLAN-stage decision (domain-shape classification, Discovery, materials, decomposition rules,
  per-phase rubrics, the critic/verify/heal gate, the one-time re-decomposition escape hatch) is
  identical to v4. A single horizon's roadmap is gated exactly as strictly as a v4 roadmap was — the
  Horizon-sizing checklist is explicit that a Planning Brief reduces uncertainty for the *next* planner,
  it does not exempt that next horizon from Stage 5.
- EXECUTE mode's actual port loop — contract check, implement, run real gates, grade against the phase's
  own rubric, one retry then block — is unchanged outside the two new pieces (live discovery writes,
  REPLAN_REQUIRED). The ordinary `healerHint` retry path still handles the common case; REPLAN_REQUIRED is
  reserved for genuine premise invalidation, not "this took a different approach than expected" (see the
  new EXECUTE-mode pitfall in `SKILL.md`).
- No hard cap on the number of horizons a project can run through, and no automatic summarization of
  `state.md`/`discoveries.md`/`blockers.md` once they grow long. Each is kept small by construction (one
  short line per entry, facts not narrative) rather than by a compaction mechanism — a project that
  outgrows that discipline is a known limitation of this version, not a solved problem.
- SETUP mode is untouched beyond the default `--skill-name` value; it still writes no roadmap and knows
  nothing about horizons or project memory.

**Net effect:** a project too large for one PLAN run no longer degenerates into a chain of roadmap files
connected only by a `deferred` reason string. Each horizon's PLAN run starts from the same small, cheap
set of facts a human project lead would keep in their head — what we're building, what's true right now,
what's decided, what we've learned, what's still open — instead of re-deriving them from a previous
roadmap's JSON or, worse, from nothing at all.

---

## v5.1 — horizons that are actually small

Direct response to a user report: v5 was producing horizons that hit the phase ceiling every time — a
real project's first three horizons came out at 6/7/6 phases with 9/15/18 phases deferred each, and the
kept phases were themselves oversized (one "medium" phase delivering a state machine + run aggregate +
persistence port + Symbol token + in-memory reference impl + per-export tests). Two causes:

1. **The phase cap (7) was a ceiling, not a target, and Stage 3 was told not to aim small.** The
   Decompose prompt said "prefer fewer phases … do not pre-emptively cut scope to fit a target count,"
   and the Horizon-sizing checklist said "plan as far as is actually known." So Stage 3 always built the
   largest defensible decomposition and the mechanical cap trimmed to ~7 — every horizon converged on
   the maximum.
2. **Capping the count made Stage 3 inflate phase scope.** Nothing mechanical checked "one deliverable";
   the only guard was the `phase-blast-radius` rubric dimension, an LLM judgment that rubber-stamped any
   single `expectedResult` string no matter how many clauses it contained.

**Changed:**
- **Soft target of 3–5 phases** for the full path (hard ceiling still 7). After Stage 3, the
  orchestrator cuts at the first dependency-closed slice that reaches ≥3 phases and satisfies at least
  one success criterion; the rest is deferred with an explicit "held to keep this horizon small"
  pointer. `SKILL.md` "Phase cap, size target, and auto-split."
- **Mechanical oversize-phase check** right after Stage 3: a phase whose `expectedResult` enumerates 3+
  distinct artifacts (or `inputs` > 4) is over one deliverable regardless of its `blastRadius` label —
  Stage 3 re-runs once with those phases named for splitting.
- **`phase-blast-radius` rubric dimension** gains concrete failure examples (3+ modules built together,
  a port and its adapter in one phase, 5+ inputs) and is `blocker`-eligible.
- Decompose prompt, Decomposition checklist, and Horizon-sizing checklist all rewritten to say a
  horizon is a small reviewable slice and deferring the remainder is the intended shape, not
  under-planning. Critique checklist told explicitly not to raise "doesn't cover the whole task" as an
  issue, but to fail phases that bundle deliverables.
- **One-line rule on the memory files** (`state.md`/`decisions.md`/`discoveries.md`/`blockers.md`) is
  now enforced on append (~240 chars, no newlines; overflow detail goes to the horizon `.md` twin with
  a pointer left behind) — v5 stated it as a pitfall but nothing checked it, and paragraph-length
  entries had already crept in.

**Deliberately not changed:** the gate, the EXECUTE port loop, the schemas, the layer/dependency
mechanical checks, domain-shape classification, Stage 3.5, SETUP mode. The deferred → Planning Brief →
next-horizon chain was already lossless and already exercised several horizons deep, which is exactly
why cutting horizons shorter is safe — every deferred concern reappears in the next horizon with better
grounding, not less.

## v5.2 — questions and summaries the user can actually read

Direct response to a user report: the `AskUserQuestion` rounds (Step 0's scoping questions, and the
`--phase` out-of-order confirmation) were routinely hard to understand — template-worded questions
("What is explicitly out of scope?"), options phrased in skill-internal vocabulary ("bounded context",
"blast radius", "lite path"), and no restatement of what an answer would change. The final PLAN chat
summary had the same problem: a wall of jargon with the phase list the user wanted buried in it.

**Changed (presentation only — no pipeline, schema, stage, or gate change):**
- **Step 0 readability rules** in `SKILL.md`: each question must be one concrete sentence naming the
  actual task; 2–4 options, each a ≤~6-word plain phrase with the assumed one first and marked
  " (Recommended)"; no skill-internal terms in labels; each option's `description` states the outcome
  it changes in plain terms; choices restated in one line after the round. Short `header` chips
  specified per topic (`Scope` / `Codebase` / `Quality bar`).
- **`--phase` confirmation** must name the specific unfinished phases and offer plain options.
- **PLAN chat summary** leads with one plain sentence (what the roadmap produces + phase count), glosses
  each skill term on first use, and points at the `.md` twin for the phase list instead of dumping it.

**Deliberately not changed:** everything else. The questions asked and the decisions made are
identical — only their wording changed. Stage prompts in `prompts.md` were left alone (they drive
subagents, not user-facing text); the `.md` twin's structure is unchanged.

## v5.3 — an alignment checkpoint before the expensive half of the pipeline

Direct response to a user report: the skill "many times generates a complex roadmap, and many times
not the way the user wanted" — and the user only found out *after* the whole pipeline had run,
including the two costly stages (Stage 4's one-Agent-call-per-phase rubric fan-out and Stage 5's
critic → verify → heal loop of up to 3 iterations). By then the tokens were already spent on a
roadmap that then got thrown away or heavily redirected.

Every earlier version treated the first point a human sees the plan as the finished `.md` twin. There
was no cheaper, earlier place to say "no, that's not what I meant" — Step 0's scoping questions come
*before* any analysis exists, so they can only confirm scope, not the actual shape of the
decomposition the user reacts to.

**Added — Stage 3.4 "Alignment Preview", between the phase-cap cut and Stage 3.5:**
- After Stage 3 + the mechanical phase-cap cut, the orchestrator assembles a **plain-language
  preview** (no LLM call) from outputs it already has: one sentence on what this horizon produces,
  objective + success bar, in/out of scope, the **phase list one line each** (`name — what it
  delivers`), what was deferred to the next horizon, and discovery notes on existing-system tasks.
- On the **full path only**, one small `general-purpose` Agent call (the **Preview Concerns** prompt)
  returns up to 5 concerns and nothing else — no fixes, no gate loop: phase count vs. the 3–5 target,
  scope that doubles the work, doubt about the `domainShape` claim, anything heavier than the task
  warrants, acceptance-criteria conflicts. This is the "critique at this stage to prevent wasted
  token cost" the user asked for — a fraction of a single Stage 5 iteration.
- The preview + concerns are shown to the user, then **one `AskUserQuestion` round** (v5.2 readability
  rules): proceed / simplify / change scope / change the phase breakdown. Anything but "proceed" →
  read the user's own words, re-run **Stage 3 only** with that as an added constraint, re-apply the
  cap, show the preview again. **Max 2 redirect rounds**, then proceed best-effort with a one-line
  note.
- **Lite path:** the 2–3 line preview is shown but does not block — the run continues unless a
  concern fired or the user interjects. A lite roadmap is ≤3 code-local phases by definition; a
  blocking checkpoint there costs more attention than it saves.

**Why here and not earlier or later:** Stage 1 + Discovery (~2–3 calls) is cheap; the fan-out and the
gate are not. Placing the checkpoint after Stage 3 means the user is reacting to the real phase list —
the thing the report was about — while a redirect only costs a re-run of Stage 3, which is one call.
Placing it before Stage 3.5 matters because a redirect changes what is kept vs. deferred, which
changes the Planning Brief.

**Deliberately not changed:** the schemas of every stage, the gate, EXECUTE mode, the deferred →
next-horizon chain, and what an individual phase or rubric looks like. Stage 3.4 adds a decision
point for the user; it does not change any decision the pipeline makes on its own. A run where the
user picks "proceed" first time is identical to a v5.2 run plus one cheap preview.

## v5.4 — a roadmap a developer who wasn't in the room can execute

Direct response to a user critique of the *output*, not the pipeline: the roadmap "reads like an
internal architect/LLM handoff rather than something a junior developer can execute." Specifics from
the report:

- phase titles were internal identifiers or abstract-verb phrases —
  `event-stream-parser-and-streaming-extraction`, `sse-response-capture-rewire`,
  `transformer-slice-adr-repin`, `latency-benchmark-methodology-signoff` — meaningless without the
  planning transcript;
- phases stated *what* but not *why*, *where*, or *how to verify* in terms a reader without codebase
  knowledge could follow;
- the dependency graph was left as `1 → 2 → 3 → 4 → 5` for the reader to reconstruct;
- the chat summary was one dense paragraph.

**Changed — output only; no stage, gate, dependency/layer check, or EXECUTE-loop logic touched:**

- **Three new required per-phase fields** (`PhaseSkeleton` / `RoadmapPhase` in `schemas.md`):
  `rationale` (why, assuming zero codebase knowledge), `filesAffected` (where), `changes` (the
  concrete edits). Stage 3's prompt now demands them. The assembled `Roadmap` carries them; EXECUTE
  mode's contract check reads them when present and falls back to `goal`/`expectedResult`/`inputs`
  when a hand-authored roadmap omits them — so the JSON stays backward-compatible.
- **`name` is now a plain concrete-verb phrase**, not an identifier. The kebab `id` remains the
  "Technical ID" and is shown under the phase heading. A **mechanical plain-name check** runs right
  after Stage 3 (beside the v5.1 oversize check): identifier-shaped names, names built on abstract
  verbs (`rewire`, `repin`, `align`, `finalize`, `consolidate`, `integrate`, `orchestrate`, …
  `methodology`, `signoff`, `ADR`), names over 8 words, or names using an internal abstraction absent
  from `ubiquitousLanguage` trigger one Stage 3 re-run; a still-bad name is rewritten mechanically to
  `<verb from goal> <object>`.
- **New Stage 3.4 concern kind `unclear-to-outsider`** — a phase a non-participant couldn't act on
  (jargon title, missing/codebase-assuming rationale, no named files) is surfaced to the user at the
  preview rather than healed silently.
- **The `.md` twin is restructured into two layers.** Layer 1 — Executive Summary: "🎯 What are we
  trying to achieve?" (2–4 plain sentences), "🧠 Why does this change need to happen?" (plain problem
  statement), and an "At a glance" block (phase count, complexity, main risk, quality/perf target,
  testing focus). Layer 2 — Implementation plan: an "Order of work" dependency chain in plain names
  with a one-line "why after" per step, e.g.

  ```
  Phase 1 — Add streaming SSE parser
          ↓  (Phase 2 checks the parser didn't change existing output)
  Phase 2 — Confirm existing transformer output is unchanged
          ↓
  Phase 3 — Expose the new transformation option
          ↓
  Phase 4 — Connect the streaming parser to response capture
          ↓
  Phase 5 — Measure overhead and document the result
  ```

  then per phase: **Goal / Why / Changes / Files-areas / How to verify / Done when / Depends on /
  Rollback**, with the full rubric table demoted to a collapsed **Reference** sub-block. `domainShape`,
  ubiquitous language, assumptions, and the full risk list move to a **Full analysis** section at the
  bottom so Layer 1 stays a 30-second read.
- **Chat summary** leads with a plain-language **Short answer** (answering the original question first
  if the task was posed as one), then a compact **At a glance** block, then the mechanical details.
- **Stage prompts** (`Decompose Phases`, `Invent Phase`, `Preview Concerns` in `prompts.md`) carry
  the explicit rule: every phase must be executable by a developer who was not in the planning
  discussion — WHAT / WHY / WHERE / HOW / HOW-to-verify / DONE — with no assumed prior architecture
  discussion, ADR terms, internal abbreviations, LLM-planning vocabulary, or unexplained
  internal-abstraction names; technical terms allowed but explained on first use; concrete verbs, not
  abstract ones.

**Deliberately not changed:** every stage's decision logic, the critic/verify/heal gate, the
mechanical dependency and layer checks, the phase cap and horizon chain, and EXECUTE mode's port
loop. A v5.4 roadmap describes the same plan a v5.3 roadmap would — it just says it in words a
newcomer can act on.

## v5.5 — EXECUTE mode stops after one phase, for real

Direct response to a user bug report: "sometimes execution doesn't stop after completing one phase —
it's doing all — should never happen." The default sub-verb (`--next` / `--continue`) is specified as
one phase per invocation, but the instruction to stop was soft — buried in Stage 6's step 9 ("Stop
after this one phase unless `--all`…") and pitfall 5. An eager executor finishes phase 1, sees phase 2
already unblocked, reads "continue the roadmap" in the trigger list, and keeps going. The framing
didn't help: Stage 6 was called "the port loop", which invites looping.

**Changed — EXECUTE mode only, no change to what a phase does or how it's graded:**
- **Phase budget resolved in Step 0** (new step 6): scan the args for a literal verb; the budget is
  **1** for everything except `--all`, which gets "all remaining". The executor must state the
  resolved verb and budget in its one-line status before any work, and commit to stopping *then* —
  not decide after seeing how phase 1 went.
- **Hard budget gate at the top of Stage 6**, checked before the contract check of every phase: budget
  0 → STOP, end the turn, do not read the next phase. Step 6 (on pass) decrements the budget and
  explicitly names the post-completion moment as the one to not drift through.
- **Step 9 rewritten:** default path = STOP with a one-line pointer to re-run the skill for the next
  phase (named) or add `--all`; the `--all` chaining logic is fenced off into its own branch so the
  default path reads as an unconditional stop.
- **`--all` is never inferred** — new explicit rule in the sub-verbs section. "Continue", "finish it",
  "keep going", an unblocked next phase, or the model's own read of user intent do not authorize
  multi-phase execution. Only the literal `--all` token does.
- **Stage 6 renamed** from "the port loop" to "port one phase"; pitfall 5 upgraded from theoretical to
  "reported live defect".

**Deliberately not changed:** `--all`, `--phase`, `--retry`, `--status` behavior; the ledger; the
per-phase gate/grade/heal loop; horizon closure. A v5.5 EXECUTE run of `--all` does exactly what a
v5.4 run did; the default now reliably does one phase and only one.

## v5.6 — six corrections from a ten-horizon audit, plus REPLAN mode

Every item below came from auditing a real project that ran ten Planning Horizons through v5.5 over
four days (36 phases `done`, 2 `blocked`, real repo gates green throughout). The pipeline worked; the
failures were all in what it *accumulated* and in what it did when the plan turned out to be wrong.

### 1. Project memory was unbounded, and Step -1 read all of it

v5 asserted the five memory files stay "short by construction," so Step -1 reads them whole. Measured
at horizon 10: ~150 KB total, `state.md` at 37 KB across 38 lines — an average of 974 characters per
"one line" entry, longest 4259. The v5.1 one-line rule had been satisfied literally (one *line*) with
no bound on length, and every subsequent PLAN run paid for the whole history before Stage 1 started.

Fixed with three mechanisms rather than a firmer request: a **240-character hard cap enforced on
write** (detail moves to the horizon's own `.md` twin, which is already on disk and horizon-scoped);
**compaction** at the top of Step -1 that marks landed discoveries `[landed]` and archives anything
past 400 lines under `archive/`; and a **bounded read** — `vision.md` and `decisions.md` whole, the
last 6 lines of `state.md`, the 60 most recent unlanded discoveries, the 40 most recent open blockers.
Nothing is deleted; the archive exists so nothing is lost, and no stage reads it.

### 2. `state.md` was holding phase-level narrative the ledger already held

The file's own header said "one line per horizon-level event"; the audited project appended a
500–1000 character line for every phase attempt, duplicating the `ExecutionLedger` in prose. That was
the dominant source of item 1's growth. `state.md` is now horizon-level only — two lines per horizon
(`planned`, `completed`) plus at most one `replanned` line per REPLAN run — and `executing` is retired
as a status value. A line naming a phase is invalid regardless of its status value.

### 3. The rubric gate stopped discriminating: 176 of 193 dimension scores were 10/10

Two compounding causes, both visible in the ledgers. First, **self-grading**: Stage 6 step 5 mandates a
grading subagent but said nothing about what to do when that call fails, so on an API error the
orchestrator graded its own implementation — and gave itself a perfect score every time
(`10/10 … self-grade via orchestrator after API-error in grader`). A failed grading call is now a
`GRADER_UNAVAILABLE:` block, cleared with `--retry` once grading works; substituting your own scores is
forbidden in the step, in the pitfalls list, and in the schema note. Second, **no calibration anchor**:
Stage 4 invented `passCriteria` and `minScore` with nothing saying what a 10 costs. The prompt now
states the scale (10 = no reviewer could ask for more; 8 = expected for a competent implementation) and
requires every dimension's `failureExamples` to include a plausible-implementation failure — a way an
honest attempt still misses the bar. A dimension whose only failure mode is "they didn't do it" is a
restatement of the goal and is dropped.

### 4. `blocked → done (user override)` was ad-hoc prose

Two phases in the audited project were overridden by the user on a genuine rubric tension, and a gate
blocker was refuted on the user's explicit approval. Those were defensible calls recorded in a way no
later run could see or count. An override is now a first-class `Override` object on the ledger row,
carrying the failing grade sheet verbatim; the orchestrator may never author one; reports must say
"done with an override," never plain `done`. And because a dimension overridden twice is evidence the
*rubric* is wrong rather than the implementations, the second override appends the corrected bar to
`decisions.md` as a binding rule for the next horizon's Stage 4.

### 5. The 3–5 soft target was being met with clerical padding

v5.1 added the target to stop phases being inflated. The audited project produced the mirror failure:
horizon 10's five phases included "Append h09 discoveries entry to discoveries.md" and "Flip h08 and
h09 ledger rows to done," each carrying a full five-dimension Stage 4 rubric fan-out. Two rules now:
**bookkeeping is never a phase** (ledger updates, memory-file appends, roadmap artifacts, and re-runs
of gates that already ran are steps inside a phase — a phase whose `expectedResult` names only such an
artifact is deleted mechanically after Stage 3), and the **≥3 floor never justifies inventing a phase**
— a horizon whose dependency-closed slice is genuinely one or two phases ships as one or two.

### 6. A wrong contract cost a whole horizon — three times in a row

v5 offered exactly two responses to a mid-execution surprise: patch it with `healerHint`, or stop with
`REPLAN_REQUIRED` and spend a full PLAN run. The audited project spent horizons 8 → 9 → 10 replanning
one verification failure; horizon 10 was a five-phase roadmap whose real content was removing two
duplicated HTML attributes. Two additions close that gap.

**Phase amendments** (EXECUTE mode) repair a phase's *contract* in place when the horizon's objective
still stands — `inputs`, `filesAffected`, `changes`, `expectedResult` only, recorded as a
`PhaseAmendment` on the ledger with before/after and a grounding fact, the roadmap JSON left immutable.
`goal`, `boundedContext`, `layer`, `dependsOn`, and `rubric` are not amendable, because changing one is
a planning decision. Budget: 2 per phase, 3 per horizon; past that, amendments are hiding a plan that is
wrong at a level they cannot reach, and that is what `REPLAN_REQUIRED` is for.

**REPLAN mode** is the follow-up conversation after an EXECUTE run reported a block. It reads the
roadmap, the ledger, and the project memory; runs one *narrow* discovery over only the ground the
failure touched; and returns a `ReplanDelta` with one of three verdicts — `amend` (contracts wrong),
`revise-phases` (the remaining phase set is wrong; the roadmap is rewritten in place at `revision: n+1`
with the previous content preserved as `.rev<n>.json`, Stage 4 re-runs for changed phases only, and one
critic pass follows), or `escalate` (the objective itself is invalidated — the only path to a fresh PLAN
run). It is bounded to three Agent calls, may not implement anything, may not touch a `done` phase, and
may not loosen a rubric to make a block go away. In the audited project it would have collapsed
horizons 9 and 10 into two amendments inside horizon 8.

### What did not change

The stage sequence, the DDD decomposition and its checklists, the domain-shape classification, the
Discovery stage, the mechanical dependency and layer checks, blocker-only adversarial verification, the
critic/healer gate and its rubric, the Stage 3.4 preview, the Stage 3.5 Planning Brief, the v5.5
single-phase budget, and SETUP mode are all byte-for-byte v5.5. A roadmap file written by v3, v4, or v5
remains a valid EXECUTE-mode input: `revision`, `roadmapRevision`, `amendments`, and `override` are all
optional and absent-means-zero.

## v5.7 — what the v5.6 audit showed was still broken

v5.6 shipped and two live projects ran on it for a few hours: a browser-extension integration
(`runthar-workflow-manager`, 10 horizons) and an npm proxy library (`llm-http-proxy`, 10 horizons). The
artifacts are the evidence for everything below.

**What v5.6 got right, and v5.7 does not touch.** REPLAN mode ran the full ladder on one horizon —
`revise-phases` (revision 1, previous content preserved as `.rev0.json`, one real phase added, three
dropped) → `amend` → `escalate` — and the three phases it dropped were exactly the clerical non-phases
("append an entry to discoveries.md", "flip two ledger rows to done") that motivated v5.6. It ended in
an honest `escalate` rather than spawning an eleventh horizon. Amendments were written with named
grounding facts. The grader annotation `Grade by independent subagent, not self-graded` appears in the
ledger. Compaction ran on one project: `state.md` 37 KB → 9.8 KB, `discoveries.md` 81 KB → 49 KB,
`archive/` created, the orphan roadmap file moved out of `horizons/`.

### 1. Compaction ran in one project and not at all in the other

Same skill version, three hours apart: the second project's `state.md` still had 14 of 19 entries over
the cap, the longest at 773 characters, and neither project's `decisions.md` was touched (v5.6 exempted
it in SKILL.md while `schemas.md` capped it — an internal contradiction). Compaction was a paragraph
nested inside the bounded-read bullet list, which is not a place a step reliably gets executed from. It
is now **Step -0.5**, numbered, before any memory read, over all four files, with a **mandatory output
line** (`memory: <t> truncated, <l> marked landed, <d> deduped, <a> archived, <KB> read`). A
continuation run without that line did not compact, and now that is visible.

### 2. Truncation destroyed its own pointer

v5.6 said "truncate to 240, append ` — see horizon-<NN> roadmap.md`," which yields 273-character lines
whose pointer is itself clipped: `… defaulting to ' — see horizon-06 ro`. The detail was cut *and* the
way back to it was destroyed, and re-running compaction erodes the line further each time. Now: build
the pointer first, cut to `240 - len(pointer)`, back up to the last whitespace, then append — total
≤240. A line already ending in a pointer is never truncated again.

### 3. `[landed]` fired zero times across ~300 entries

v5.6 asked for a judgment: mark an entry landed when its horizon is `completed` **and** its implication
names a change the repo now contains. The second clause requires reading the repo, so it never
happened, and `discoveries.md` stayed at 49 KB doing the exact thing the marker exists to prevent. The
test is now purely mechanical — horizon recorded `completed` in `state.md`, full stop. Slightly
over-inclusive by design: a landed entry is skipped by the bounded read, not deleted, so the cost of a
false positive is one fact the Discovery stage re-observes anyway.

### 4. Memory appends were not idempotent

One `state.md` carried the identical `horizon 8 | planned | 6 phases (…)` line twice. Appends now drop
an entry byte-identical to an existing one, ignoring the date field — applied on every write, not only
during compaction.

### 5. The calibration anchor moved the numbers but not far enough

v5.6 took the audited projects from 91% perfect scores to 62%. Progress, but across 26 post-v5.6 graded
dimensions **nothing scored below 9**, which is not a believable distribution for real work. Two
additions: every dimension scored 10 must say in `evidence` what a 10 has that a 9 does not, naming
something observable — "all criteria met" is a 9, and a 10 whose evidence can't answer is re-scored 9
mechanically, no extra call. And an all-10 sheet is returned once asking for the weakest dimension to
be scored relative to the others; whatever comes back the second time is accepted.

### 6. The written `PhaseAmendment` shape beat the specified one

v5.6 specified `fields: [{field, before, after}]`. Every amendment actually written in the field used
partial `RoadmapPhase` objects — `before: {filesAffected: [...], changes: [...]}` / `after: {...}` —
which round-trip against the roadmap without conversion and read as a diff. The schema now says that.
The specified form was never used once.

### 7. A horizon planned but never executed was still being replaced, not repaired

The one place REPLAN mode could not reach. It keys off a ledger and a blocked phase; the audited
horizon 8 had a roadmap, a `.md` twin, and **no ledger at all** — planned, never run — and its scope
reappeared almost verbatim as horizon 10 with a fresh 131 KB roadmap for 5 phases. This is the same
waste v5.6's REPLAN mode was written to end, surviving in the one shape it didn't cover.

Two changes close it. **Step -1 gains a stalled-horizon check**: before planning horizon N+1, a horizon
with no ledger, or with `not-started` phases and no block, stops the run and asks the user one question
— run it, replan it, or supersede it — and a `blocked` phase is reported as REPLAN's own case rather
than planned over. **REPLAN mode accepts a never-executed horizon**: it creates the ledger, widens its
narrow discovery to the phases' `filesAffected` (the one case where that approaches Stage 1.5 in size,
still one call, still far cheaper than a new horizon), and treats the reason as "the plan aged" rather
than "the plan broke."

Superseding is now a recorded act — a `superseded` line in `state.md` and `superseded` on every
non-`done` ledger row — because a horizon nobody decided to abandon, that simply stopped being
mentioned, is how a project loses track of what it owes itself.

### Also

The project-directory orphan check now covers the project root, not just `horizons/`: both audited
projects had accumulated loose transcript logs, scratch specs, and benchmark results beside the memory
files. And a second REPLAN on one horizon is explicitly allowed **when a phase completed in between**
(that is the loop working, and it happened legitimately); two in a row with no progress between them
still means the diagnosis is wrong and must escalate.

### Not addressed

Roadmap JSON size. One audited horizon produced **131 KB of JSON for 5 phases**; the `.md` twins run
27–49 KB. Nothing reads these whole except EXECUTE's per-phase contract check, so the cost is disk and
diff noise rather than context — but it is the largest artifact the pipeline emits and no version has
yet asked why a five-phase plan needs six figures of JSON.

---

## v5.8 — on-demand history compression, quieter code, planned stylesheet structure

Three user-requested additions. None touches the stage sequence, the gate, the schemas of any stage
output, or the DDD decomposition rules.

### 1. COMPRESS mode

v5.6 and v5.7 both spent effort on project-memory bloat (the 240-char cap, Step -0.5 compaction, the
`[landed]` marker, archival past 400 lines), and v5.7's "Not addressed" note conceded the artifacts
were still large. All of that machinery only runs *inside* a PLAN run's Step -1. A user staring at a
ten-horizon project whose `state.md`/`discoveries.md`/`blockers.md` have become painful to work with
had no lever to pull.

**COMPRESS mode** is that lever: `/dima-plan-roadmap-ddd-v5-7 compress <project> [--by <pct> | --to
<pct>]`, default `--by 50`. Like SETUP it runs no pipeline stage and makes no Agent call — deterministic
file rewriting. It runs the Step -0.5 passes first, then, only if the size target is still unmet,
archives landed discoveries, digests horizons older than a retention window that narrows from 4 → 3 → 2
(never past 2 — the next PLAN run needs the two most recent in full), and archives resolved blockers.
`vision.md` and `next-horizon-brief.md` are never touched; `decisions.md` is truncated and deduped but
never archived or digested — it is the compression floor, and if the target can't be met without
touching it, COMPRESS stops and reports the shortfall rather than losing a binding decision. Everything
cut lands in `docs/roadmaps/<project-slug>/archive/`; nothing is deleted; no stage reads `archive/`.

### 2. EXECUTE mode minimizes comments

Added to Stage 6 step 3, the Execution checklist, and a new pitfall (13). The implement step now
requires self-explanatory code over narration: a comment only where it carries what the code cannot (a
non-obvious *why*, a workaround with a reference, a maintainer-facing caveat, a required header), and
explicitly **no** comment that restates the code, no divider banners, no ownerless TODOs, no
commented-out code, and no reference to the phase / roadmap / plan / that an agent wrote the code. The
executor must match the surrounding file's comment density and never exceed it — the same standard the
host repo's own `CLAUDE.md` already states ("match its comment density"). A diff that adds comment
noise is not done even with green gates.

### 3. PLAN plans a maintainable structure for stylesheets and accreting assets

A generated CSS file grows into an unmaintainable monolith the same way a folder does, and the fix is
the same — structure planned before the first line. New **stylesheet-structure check**, mechanical,
right after Stage 3 alongside the oversize / plain-name / bookkeeping checks: a phase whose
`filesAffected` or `changes` would create or grow one style file past ~400 lines, or route more than
one component's styles into a single file, triggers one Stage 3 re-run instructed to split styles into
a directory (one file per component/feature, or a `base/ components/ layouts/ utilities/` layer
structure, plus a small entry/barrel stylesheet). The rule is also in the Decomposition checklist, the
Decompose Phases prompt, and the SETUP template's Folder Organization Rule, and it generalizes to any
asset that accretes (a single giant fixtures / constants / types file).

### What did not change

Every PLAN stage decision, the critic/verify/heal gate and its rubric, EXECUTE's port loop and grading
calibration, REPLAN mode, the horizon chain, and the `Roadmap`/ledger/`PhaseAmendment` shapes are all
byte-for-byte v5.7. A roadmap file written by any earlier version remains a valid EXECUTE input.

## v5.9 — verification is its own user-run mode

**The report.** EXECUTE runs finish the implementation of a phase quickly, then spend a large and
unpredictable amount of time and tokens on the tail — detecting and running the repo's gates, the
grading Agent call, the `healerHint` retry, re-running the gates again — all inside the same turn,
with no checkpoint where the user can look at the diff before the machinery spins up. The two halves
have very different cost profiles and the user wanted to drive them separately.

**The change.** Stage 6 is split at the implementation boundary.

- **EXECUTE mode** now does steps 1–3 only: contract check, mark `in-progress`, implement the phase,
  including the amendment and `REPLAN_REQUIRED` paths (those are part of *executing the plan* — they
  surface while writing the code). Then new **step 3.5**: set the ledger row to
  `awaiting-verification` with a change summary in `notes`, decrement the phase budget, and stop with
  a pointer to VERIFY mode. EXECUTE no longer runs a gate, makes the grading call, or writes a
  `state.md` closure line.
- **VERIFY mode** (new) is triggered by `verify` as the first arg. Its Stage V *is* old Stage 6 steps
  4–10 — repo gates, grade against the phase's own rubric (with the v5.6 calibration and v5.7 "earn
  each 10" rule), `healerHint` single retry, the recorded-`Override` path, `GRADER_UNAVAILABLE`
  protection, the one-line `state.md` horizon closure — run against an `awaiting-verification` phase
  on an invocation the user starts when they choose. Same sub-verbs as EXECUTE (`--next` default,
  `--phase`, `--retry`, `--all`, `--status`), same one-phase-per-invocation budget, same never-infer
  `--all` rule.
- **`execute --and-verify`** keeps the pre-v5.9 single-pass behavior (implement → gates → grade →
  close in one turn) for unattended `--all` runs.

**Schema.** `PhaseExecutionStatus.status` gains `awaiting-verification`. Nothing else changed —
`ExecutionLedger`, `PhaseGradeResult`, `Override`, `PhaseAmendment`, and the `Roadmap` shape are
untouched. A roadmap from any earlier version is still a valid EXECUTE and VERIFY input; a ledger
written before v5.9 has no `awaiting-verification` rows and both modes read it unchanged.

**Memory writes.** The horizon-closure `state.md` line and the twice-overridden-dimension
`decisions.md` line move from EXECUTE to VERIFY (or stay in EXECUTE under `--and-verify`), since that
is where a phase now reaches `done`. `REPLAN_REQUIRED` `blockers.md`/`discoveries.md` appends can come
from either mode. The memory-writes table in `schemas.md` is the source of truth.

**REPLAN.** A phase VERIFY blocks on a *failing grade* or `GRADER_UNAVAILABLE` is explicitly not a
REPLAN case — that is fix-the-code, `verify --retry`, or a user override. REPLAN stays for a wrong
plan (a wrong contract, a stale or invalidated objective).

### What did not change

The PLAN pipeline in full, the critic/verify/heal gate, the rubric, the grading calibration and the
"earn each 10" rule, the amendment budget, the override rules, the `--all` never-inferred rule, the
horizon chain, REPLAN mode's ladder, SETUP's template (beyond naming the verify step), and COMPRESS
mode. v5.9 moves *when* verification runs; it changes nothing about *how* a phase is judged.

## v5.10 — REVIEW mode: is this plan science fiction?

**The report.** The skill could plan a roadmap, execute it, verify it, replan it, and compress its
history — but it had no cheap way to answer "here is a roadmap that already exists; is it any good?"
The PLAN gate only ever runs against a roadmap the same PLAN run just produced, in isolation from the
repo. A roadmap written by a colleague, carried in from another tool, or produced by an earlier PLAN
run and left to sit while the code moved under it, had two failure modes with no detector: (1) it
assumes APIs, files, modules, schemas, or an architecture that aren't actually in the repo — it reads
well and fails one EXECUTE contract check at a time, expensively; (2) it's decomposed badly — bundled
phases, reversed layers, a wrong `domainShape`, speculative scope — exactly what the Stage 5 gate
exists to catch, but the gate already ran (or never did).

**The change.** A new **REVIEW mode**, triggered by `review` as the first arg. Read-only, priced like
REPLAN (**at most two Agent calls**), it runs:

- **Step 1 — mechanical checks, no LLM.** Every check the Assemble step and the post-Stage-3 checks
  run in PLAN mode — dependency validity, layer direction, oversize phases, plain names,
  bookkeeping-as-a-phase, stylesheet structure, phase count, envelope invariants — but **reported, not
  fixed**. That's the one substantive difference from PLAN: reviewing a roadmap surfaces a violation
  for the user; planning one repairs it silently.
- **Step 2 — reality check, one `Explore` call.** The new **Roadmap Reality Check** prompt. The agent
  opens the repo scoped to what the roadmap touches and returns `realityFindings[]`, each with a
  verdict: `grounded` / `drifted` (exists, but not as described) / `fictional` (assumed, absent, and
  not covered by `requiredMaterials` / `deferred` / a recorded decision — the "science fiction"
  finding) / `unverifiable`. Skipped only for a genuinely greenfield roadmap, and even then a reduced
  check runs.
- **Step 3 — critic pass, one `general-purpose` call.** The existing **Roadmap Critic** prompt
  *verbatim*, full `rubric.md`. Failing issues computed the same way Stage 5 does; `domain-shape-fit`
  force-escalated to `blocker`. **No** Verify Issue calls, **no** healer, **no** iteration.
- **Step 4 — verdict + report.** `grounded-and-sound` (execute it) / `needs-revision` (→ REPLAN,
  `amend` for drift, `revise-phases` for structure) / `not-grounded` (→ fresh PLAN run — the plan is
  built against something that isn't there). Written to `<roadmap>.review.md`. A finding against a
  `done` phase (optional ledger) is reported separately as "already executed," never counted toward
  the verdict.

**Schema.** New `RealityFinding` and `RoadmapReviewReport` shapes in `schemas.md`; two new scratch
files. Nothing else changed — `Roadmap`, `ExecutionLedger`, every existing output shape untouched. A
roadmap from any earlier version is a valid REVIEW input.

**Memory.** REVIEW writes **nothing** to `state.md` / `decisions.md` / `discoveries.md` /
`blockers.md` and creates no ledger. Its only disk output is the `.review.md` report. Reviewing a plan
is not a project event.

### What did not change

Every PLAN/EXECUTE/VERIFY/REPLAN/SETUP/COMPRESS behaviour, the critic/verify/heal gate, the rubric,
the schemas of every prior mode, the horizon chain. v5.10 adds a mode that consumes an existing
roadmap and emits a verdict; it changes nothing about how roadmaps are planned, executed, or judged
during execution.

## v5.11 — `vision.md` gets a lifecycle

**The report.** `vision.md` was write-once with no way back. PLAN wrote it at horizon 1
(`schemas.md`'s ownership table), and the table's own parenthetical — "later horizons read, never
rewrite, *unless the user explicitly asks to revise the overall goal*" — described an escape hatch
that no mode implemented: there was no stage, no procedure, and no trigger behind it. Every other
memory file had a lifecycle (`decisions.md` supersedes, `blockers.md` marks resolved in place,
`state.md` records `superseded`); the vision alone could only be created.

That would be defensible if nothing depended on it, but everything does, and it wins every conflict
by design:

- `modes/plan.md` treats it as authoritative for the long-term objective on every continuation horizon.
- `modes/map.md` orders the entire candidate tail toward it and **keeps it over the user's own stated
  goal** when the two conflict.
- `modes/retire.md` decides which planned horizons are stale by measuring them against it.

So a project that outgrew its horizon-1 objective got confidently wrong output from three modes, with
no signal anywhere that the input was stale — and MAP's conflict rule meant the user restating their
actual goal was *discarded in favour of the stale file*, which reads as the tool being stubborn rather
than the vision being out of date.

**The change — a detector and a sanctioned writer.**

- **PLAN Step -1 gains a sixth mandatory checklist line.** A drift check against memory PLAN has
  already loaded — the vision's objective versus the last three `state.md` horizon lines and
  `decisions.md`. No repo look, no Agent call. It reports `vision: consistent` or `vision: drifted —
  <what the horizons are actually pursuing>`, names REVISE-VISION, and **keeps planning**: the vision
  stays authoritative until the user revises it, and a planning run is not the place to rewrite the
  goal. The checklist is now six lines, and a missing line still means stop.
- **REVISE-VISION mode** (`revise-vision` as the first arg), project-scoped like MAP / RETIRE /
  COMPRESS, bounded to **at most one Agent call**:
  - **Step 1, mechanical:** the drift evidence — `vision.md`, `decisions.md`, every horizon's
    `analysis.objective` in order, open blockers, `MAP.md` if present, and `state.md` **in full**.
    This is the one mode that reads the whole journal rather than § S1's last-6 window, because drift
    is only visible in the arc.
  - **Step 2, the assessment:** the new **Vision Drift** prompt returns a `VisionRevision` —
    `consistent` / `narrowed` / `widened` / `redirected`. `consistent` is the expected verdict.
    Narrowing onto part of a broad objective is a project executing its vision, not abandoning it,
    and with no user free text drift must be visible across **at least two horizons** before anything
    else is returned. Every claim cites a horizon number, a journal line, or a binding decision;
    an ungrounded verdict is sent back once, then treated as `consistent`.
  - **Step 3, confirm then apply:** never writes without an explicit `AskUserQuestion` confirmation.
    The replaced text is copied to `vision.rev<n>.md` (`rev0` is always the horizon-1 original,
    never overwritten, never deleted), the new file keeps the same short shape plus one trailing
    `revised <date> — …` line, and every part the assessment found no fault with is carried through
    **verbatim** — that is what the schema's `unchanged[]` is for.
  - **Step 4, record:** one `vision-revised` line in `state.md` (a new value in the journal's enum),
    a `decisions.md` line only if the revision settles something binding, and an explicit report of
    which already-planned horizons were written toward the old objective. It does not fix them:
    that is REPLAN's or RETIRE's call, and a separate user-run act.
- **`domainShape` is never changed silently.** It decides how every later PLAN run cuts phases, so a
  proposed change is reported on its own line with that consequence stated.
- **MAP surfaces the conflict it used to swallow.** It still orders to the vision, but when the
  user's goal or the delivered horizons plainly disagree with it, it now says so and names
  REVISE-VISION.
- **`.rev` files are an audit trail, not memory.** § S1's bounded read explicitly excludes them —
  reading a superseded goal back as if it were current is the exact confusion this mode exists to
  prevent — and COMPRESS never touches them or counts them toward its size target.

**Fixed in passing:** PLAN's orphan check listed the files allowed in a project directory and
**`MAP.md` wasn't among them**, so every PLAN run after a MAP run reported the map as a loose file and
offered to archive it. `MAP.md` and `vision.rev<n>.md` are now both in the allowed set.

### What did not change

The default is still that the vision does not move. Nothing revises it automatically, PLAN still
never writes it, one divergent horizon is still not a direction, and a new task is an input to the
next horizon rather than evidence the goal changed. Every PLAN / EXECUTE / VERIFY / REPLAN / REVIEW /
RETIRE / SETUP / COMPRESS behaviour, the critic/verify/heal gate, the rubric, and every prior schema
are untouched apart from the two additive fields above.

---

# v5.8 — same plan, roughly half the tokens

v5.8 changes **no planning or execution decision**. Domain-shape classification, Discovery, the
mechanical dependency/layer checks, the phase cap and 3–5 target, the EXECUTE/VERIFY split, the
horizon chain, and the honesty standard are byte-for-byte the v5.7 rules. What changed is how many
Agent calls the pipeline spends reaching the same answer, and how much context is loaded to do it.

The v5.7 audit that motivated this found the cost was not concentrated in "the rubric/critic/healer"
as a whole, but in two patterns inside it: **per-item fan-out** (one Agent call per phase, one per
blocker) and **full-stage re-runs used as a repair mechanism**. A full-path 5-phase PLAN run cost
about 19 Agent calls at baseline and 30–35 at worst. The same run in v5.8 budgets 8–10.

### 1. Stage 4 is one call, not one per phase

**Was:** one **Invent Phase** call per phase skeleton, launched in a single message.
**Now:** one **Invent Rubrics** call for the whole horizon, returning `{ rubrics: { "<phaseId>": … } }`.

Parallel calls are faster, never cheaper — each pays a full context load to produce 3–6 stereotyped
rubric dimensions. A horizon is capped at 7 phases, so they fit comfortably in one call, and judging
them together is *better*, not merely cheaper: the model can see it is about to hand three phases
interchangeable dimensions and sharpen them apart. Two new guards cover the risks the fan-out
implicitly handled — a mapping validation (every kept phase id present exactly once, retry on
mismatch, never copy one phase's rubric onto another) and a flattening check (two phases sharing more
than half their `dimensionId`s with byte-identical `passCriteria` triggers one retry). The kept phase
set is filed at `stage3-kept-phases.json` and passed by path, per § S3.

REPLAN's `revise-phases` follows the same rule: one call over the changed phases, never one each.

### 2. The gate runs one iteration, not up to three

Self-critique's return falls off sharply after the first pass. Iteration 1 catches the structural
defects; 2 and 3 mostly re-litigate wording and churn scores, each at the price of a full
critic + verify + heal cycle. The lite path had always capped at one pass — that was the evidence,
already inside the skill, that one is enough.

The healer's output is now the deliverable and **is not re-scored**: re-scoring a patch against named
issues is exactly what iterations 2–3 were spending their budget on. The only thing that authorizes a
second iteration is the pre-existing `needsRedecomposition` escape hatch, still at most once per
roadmap. What used to be spent looping is spent instead on reporting residual issues plainly to the
user (§ Honesty), which they judge in seconds and the gate cannot. Step 8 explicitly forbids offering
"run the gate again" as a fix and points at REVIEW (which has repository access the critic lacks) or
REPLAN instead.

### 3. Blockers are screened on quoted evidence, not one Agent call each

**Was:** one adversarial **Verify Issue** call per blocker.
**Now:** the critic must return an `evidenceQuote` with every blocker — the verbatim text, copied out
of the field at `evidencePath`, that demonstrates the defect. The orchestrator screens mechanically,
for free:

- no quote, or `evidencePath` doesn't resolve → downgrade to `major` (still healed);
- quote is not a substring of that field → the critic paraphrased or invented it → **discard**;
- quote resolves inside `deferred` or restates an `outOfScope` item → discard (objecting to a declared
  non-goal is the most common false blocker);
- quote resolves and shows the defect → confirmed, send to the healer.

This is the same false-positive filter the separate verification pass was buying, applied at the point
where the evidence already exists. Only blockers the screen leaves *undecided* reach an Agent call,
and that call is now **Verify Blockers** — one call carrying all of them, not one each. In the common
case no verification call is made at all. A force-escalated `domain-shape-fit` blocker that carries no
quote is downgraded back to `major` rather than discarded, so the escalation can't turn a quote-less
issue into a silent drop.

### 4. Post-Stage-3 defects get a patch call, not a re-decomposition

The oversize, plain-name, and stylesheet checks each used to "re-run Stage 3 once" — reloading the
task, analysis, discovery findings, and the entire Decomposition checklist to re-derive phases that
were mostly correct. Renaming a phase does not justify that. Now, in order:

1. **No call at all** where the fix is mechanical: an identifier-shaped or over-8-word name is
   rewritten in place; a bookkeeping-only phase is deleted and folded.
2. **One small Patch Phases call** carrying only the offending phase objects and one instruction —
   never the task, analysis, or checklist. The splice back is validated (no untouched phase changed,
   `dependsOn` still resolves, layer direction still holds).
3. **Budget: 2 patch calls per run, all three checks batched together.** Leftovers are recorded and
   carried by the `phase-blast-radius` dimension at the gate, as before.

Stage 3 is now re-run in exactly two situations, both meaning the decomposition *axis* is wrong: a
Stage 3.4 user redirect, and the healer's `needsRedecomposition`.

### 5. Stage 2 is skipped whenever Discovery ran

v5.7's own Stage 2 prompt already told the subagent that "Discovery already did the reading Stage 2
used to lack". What remained was a reasoning-only enumeration over inputs Discovery had already
grounded. Now: if Stage 1.5 ran, Stage 2 is skipped and `requiredMaterials` is `[]`; Stage 3 is told
(in the call it was getting anyway) to mark genuinely external needs as an `inputs` entry prefixed
`EXTERNAL: `, which the orchestrator lifts into `requiredMaterials` mechanically. Stage 2 still runs
on greenfield tasks, where Discovery was skipped and nothing has looked at reality yet — the one case
where the enumeration is load-bearing.

### 6. Context: a smaller always-on footprint

- The frontmatter `description` went from ~4.6KB to ~1.9KB. It is loaded into **every** Claude Code
  session on the machine whether or not the skill is used, so this is the one saving that pays back
  even on runs that never invoke it. Every mode trigger is still named; the per-mode prose was
  compressed into one clause each.
- The **Shared conventions** moved out of `SKILL.md` into `conventions.md`, and the dispatch table
  gained a "Conventions to read" column naming the exact sections each mode needs. SETUP needs none;
  COMPRESS needs one section. Previously every mode loaded all of them.
- `SKILL.md` is now dispatch and nothing else — ~15KB against v5.7's 27KB.

### What was considered and deliberately not done

**Widening the lite path to ≤5 phases.** The lite path requires ≲3 phases while the full path targets
3–5, which makes lite nearly unreachable in practice and leaves almost every run on the full path.
Widening it would roughly halve the cost of eligible runs, but unlike everything above it changes
*which* stages run for a given task — it drops the Stage 3.4 concerns call and the materials stage for
work that currently gets them. That is a quality decision, not a cost decision, and it was left for a
separate, tested change.

### Cost, before and after (full path, 5 phases, Discovery ran)

| | v5.7 | v5.8 |
|---|---|---|
| Stage 1 / 1.5 / 2 | 3 | 2 (Stage 2 skipped) |
| Stage 3 + fix-ups | 1 + up to 3 re-runs | 1 + up to 2 small patch calls |
| Stage 3.4 / 3.5 | 2 | 2 |
| Stage 4 | 5 (one per phase) | 1 |
| Stage 5 gate | (1 + blockers + 1) × up to 3 | 1 critic + ≤1 verify + ≤1 heal |
| **Typical** | **~19 calls** | **~9 calls** |
| **Worst case** | **30–35** | **~14** |

Plus a smaller per-call context (conventions split) and ~2.7KB less in every session's system context.
Estimated 55–65% fewer tokens per PLAN run.

### New in this version, for reference

- `modes/plan.md` states an expected Agent-call budget before Stage 1 and reports actual calls against
  it in the final report's new **Cost** line. A run heading past budget must say which stage overran —
  the regression detector for everything above.

## v5.8b — EXECUTE / VERIFY cost

The first v5.8 pass targeted PLAN, where the cost was Agent-call fan-out. EXECUTE and VERIFY have the
opposite shape: EXECUTE makes **zero** Agent calls by default and VERIFY makes one to three, so none
of those fixes helped here. What these two modes actually spend is **fixed per-invocation overhead,
paid once per phase and twice over** (once for EXECUTE, once for VERIFY) — a 5-phase horizon is 10
invocations, each reloading the same reference material — plus unbounded command output and an
unbounded diff.

### 1. `schemas.md` split in two

`schemas.md` was 39KB and EXECUTE/VERIFY could reach less than half of it. The planning-only shapes —
`PlanningBrief`, `PreviewConcerns`, `TaskAnalysis` envelopes, `CriticIssue`, `VerifyVerdict`,
`HealerOutput`, `ReplanDelta`, `RetirementAssessment`, `HorizonMap`, `VisionRevision`,
`RealityFinding`, `RoadmapReviewReport`, scratch-file naming — were ~18KB of dead weight on every one
of those 10 invocations.

- **`schemas/execution.md`** — the project-memory conventions plus every shape that ends up inside a
  roadmap or ledger on disk. Read by EXECUTE, VERIFY, REPLAN, and (for the memory section) COMPRESS /
  MAP / RETIRE / REVISE-VISION.
- **`schemas/planning.md`** — the shapes that exist only during a run.
- **`schemas.md`** is now a 1.3KB index saying which is which.

PLAN and REVIEW read both, so they are exactly where they were; every other mode reads one. Not a
single shape changed.

### 2. The execution checklists split out of `principles.md`

Same problem, same fix: EXECUTE and VERIFY need two checklists totalling ~5.7KB out of a 28KB file.
They moved to **`principles/execution.md`**; `principles.md` keeps the six planning-side checklists
and carries a pointer at the top. `SKILL.md`'s dispatch rows for both modes now say "those two files
only", naming what not to read as well as what to read — a row that only lists what to read reliably
gets over-read.

### 3. Gate output: run everything, read only failures

VERIFY step 4 ran the repo's gates and let the whole stdout land in context. A green test suite prints
thousands of lines saying nothing happened, and reading them changes no decision. Now: redirect each
gate to a scratch file; **exit 0 → read nothing**, record `pass`, move on; non-zero → grep the failure
markers with a little context, capped around 80 lines, widening only on the specific failing test.

This changes nothing about which gates run or what counts as green — pitfall 3 stands, every phase
gets the real gates every time. It is the largest *variable* saving in the cycle and it is
quality-neutral by construction, because only reds were ever acted on. A gate that fails with
truncated output is still failed: the rule explicitly forbids recording `pass` because the reason
couldn't be read. EXECUTE's orchestration rules carry the same discipline for commands it runs while
implementing, plus a reminder to open what `filesAffected` names rather than the surrounding
neighbourhood.

### 4. The grading payload is bounded

Step 5 said "diff or file list + summary" with no cap, and step 7 sent it a second time on the
re-grade. Now, in order, stopping when the rubric's questions are covered: the ledger `notes` summary
and the file list with line counts, always; then the diff of only the files a `passCriteria` bullet
actually refers to; hard-capped around 400 lines, past which the grader is told to `Read` the files
itself — it has read access, and a grader that reads the two files a dimension is about beats one
handed 3,000 lines of unrelated context. Lockfiles, generated output, snapshot bulk and
formatting-only hunks are never included. The orchestrator states what it sent.

### 5. The `healerHint` re-grade covers only the failing dimensions

Step 7 re-ran the full grade sheet after a healer fix. The fix is scoped to the failing dimensions, so
re-scoring the ones that already passed re-litigates unchanged code and gives a passing dimension a
fresh chance to drift below its bar for no reason. Now the re-grade carries the passing scores forward
and grades only what failed, with the ledger recording which were re-graded — cheaper *and* more
correct. Exception, stated explicitly: if the healer fix touched files outside what the failing
dimensions cover, it stopped being scoped, so the full sheet is re-graded.

### 6. The all-10s re-grade call is gone

Step 5 had two calibration rules. The first is mechanical: any dimension scored 10 whose `evidence`
can't say what a 10 has that a 9 doesn't is re-scored 9 by the orchestrator, no call. The second spent
an Agent call returning an all-10s sheet for re-scoring — on sheets the first rule had already
cleaned, and which v5.7's own text conceded were "least likely to be informative". Removed. A sheet
still reading all-10s after the mechanical demotion is one where every dimension produced a real
above-the-bar justification, which is a result, not a defect to re-litigate. The demotions are now
reported in one line so the calibration is visible.

### Also fixed

`SKILL.md`'s v5.8 dispatch table listed EXECUTE as needing `§ S3` (subagent calls + scratch files).
It doesn't — `modes/execute.md` never references it and EXECUTE spawns no subagents and writes no
scratch files. That was 2.5KB of conventions loaded on every EXECUTE invocation for nothing.

### Net

Per EXECUTE or VERIFY invocation: roughly 24KB less reference material (~6k tokens), a passing gate's
output down from thousands of lines to one exit code, a bounded grading diff, one fewer Agent call on
a common grade sheet, and a scoped re-grade on the retry path. Estimated **40–50% per invocation**,
multiplied by two invocations per phase.

### Considered and not done

**Scoping the gates per phase** — fast gates per phase, full suite only at horizon closure. It would
save real time and tokens, but it contradicts pitfall 3 and genuinely weakens the guarantee: a phase
could go `done` on a green partial run while breaking a test outside its blast radius. That is a
quality decision, not a cost one, and it stays with the user.

## v5.12b — mechanical safety borrowed from event-sourced agents

Source: "Event-Sourced AI Agents" (basiliskin.hashnode.dev). Only the ideas that are mechanical, add no
Agent call, and don't change what gets planned were adopted.

- **Phase `baseRef`** (EXECUTE step 2): record `git rev-parse HEAD` + dirty flag in the ledger row.
  VERIFY diffs against it, so the grading payload is exactly this phase; the block report names it as
  the rollback point. Record only — the skill still never commits, stashes or reverts.
- **Mechanical file list** (EXECUTE step 3.5): `notes` file list comes from git, not recall; files
  outside `filesAffected` go to `unplannedFiles` and are shown to the grader.
- **Safe ledger writes** (§ S2): tmp file → parse check → keep `.status.last_good.json` → atomic move.
  A corrupt ledger is reported, never silently recreated.
- **Retry cap** (§ S2): both `--retry` verbs count `attempts`; at ≥3 with the same failure, refuse
  and point to REPLAN unless the user explicitly says retry anyway.

Rejected: small-context specialist agents, per-edit summary regeneration, additive-only / fan-out /
barrel code rules (they would bias plans away from DDD), and many-small-turn execution.

## v5.13 — RETRO mode: what keeps going wrong, and what would stop it (folder `v5-9`)

Every existing mode treats a problem locally — VERIFY blocks a phase, REPLAN repairs a horizon — and
nothing looked across horizons. The ledgers and memory files already record blocks, failed grade
dimensions, retries, amendments, overrides, unplanned files, replans and resolved blockers; nobody
read them together.

- **New `modes/retro.md`**, `prompts/retro-patterns.md`, and `RetroEvent` / `RetroFindings` in
  `schemas/planning.md`. Evidence extraction is mechanical (one `jq` pass per ledger); one Agent call
  clusters events into patterns and proposes a guard per pattern; the orchestrator then re-checks
  every count, ref, determinism label and hook snippet mechanically before writing `RETRO.md`.
- **A pattern needs ≥2 occurrences in ≥2 phases**, each traced to a ledger row or memory line.
- **Suggestions are deterministic or labelled otherwise**: Claude Code hook, git hook, lint rule, CI
  gate, or a binding `decisions.md` rule. RETRO installs none of them; the only optional write is
  confirmed `decision-rule` lines into `decisions.md`.
- **RETRO is the one mode that reads `archive/`**, read-only, and it runs no compaction — the
  "no stage reads `archive/`" statements in `conventions.md`, `modes/compress.md` and
  `schemas/execution.md` now name that exception.

### The ledger now keeps a failure history (`PhaseFailure`)

A ledger row described only a phase's current state: the last `gradeResult`, the current
`blockedReason`. A red gate fixed in the same VERIFY turn, or a failing grade the `healerHint` retry
turned into a pass, left nothing but `attempts` — so RETRO could not see the most common kind of
repeated issue. `PhaseExecutionStatus` gains an optional, append-only `failures` array
(`schemas/execution.md`):

- VERIFY appends on a red gate (step 4, before fixing), a failing first grade sheet (step 7), and a
  grader outage (step 5), and fills `resolvedBy` when the gate goes green, the re-grade passes, a
  `--retry` passes, or the user overrides.
- EXECUTE appends on a `REPLAN_REQUIRED` or amendment-budget stop; REPLAN marks open entries resolved
  and never drops the array.
- No Agent call, no extra gate run: each entry is written from facts already in hand. Entries are
  never removed or reworded.
- RETRO counts one event per `failures` entry and skips the final-state rows for that phase, so
  nothing is counted twice. Ledgers from before v5.13 have no `failures`; RETRO falls back to the
  final-state rows for them and says how many rows that affected.

### What did not change

PLAN, REVIEW, MAP, RETIRE, REVISE-VISION, COMPRESS and SETUP; every planning, gating and grading
decision in EXECUTE, VERIFY and REPLAN; and every existing shape — `failures` is additive and
optional, so a project directory from v5-8 is a valid v5-9 input as-is.

## v5.14 — PLAN plans under the repo's hooks and guards (folder `v5-9`)

Reported by the user as a live defect: PLAN generated roadmaps that ignored the guards and hooks the
repo already has. Cause: nothing in PLAN ever read them. The only enforcement inventory in the skill
was RETRO's Step 1C, which is existence-only and exists to avoid suggesting a duplicate guard.
Discovery is scoped to "what the task touches" (modules, schemas, conventions) and is skipped entirely
on greenfield tasks; Stage 3, Stage 4, the critic and the healer never saw a hook, a lint boundary
rule, or a pre-commit command. So a phase could plan an edit a `PreToolUse` hook blocks, an import a
boundary rule rejects, or a source file with no test where pre-commit requires one — and the first
anyone learned of it was EXECUTE being stopped by the repo.

- **Step 0.5 — guard inventory** (`modes/plan.md`): mechanical, no Agent call, every path including
  lite and greenfield-in-an-existing-repo. Reads Claude Code hooks and `permissions.deny` (project,
  local, user settings) and the scripts they run, git hook tooling, restricting lint/architecture
  rules, merge-gating CI commands, and written rules (`CLAUDE.md`, `AGENTS.md`, `.claude/rules/`,
  `CODEOWNERS`). Unlike RETRO's inventory it records *what each guard blocks or requires*. Output:
  `RepoGuard[]` in `stage0-guards.json`, carried into the roadmap as `repoGuards`.
- **Guards reach every stage that shapes a phase**: Discovery (reports guards that apply to the task's
  code as `guard <id>:` findings), Stage 3 (new hard rule + optional `guardNotes` per phase), Stage 4
  (no rubric bullet that needs a bypass; no dimension duplicating a guard's command), critic, healer.
- **Mechanical guard check** after Stage 3 and again at assembly / after healing: path-scoped collision
  without a `guardNotes` entry, a bypass in `changes`, or a note naming an unknown guard goes to the
  existing patch call (same budget of 2). A collision compliance can't resolve is shown to the user at
  Stage 3.4 on every path — never routed around.
- **New rubric dimension `respects-repo-guards`** (minScore 7, scored only when `repoGuards` is
  non-empty; planning a bypass is a `blocker`).
- **Bypass is forbidden by default**: `--no-verify`, lint-disable, editing a hook or its config, or a
  permissions change is plannable only when the task text asks for that guard to change, as its own
  phase. EXECUTE got the matching rule; VERIFY runs guard commands as gates; REVIEW's reality check
  treats a phase the repo would refuse as `fictional`.
- **Additive**: `repoGuards` and `guardNotes` are optional. A roadmap from before v5.14 is still a
  valid input; a missing `repoGuards` means "not recorded", not "no guards".

Not changed: REPLAN's `revise-phases` does not yet re-run the inventory — it inherits the roadmap's
`repoGuards` as written. RETRO's own inventory (Step 1C) is unchanged.
