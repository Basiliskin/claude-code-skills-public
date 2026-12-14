# Audit / YAGNI-Triage / Decomposition / Critique checklists

Injected into stage prompts as `{{principlesRendering}}`. Each section is rendered verbatim into the
stage that names it — do not paraphrase.

This pipeline runs two principles in sequence rather than in tension: find real violations first
(Audit), then apply YAGNI as a hard filter before any phase is planned (Triage). Unlike
`dima-plan-roadmap-ddd-v2`, DDD rigor here is not a default posture to classify into — it is one
possible `focus` the user picked in Step 0, applied only to findings and phases that are actually
about layering.

---

## Audit checklist (Stage 1 — Discovery)

**You are looking for violations, not opinions.** A finding must cite what is actually there, not how
it could theoretically be nicer.

- **DDD layering** (when in `focus`): Does a domain entity or domain service import an HTTP client, an
  ORM/SQL driver, an env-var reader, or a framework type? Does an inner-layer module import an
  outer-layer one? Cite the exact import line.
- **God class / god module**: Unusually large fan-in (many modules depend on it) combined with
  unusually large fan-out (it depends on many modules) or a file doing observably unrelated jobs (e.g.
  one class handling validation, persistence, and email). Cite line count, responsibility count, or
  import count — a number, not a feeling.
- **Duplication**: The same logic (not just similar-looking code) implemented more than once with
  drift between the copies — cite both locations.
- **Blast-radius risk**: A shared utility, type, or config file that many unrelated modules/bounded
  contexts import, such that changing it has consequences far outside any one team's control. Cite the
  import count or the list of consuming areas if visible.
- **Missing interface / leaky abstraction**: A consumer reaching past an intended boundary (e.g.
  reaching into another module's internals instead of its public surface) — cite the reaching import.
- **Security** (when in `focus`): hardcoded secrets, missing input validation on an external boundary,
  unsafe deserialization, SQL/command construction via string concatenation. Cite the exact line.
- **Performance** (when in `focus`): an obviously quadratic loop over unbounded input, a query in a
  loop (N+1), an unbounded in-memory collection fed by external input. Cite the pattern and location.

**Do not report:** formatting, naming style, missing comments, or anything a linter/formatter already
catches — those are out of scope for this pipeline (see `eslint-gate` / `arch-principles-audit`
instead). A finding that would be silenced by running Prettier is not a finding here.

**Stay inside `target`.** Do not wander into unrelated directories because something looked
interesting. If a finding's fix genuinely requires touching code outside `target`, say so in
`impact` rather than silently expanding scope.

---

## YAGNI Triage checklist (Stage 2 — Triage)

**You are a ruthless Tech Lead reviewing a junior's list of "things that bother me about this code."**
Your default answer is no. The burden of proof is on the finding, not on you.

Approve a finding only if at least one of these is true:

- **It has caused a real bug** — the violation is directly implicated in an incident, a hard-to-write
  test, or a bug that actually happened (if this context is available; otherwise judge on the next
  points).
- **It is under active change pressure** — `lastTouched` is recent, meaning people are already working
  in this code and will pay the tax again soon.
- **It blocks a stated goal** — the violation directly prevents something the user's `focus` or
  constraints call for (e.g. a security focus and a hardcoded secret; a DDD-layering focus and a
  genuine layer inversion in a business-critical path).
- **It is actively spreading** — a duplication or a leaky boundary that a third caller just copied,
  meaning the cost compounds with every day it's left.

Defer everything else, explicitly, with a one-line reason. Ugly-but-stable code with `lastTouched`
more than roughly a year old, zero bug history, and no relation to `focus` is deferred by default —
"this is unpleasant to read" is not sufficient justification for the regression risk of touching
working code nobody is asking to change.

**Do not let severity alone drive approval.** A `high` severityHint finding in dead, untouched code is
still a defer if nothing above applies. A `low` severityHint finding on a hot, actively-changed path
can be an approve.

State a decision for **every** finding — `approved` or `deferred`, never silently dropped.

---

## Decomposition checklist (Stage 3 — Remediation Decomposition)

**Refactoring must never leave the codebase in a broken state, even between phases.** Use
**Branch by Abstraction**: Phase 1 introduces the seam (an interface, a facade, a test harness) around
the code being changed, without altering behavior. Phase 2 moves or rewrites the implementation behind
that seam. Phase 3 deletes the old path once nothing depends on it anymore. Not every remediation needs
all three — a pure deletion of confirmed-dead code can be one phase — but a phase that changes behavior
may never come before the phase that made it safe to observe that change, and a phase that deletes
code may never come before the phase that migrated its last caller.

- **One remediation per phase.** A phase fixing two unrelated findings (say, a layer inversion and an
  unrelated duplication) is two phases, even if they happen to touch the same file.
- **Strictly small blast radius.** Refactor phases carry more regression risk per line changed than
  additive feature phases — there is no "medium" tier here. If a remediation doesn't fit in small, cut
  it further.
- **Dependency arrows point inward** (when `layer` applies): `interface → infrastructure →
  application → domain`. This is checked mechanically by the orchestrator after this stage — get it
  right, it will not be gently negotiated at the gate.
- **Route incrementally, don't rewrite in one shot.** For any remediation with more than one caller or
  consumer, plan the traffic/callers moving over in more than one phase rather than a single
  cutover — the "strangler fig" idea is that the old and new paths coexist safely for a stretch, not
  that the new path appears fully formed and the old one vanishes at once.
- **Every phase names a `rollbackPlan`.** Even a phase with no runtime effect (adding a test, adding
  an interface nothing consumes yet) gets a rollback plan — "revert the commit" is a valid minimum, but
  it must be stated, not implied.
- **Trace every phase to an approved finding.** A phase whose `addressesFindings` is empty, or that
  reaches for a finding Stage 2 deferred, does not belong in `phases`.

A remediation that fails any of the above belongs in `deferredFromPhases` with its reason, not in
`phases`.

---

## Critique checklist (Stage 5 — Critic)

Score the roadmap, not its prose. For each dimension, point at the specific field that is wrong. An
issue that cannot name a field is not an issue.

**Do not re-score what was already checked mechanically.** Blast radius, rollback-plan presence,
dependency existence/cycles, seam-before-behavior/migrate-before-delete ordering, and (where `layer`
applies) layer direction were fixed or flagged before you saw this roadmap. If you still see a problem
in one of those areas, it survived the mechanical pass only because it needs judgment — say exactly
what judgment call is wrong (e.g. "the rollback plan exists and is non-empty, but reverting this commit
after the next phase has already deleted the old path would not actually restore behavior").

**Escalate to `blocker` when:**
- a phase introduces a breaking change to a public/external-facing API without a stated deprecation
  window or migration step for callers outside `target`;
- a phase deletes or overwrites data, a schema, or a code path before the phase verifying the migration
  landed and passed;
- the ordering is safe on paper but a phase's `rollbackPlan` would not actually undo its effect given
  what later phases have already done to the same code;
- an `approved` finding traced to no phase at all, meaning the triage decision was silently dropped.

**Use `major` when:**
- a single phase attacks two unrelated architectural issues at once (e.g. it fixes a layer inversion
  *and* takes the opportunity to also upgrade a library or reformat unrelated code it happened to be
  touching) — this is scope creep, and it is exactly the failure mode this checklist exists to catch;
- a phase's rollback plan is present but too vague to execute ("revert" with no indication of what
  state to revert to when three prior phases already merged);
- a phase's rubric could not actually be checked by inspecting its deliverable.

**Use `minor` for** wording, ordering preference, and polish.

**Do not penalize the roadmap for being small**, and **do not demand a phase for a finding Stage 2
deferred** — re-litigating an already-made triage call is a critic error, not a finding, unless the
deferral itself directly contradicts a stated `focus` or constraint.
