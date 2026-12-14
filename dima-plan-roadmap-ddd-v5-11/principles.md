# DDD & YAGNI checklists (domain-shape aware)

**Referenced by path, never pasted.** A stage prompt points the subagent at this file
(`{{skillBaseDir}}/principles.md`) and names the one section to read; the subagent reads that
section here itself. Do not render or inline these checklists into a prompt, and do not paraphrase
them — the named section is the contract.

The two principles pull in opposite directions: DDD wants more boundaries, YAGNI wants fewer. A good
roadmap defends a balance and says where it landed. A third pull now applies before either:
not every task has a domain. Classify first, then apply DDD at the strength the task earns.

---

> **EXECUTE and VERIFY:** your two checklists moved to
> [principles/execution.md](principles/execution.md) in v5.12 — read that file, not this one.

## Scoping checklist (Stage 1 — Analyze)

**Bound the work before shaping it.**

- **Input** — what the work consumes: existing code, data, an external system, a decision already
  made. Name it; do not assume it exists.
- **Output** — the observable artifact that means "done". If you cannot name a thing someone could
  point at, the objective is still too vague.
- **Failure** — what happens on bad input, an unavailable dependency, or an empty result.
- **Explicitly NOT doing** — the deferral list, each entry with a one-line reason. This is the single
  most valuable field in the analysis.

**Classify `domainShape` before extracting ubiquitous language:**

- **`business`** — the task models entities, rules, or workflows a domain expert would recognize:
  orders, payments, accounts, approvals, users, subscriptions. DDD's full toolkit (bounded contexts,
  ubiquitous language, layered ports) earns its cost here.
- **`technical`** — the task is about the machinery, not a business domain: build tooling, CI/CD,
  compilers, linters, ML training pipelines, data migrations with no business rule attached,
  frontend-only styling/layout work, infra provisioning. Forcing bounded-context vocabulary onto
  "make the build faster" produces plans that are harder to read, not more accurate.
- **Mixed tasks** (e.g. "add a payment webhook handler") are `business` if the phases that matter are
  about the domain, even if one phase is infra-flavored (`infrastructure` layer already exists for
  that). Classify by what the objective is *about*, not by what tech touches it.

State the classification and a one-line reason in `domainShapeReason`. This is not a question for the
user — infer it from the task text. If genuinely ambiguous, default to `business`: the DDD checklist
degrades gracefully (a `technical` task run through it is over-structured but still correct; a
`business` task run through the `technical` path can genuinely miss a real bounded-context seam).

**Ubiquitous language.** For `business` tasks: extract 3–8 terms the task's domain actually uses.
Every later phase name, goal, and expected result must use these terms. For `technical` tasks: this
list may be shorter (down to 2) and is the *subsystem/pipeline vocabulary* (e.g. "build cache",
"lockfile", "CI runner") rather than a business ubiquitous language — still name it, so phases stay
consistent, just don't force business nouns onto infrastructure concepts.

Prefer a defensible assumption over a question. Record the assumption; do not stall on it.

---

## Decomposition checklist (Stage 3 — Decompose phases)

**Cut along boundaries, not along files.** What "boundary" means depends on `domainShape`.

**Write every phase for a developer who was not in this planning discussion.** Each phase must
answer, in plain language: WHAT changes (`name` — a concrete-verb phrase like "Add streaming SSE
parser", never a kebab identifier, never an abstract verb like "rewire"/"repin"/"consolidate"), WHY
(`rationale` — 1–3 sentences assuming zero knowledge of this codebase or of any prior architecture
discussion), WHERE (`filesAffected`), HOW it should work (`changes` — concrete imperative bullets),
HOW to verify (the Stage 4 rubric), and what DONE means (`expectedResult`). No ADR terminology,
internal abbreviations, LLM-planning vocabulary, or unexplained internal-abstraction names — technical
terms are fine, explained on first use. The `name` and the presence of `rationale`/`filesAffected`/
`changes` are checked mechanically after Stage 3.

**Plan under the repo's guards, not around them.** PLAN's Step 0.5 inventories the hooks, lint
boundary rules, CI gates and written rules the repo enforces. A guard is a fact about the repo with
the same standing as a discovery finding: a phase that an existing hook would block is as ungrounded
as a phase built on a module that doesn't exist. Shape each phase so it lands with every guard on —
put what the guard requires into `changes`, and say how the phase complies in `guardNotes`. Changing
a guard is in scope only when the task asks for it, and then it is its own phase. A collision that
compliance can't resolve is surfaced to the user, never resolved by quietly routing around the guard.

### For `business`-shaped tasks

- **One bounded context per phase.** A phase touching two contexts is two phases.
- **Name the layer.** `domain` (pure rules/types) | `application` (use-cases over ports) |
  `infrastructure` (adapters: db, http, fs, env) | `interface` (CLI, controller, UI entry) |
  `cross-cutting` (build, CI, observability).
- **Arrows point inward.** `interface → infrastructure → application → domain`. This is now
  checked mechanically by the orchestrator after Stage 3 — see `modes/plan-gate.md`'s Assemble step — so treat it
  as a hard constraint while decomposing, not a suggestion the critic might catch later.
- **Ports before adapters — but only for domain concepts.** A noun the business would recognize
  (`PaymentRepository`) gets a port in the inner phase and an adapter in a later outer phase. A
  technical mechanism with no domain vocabulary (`RedisLockRepository`, `CacheRepository`) stays a
  plain infrastructure dependency — wrapping it in a port anyway is ceremony, reject it under YAGNI
  gate 4.
- **One deliverable, small or medium blast radius.** Literally one: `expectedResult` names a single
  checkable artifact, `inputs` stays at ≤4 entries. A port and its adapter are two phases, not one
  — unless the small-slice rule below applies.
  This is checked mechanically after Stage 3 — an oversize phase is split even if the split
  spills work into the next horizon.
- **Do not split a small slice by layer.** Every phase costs a fixed implement-and-verify pass
  whatever its size, so a phase has to be worth one. When one feature's domain rule, use case and
  adapter together are small (roughly ≤250 changed lines, ≤10 files) and none of the pieces is
  consumed by another phase of this horizon, plan them as **one** phase: `layer: "cross-cutting"`,
  one bounded context, and a `rationale` that says it is one small slice across layers. Its single
  deliverable is the working slice. The layer boundaries inside it are still enforced — by the
  repo's lint boundary rules and by one rubric dimension. The usual shape for the **first** feature
  of a new kind is three phases: record the real behaviour (only when it is unknown) → the slice's
  core (domain + application + adapter) → the entry point with its end-to-end check. Split by layer
  only when a layer's piece is large, shared with another phase, or genuinely uncertain. A later
  feature of the same kind is one phase — and its horizon is a `plan --like` run.
- **A horizon is 3–5 phases.** Cut along the first dependency-closed slice that delivers a
  coherent increment and defer the rest — do not plan the whole task into one roadmap. See the
  Horizon-sizing checklist below.
- **Vertical over horizontal when possible.**
- **Name the shared foundation before cutting vertically.** List what every later phase will assume
  exists: config loading, DI wiring, base error/logging types, shared domain types. If two or more
  phases would assume the same thing, it is a dependency, not an assumption — fold it into phase 1's
  deliverable or give it its own zero-dependency phase 1.

### For `technical`-shaped tasks

- **One subsystem or pipeline stage per phase**, in place of "one bounded context per phase." The
  seam test is the same — a phase touching two subsystems (e.g. "rewrite the build cache AND the CI
  runner config") is two phases.
- **`layer` still required, judged loosely.** Use it to mean "how close to raw infrastructure vs. the
  thing consuming it": `infrastructure` (the mechanism itself — a build step, a migration script),
  `application` (orchestration/config wiring the mechanism into the project), `interface` (CLI flags,
  developer-facing commands), `cross-cutting` (CI, observability, tooling that touches everything).
  `domain` will rarely apply — do not force a phase into it.
- **Skip ports-for-domain-concepts entirely** — there is no business vocabulary to protect. Ordinary
  interfaces are fine where you'd normally add one (swappable build backends, pluggable linters), but
  justify each by a real second implementation on the horizon, same as any YAGNI gate 3 check.
  Correctness and repeatability (idempotent migrations, deterministic builds) matter more here than
  bounded-context purity — a rubric dimension should usually reflect that instead of layer purity.
- **Name the shared foundation before cutting vertically** — same rule as above, it is not
  domain-specific.

**Stylesheet and asset structure — both shapes.** A phase that creates or grows CSS/SCSS/LESS
or styled-component style files must plan a maintainable directory, never one monolithic file that
every later phase appends to. One file per component/feature/route, or a layer structure
(`base/` `components/` `layouts/` `utilities/`, or the project's existing convention), with one small
entry/barrel stylesheet that imports the rest. The phase's `filesAffected` names the directory and the
split files. A phase whose `changes` would push a single style file past ~400 lines, or funnel several
components' styles into one file, is over one deliverable the same way an oversize folder is — it is
checked mechanically after Stage 3 and split, spilling the remainder to the next horizon if needed.
The same rule applies to any generated asset that accretes (a single fixtures file, one giant
constants module, a monolithic types file): plan the split before the first line, not after it hurts.

**YAGNI gates on every phase, both shapes — a phase must clear all four:**

1. **Asked for.** Traces to the objective or a named risk, not a hypothetical future need.
2. **Needed now.** Deferring it does not block any other phase. If it can wait, move it to `deferred`.
3. **Not speculative abstraction.** No interface with one implementation and nothing else on the
   horizon, no flag nobody flips, no plugin system for one plugin.
4. **Not ceremony.** Do not wrap trivial pass-through I/O in ports and factories.

A phase that fails any gate belongs in `deferred` with its reason, not in `phases`.

**Compensation.** For any phase whose effects a later phase could force a rollback of (a migration, a
schema change, a published contract), state how to undo it. Phases with no external effect need none.

---

## Critique checklist (Stage 5 — Critic)

Score the roadmap, not its prose. For each dimension, point at the specific field that is wrong. An
issue that cannot name a field is not an issue.

**Do not re-score what was already checked mechanically.** Dependency existence, cycles, and
(for `business`-shaped phases) layer direction were fixed or flagged before you saw this roadmap. If
you still see a layer-direction problem, it survived the mechanical pass only because it needs
judgment (e.g., a dependency that is directionally valid but conceptually unnecessary) — say so
explicitly in `reason`, don't just repeat "arrows point inward."

**Weight `ddd-boundaries` by `domainShape`.** For `technical` tasks, do not fail a phase for
lacking a bounded context or for using infrastructure vocabulary in its name — that dimension's bar
is "phases don't fight the pipeline's real structure," not "phases have business nouns."

**Check `domainShape` itself — don't just inherit it.** Read the phases' actual goals and
inputs, independent of what `analysis.domainShape` claims. If a task labeled `technical` is actually
full of business nouns and rule-shaped goals (approvals, entitlements, pricing, authorization
decisions), the classification is wrong and the roadmap is missing bounded-context/layer protection it
needs — score `domain-shape-fit` as a fail with `reason` naming the phases that read as business
logic. This is the one dimension where you should actively second-guess an earlier stage rather than
accept its output as given; a wrong `domainShape` is a silent, compounding error, not a stylistic one.

**A rubric that quietly drops a safeguard to satisfy `acceptanceCriteria` is a `blocker`, not a
`major`.** If a phase's rubric is missing a check you'd expect for that kind of work (auth, input
validation, secret handling, compensation for a destructive operation) and the phase's `inputs`
reference caller-supplied acceptance criteria that conflict with it, that is not "the caller's call to
make" — the rubric was supposed to surface the conflict, not resolve it by omission. Escalate.

**A plan that fights the repo's guards is not grounded.** When `repoGuards` is non-empty, read each
phase's `filesAffected` and `changes` against it. A phase the repo's own hooks, lint rules or CI would
refuse fails `respects-repo-guards`; a phase that gets through by bypassing a guard the task did not
ask to change is a `blocker`. Do not fail a phase for a guard that does not apply to its paths, and do
not ask for a guard to be added — the inventory is what exists, not what should.

**Escalate to `blocker` only when** the roadmap would actively mislead whoever executes it: a
dependency cycle, a phase whose deliverable is unidentifiable, a reversed layer arrow that survived
the mechanical check because of a genuine judgment call gone wrong, an empty `outOfScope`, success
criteria that omit a core part of the objective, a `domainShape` that doesn't match the
phases' actual content, or a rubric that drops a security/correctness safeguard to accommodate
supplied `acceptanceCriteria` without flagging the conflict.

**Use `major` when** it will cost real rework: a phase spanning two contexts/subsystems, a material
no phase consumes, a rubric dimension nobody could check, a speculative phase, a rubric that ignores
supplied `acceptanceCriteria`.

**Use `minor` for** wording, ordering preference, and polish. Minor issues become debt, not healing
work — do not smuggle a real problem in as minor, and do not inflate taste into major.

**Do not penalize a roadmap for being small.** "This could be decomposed further" is not a finding
unless a phase actually violates the one-deliverable rule. A horizon that keeps only 3–4 phases and
defers the rest is behaving as designed, not under-planning — do not raise "the roadmap doesn't cover
the whole task" as an issue; horizons are deliberately partial.

**Do penalize a phase that hides multiple deliverables under one label.** Score
`phase-blast-radius` as a fail when a phase's `expectedResult` enumerates 3+ distinct artifacts
(separate modules/types/files, or a port and its adapter together), or when `inputs` runs to 5+
entries — regardless of a `blastRadius: "medium"` label. This is the common way the phase cap gets
gamed and it makes phases un-reviewable; name the specific phase and the artifacts it bundles.

**Do not demand what YAGNI forbids.** Asking for a phase covering a need the analysis explicitly
deferred is a critic error — unless the deferral itself contradicts the stated objective.

---

## Review checklist (REVIEW mode)

REVIEW assesses a roadmap that already exists. It runs two checks and reports; it repairs nothing.

- **Two axes, kept separate.** Axis 1: *is it grounded* — does the plan match the real repository, or
  does it assume APIs, files, modules, schemas, libraries, or an architecture that aren't there
  ("science fiction"). Axis 2: *is it good practice* — the same mechanical checks and the same
  `rubric.md` a freshly-planned roadmap passes. Report them as separate sections; a plan can be
  perfectly grounded and badly decomposed, or elegantly decomposed against a fictional API.
- **Grounded means checked against disk, not against plausibility.** A phase that assumes
  `PaymentService.refund()` exists is not "probably fine" — the reality check opens the file. An
  assumption is only exempt from the `fictional` verdict if the roadmap's own `requiredMaterials` /
  `deferred`, or the project's `decisions.md` / `discoveries.md`, already account for it.
- **Report every mechanical violation; fix none.** In PLAN mode the orchestrator silently repairs a
  reversed dependency arrow or a missing ubiquitous-language term. In REVIEW that is a finding for the
  user — REVIEW's output is a verdict, not a corrected roadmap.
- **One critic pass, no verify, no heal.** The critic call is a single read against the full rubric,
  exactly like REPLAN's `revise-phases` critic pass. Force-escalate a failing `domain-shape-fit` to
  `blocker` (a wrong `domainShape` scored the whole roadmap under the wrong checklist). Do not run the
  adversarial Verify Blockers call or the healer — that is the PLAN/REPLAN gate's job.
- **The verdict routes to another mode, it does not stand alone.** `grounded-and-sound` → execute.
  `needs-revision` → REPLAN (`amend` for drift, `revise-phases` for structure). `not-grounded` → a
  fresh PLAN run, because the plan is built against something that isn't there. Name which findings
  drive the verdict.
- **A horizon is deliberately partial.** "The roadmap doesn't cover the whole task" is never a REVIEW
  finding — same rule as the Critique checklist.
- **Don't run the repo's build/test gates.** Those judge implemented code (VERIFY mode's job). REVIEW
  judges an unimplemented plan; the reality check reads the repo, it does not run it.
- **Honesty standard.** `not-grounded` means executing the plan would waste real work — say which
  assumptions are fictional and why. If the reality check came back mostly `unverifiable`, say the
  review is limited rather than implying confidence the evidence doesn't support.

---

## Mapping checklist (MAP mode Step 3 — ordering the candidate tail)

You are ordering **themes that have not been planned**, toward the goal in `vision.md`. You are not
planning them. Everything below exists to stop a speculative tail from reading like a commitment.

- **Derive, never invent.** Every candidate traces to something already in memory — an unrealized
  `deferred[]` entry, an open `blockers.md` line, or a stated gap to the vision — and names it in
  `sourceRefs`. A candidate that traces to nothing is a guess wearing a plan's clothing. Drop it.
  The one exception is the vision gap itself: a candidate covering work the vision plainly requires
  but no horizon has yet mentioned is legitimate, marked `speculative`, and says so in its rationale.
- **Order by leverage, and show the evidence.** A candidate ranks higher when more of the remaining
  carry-forward set depends on it. `unblocks[]` is that claim's proof, so it must be specific: name
  the deferred items and blockers, never "future work". Ties break toward retiring an open blocker
  first, then toward the earliest observable capability.
- **Themes, not phases.** No horizon numbers, no phase lists, no `dependsOn`, no invented file paths,
  no deliverable named more precisely than memory supports. If you can name the files a candidate
  touches, you are planning it — that is Stage 3's job in a later PLAN run, with discovery behind it.
- **Confidence decays with distance, and must be stated.** Position 1 may be `likely`; position 6 is
  almost certainly `speculative`. A tail where everything is `likely` is not a confident map, it is
  an uncalibrated one — the same failure as a rubric everything passes.
- **Binding decisions constrain the order.** A `decisions.md` entry is a rule, not a preference. Do
  not propose a candidate that contradicts one; if the user's stated goal seems to require it,
  surface the conflict in `orderingRationale` instead of quietly ordering around the decision.
- **Landed discoveries are not future work.** A `[landed]` discovery is already in the repo. Treat
  only unlanded ones as constraints.
- **Say when the gap is vague.** If `visionGap` is genuinely large and underspecified, write that in
  one sentence. Manufacturing five confident themes to fill an unclear gap is the exact "science
  fiction" failure REVIEW mode exists to catch — here there is no reality check to catch it, so the
  discipline has to come from this checklist.
- **Fewer, sharper candidates beat a long list.** Seven is a cap, not a target. Three well-evidenced
  candidates and an honest "beyond this is unclear" is a better map than seven padded ones.

---

## Horizon-sizing checklist (Stage 3.5 and Step -1, PLAN mode only)

**Three additions before the rest of this checklist:**
- **A memory entry is one fact in ≤240 characters.** If it needs more, the detail belongs in the
  horizon's own roadmap `.md` twin and the memory file gets a pointer. Memory that has grown into
  prose stops being read carefully and starts being expensive — both failures at once.
- **A horizon may be one or two phases.** The 3–5 target bounds how much a horizon does; it never
  obliges a horizon to do more. Padding a slice to reach three phases produces exactly the clerical
  non-phases ("append an entry", "flip the ledger rows") this checklist exists to prevent.
- **Prefer repairing a horizon to spending a new one.** Before planning horizon N+1 to fix horizon N,
  ask whether REPLAN mode amends horizon N instead. A chain of horizons each fixing the last is not
  progress through a project, it is one unresolved problem being re-planned.

Governs the judgment calls the mechanical phase cap can't make on its own — how much to plan now versus
how much to leave for the next horizon.

- **A horizon is a small, reviewable slice — 3 to 5 phases — not "everything currently
  knowable."** The soft target is 3–5 kept phases (hard ceiling 7); prefer stopping at the first
  dependency-closed slice that delivers a coherent increment (satisfies at least one success criterion)
  over extending to the ceiling. Deferring the rest is not a failure — the Planning Brief plus the
  project memory files make the next horizon cheap to plan and *better* grounded than a frozen plan
  would be. A chain of five 4-phase horizons is the intended shape for a large project, not one
  7-phase horizon with 18 deferred entries.
- **Don't beat the phase cap by inflating phases.** If the phase count feels too small for the
  ambition, that is the signal to defer, not to bundle. A phase whose `expectedResult` enumerates 3+
  distinct artifacts (separate modules/types/files, or a port and its adapter together) is over one
  deliverable no matter what its `blastRadius` says, and gets split — pushing the remainder to the next
  horizon if needed.
- **Plan as far as is actually known, not as far as is imaginable.** A phase belongs in this horizon
  only if its `inputs`, `boundedContext`, and `expectedResult` can be stated with the same confidence as
  any other phase here. A phase that can only be described vaguely ("integrate with whatever the auth
  strategy turns out to be") is not a phase — it's a `decisionsNeeded` entry for the next horizon's
  brief, or a `research` entry, never a placeholder phase invented to make the roadmap look complete.
- **The roadmap is a hypothesis, not a contract, past this horizon.** Nothing later than the phases
  actually in this file is binding. `deferredFromPhases` entries and a Planning Brief's
  `recommendedNextHorizonScope` are both explicitly non-committal — the next horizon's Stage 3 is free to
  cut the remaining work differently once it has this horizon's actual discoveries and decisions, not
  just this horizon's guess about what would come next.
- **A binding decision belongs in `decisions.md`, not buried in a phase's rationale.** If this horizon
  settles something that constrains every future horizon (a chosen persistence strategy, a resolved
  `domain-shape-fit` classification, an authentication approach), that is worth a `decisions.md` line
  precisely because it must NOT be re-derived or second-guessed next time — see `modes/plan-output.md`.
  Conversely, don't write something to `decisions.md` that's actually still open; that just fossilizes an
  assumption as if it were settled.
- **A discovery is a fact, not a plan.** `discoveries.md` records what's actually true about the system
  ("the existing PaymentRepository has no idempotency key column"), never what should be done about it
  ("we should add an idempotency key column") — the "should" belongs in the next horizon's phases, judged
  fresh against whatever else has changed by then.
- **Don't let the brief substitute for the gate.** A Planning Brief reduces the *next* planner's
  uncertainty; it does not exempt the next horizon's roadmap from Stage 5's critic/healer gate. Every
  horizon is gated the same way regardless of how much preparation preceded it.
