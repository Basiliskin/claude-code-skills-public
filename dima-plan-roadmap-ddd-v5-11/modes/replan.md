# REPLAN mode

Loaded from `SKILL.md`. Uses shared conventions from [../conventions.md](../conventions.md) — **§ S1** (project + memory), **§ S2** (roadmap +
ledger resolve/reconcile, amendment rules), **§ S3** (subagent calls + scratch files), **§ Honesty**.

The follow-up conversation after an EXECUTE run discovered the plan was wrong. It repairs **the
current horizon in place** — amending phase contracts, replacing or adding a phase, or cutting one —
and only escalates to a fresh PLAN run when the horizon's *objective* itself no longer holds. PLAN
mode is priced for planning a horizon; repairing one should be priced like a repair. **REPLAN is
bounded to at most three Agent calls.**

## Input

Skill args: `replan`, then a roadmap JSON path, then free text on what turned out to be wrong.

- **The path may be omitted in a follow-up conversation** — this mode exists for the turn right after
  an EXECUTE or VERIFY run reported `REPLAN_REQUIRED` or a contract-level `blocked` phase. A phase
  VERIFY blocked purely on a *failing grade* or `GRADER_UNAVAILABLE` is not a REPLAN case — that is
  fix-the-code, `verify --retry`, or a user override. REPLAN is for a wrong plan, not a
  not-yet-passing implementation. If exactly one roadmap has been read or executed in this
  conversation, that is the target; say which one you resolved. If more than one, or none, ask for
  the path.
- **The free text is optional too.** When it's absent, the trigger is the ledger: the `blockedReason`
  of the blocked phase (especially a `REPLAN_REQUIRED: ` prefix), plus any `discoveries.md` entries
  written during the failed attempt. Say which of these you're treating as the reason.

**A horizon that was planned but never executed is a valid REPLAN target.** When the roadmap has no
ledger, or a ledger with nothing `done`:
- Create the ledger if absent (all rows `not-started`), per § S2 step 2.
- Step 1's narrow discovery widens to the phases' `filesAffected` as a whole, since there is no
  failure site to narrow to. It is still one call, and still far cheaper than a fresh horizon.
- The reason to replan is then "the plan aged" rather than "the plan broke" — the user's free text,
  or what has changed in the repo since it was written. `revise-phases` is the expected verdict;
  `escalate` still means the objective itself no longer holds.

Read and schema-validate the roadmap and its ledger per **§ S2** (steps 1–4), including the
reconciliation stop conditions — a REPLAN on top of a ledger that disagrees with the repo would be
planning against fiction. Detect the project directory and read its memory per **§ S1**.

## Step 1 — establish what is actually true (one Agent call, `Explore`)

A **narrow** Discovery: not the whole repo, only the ground the failure touched — the files in the
blocked phase's `filesAffected`, the actual output of its `dependsOn` phases, and whatever the
`blockedReason` names. Reuse the **Discovery** prompt ([../prompts/discovery.md](../prompts/discovery.md)) with the
scope narrowed to those paths. Returns `{ discoveryFindings }`, the same shape PLAN Stage 1.5
returns.

Skip this call only when the user's own free text already states the ground truth as a checked fact
(e.g. they ran the command and pasted the output). Assumption is what got the plan here; do not add
more of it.

## Step 2 — decide the repair scope (one Agent call, `general-purpose`)

The **Replan Delta** prompt ([../prompts/replan-delta.md](../prompts/replan-delta.md)), given the skill base directory, the roadmap file path, the
ledger's current state, the narrow discovery findings, the user's free text, and `decisions.md`. It
returns a `ReplanDelta` (see [../schemas/execution.md](../schemas/execution.md)) — one of three verdicts:

| Verdict | Meaning | What happens |
|---|---|---|
| `amend` | One or more `not-started` / `blocked` phases have wrong contracts; the objective, phase set, and dependencies stand | Apply the amendments (below), no gate, no Stage 4 |
| `revise-phases` | The remaining phase set is wrong — a phase must be added, replaced, split, or dropped — but the horizon objective stands | Apply the phase edits, run Stage 4 for **only** new or materially changed phases, then one critic pass over the revised roadmap |
| `escalate` | The horizon's objective or `successDefinition` is itself invalidated | Stop. Do not edit anything. Report that a fresh PLAN run is needed and why, in one paragraph |

The delta must name, for every change, the discovery finding or ledger fact that justifies it. A
change with no grounding is rejected — send the delta back once with that instruction, then take the
grounded subset and report the rest as unresolved.

**Candid review of the change (v5.21).** Unless the verdict is `escalate`, the delta carries a
`candidReview` of the changed phases only (`candid.md`; a missing one is a malformed delta — send it
back once). Show it in plain words: verdict, biggest worry, size checks. A `go` with an `ok: false`
size check is a `rethink`. **On Rethink, ask before Step 3** — one `AskUserQuestion`: "Repair along
the simpler path (Recommended)" (send the delta back once with `simplerPath` as a constraint; this
uses the same one send-back), "Apply the repair as proposed" (ask the reason; append
`rethink-overruled:` to `decisions.md`), or "Stop — this needs a fresh PLAN run". After a repair
along the simpler path, offer one `LESSONS.md` line (`candid.md` § Lessons file).

**`escalate` is the rare verdict, not the safe default.** A phase that was harder than expected, a
dependency that emits a different shape, a missing helper — these are `amend`. Escalation means the
thing this horizon set out to achieve turned out not to be achievable or not to be the right goal.

## Step 3 — apply it

**Phases already `done` are frozen.** REPLAN never rewrites a completed phase's contract or its
grade; if a done phase's output is genuinely wrong, that is new work for a later phase or a later
horizon, not a retroactive edit.

- **`amend`:** write one `PhaseAmendment` per changed phase into the ledger per the **§ S2 amendment
  rules** — same non-amendable fields (`goal`, `boundedContext`, `layer`, `dependsOn`, `rubric`),
  same budget of 3 per horizon, counted across EXECUTE and REPLAN together. A blocked phase whose
  contract was amended returns to `not-started` with its `attempts` history preserved in `notes`,
  and any open `PhaseFailure` on that row gets `resolvedBy: "amendment"` plus a one-line
  `resolution`; its `failures` array is otherwise left intact.
- **`revise-phases`:** this is the one case where the roadmap JSON *is* rewritten. Write the revised
  roadmap to the **same** horizon file with `revision: <n+1>` and `revisionReason` set (see
  [../schemas/execution.md](../schemas/execution.md)), keeping the previous content at
  `horizons/horizon-<NN>-<slug>-roadmap.rev<n>.json` so nothing is lost. Run Stage 4 (the **Invent
  Rubrics** prompt) **once**, over exactly the new or materially changed phases — an untouched phase
  keeps the rubric it already had, and is not sent. One call covers however many phases the delta
  touched; never one call per phase. Then run the Stage 5 critic (the **Roadmap Critic** prompt) **once** (no verify, no
  healer, no iterations) over the revised roadmap: its job is to catch a decomposition the delta
  broke, not to re-litigate a plan that already passed the gate. A blocker from that pass converts
  the verdict to `escalate`. Reconcile the ledger to the revised phase set: added phases get
  `not-started` rows, dropped phases' rows are retained with `status: "dropped"` and the revision
  reason, never deleted. A surviving phase's `failures` history carries over unchanged, with any
  open entry marked `resolvedBy: "replan"`.
- Both: apply the mechanical checks that apply — dependency existence and cycles, layer direction
  for `business` shape, the oversize-phase check, the plain-name check, and the
  bookkeeping-is-never-a-phase check (all defined in `modes/plan-decompose.md`) — to any phase that changed.

## Step 4 — record and report

- One line to `discoveries.md` per new grounded fact from Step 1 (240-character limit).
- One line to `state.md`: `<date> | horizon <N> | replanned | <verdict>, <n> phases amended/revised —
  <one-line reason>`. This is the one non-closure `state.md` line any mode may write, and it is one
  line, not one per phase.
- If Step 2 surfaced a choice that must not be re-opened later (the corrected contract, the rejected
  approach), one line to `decisions.md`.
- Mark the resolved entry in `blockers.md` rather than appending a new one, when the replan answered
  an existing open question.
- Report to the user, plainly: the verdict, what changed and why, which phase is now next, and the
  exact command to resume — `/dima-plan-roadmap-ddd-v5-11 execute <roadmap-file>`. On `escalate`,
  report instead what a fresh PLAN run should be told, in one paragraph the user can paste.

## What REPLAN must not do

- Implement anything. REPLAN edits plans and ledgers; EXECUTE writes code. A replan that "just fixes
  it while we're here" has removed the review point the phase budget exists to create.
- Rewrite a `done` phase, its grade, or its rubric.
- Loosen a rubric or a `minScore` so a blocked phase passes. That is an override (VERIFY step 7b),
  requires the user, and is recorded as one.
- Run more than three Agent calls, or re-run the full PLAN pipeline under another name. If the repair
  genuinely needs the full pipeline, the verdict was `escalate` — say so and stop.
- Chain into another REPLAN without progress in between. A second REPLAN on the same horizon is fine
  when a phase actually completed since the first one — that is the loop working. Two in a row with
  no phase completing between them means the diagnosis is wrong: escalate instead. State which case
  you are in, with the phase id that completed, before running a second REPLAN on one horizon.
