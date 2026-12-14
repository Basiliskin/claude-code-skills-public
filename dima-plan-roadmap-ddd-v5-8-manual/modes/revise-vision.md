# REVISE-VISION mode

Loaded from `SKILL.md`. Uses shared conventions from [../conventions.md](../conventions.md) — **§ S1** (project + memory), **§ S3** (subagent calls
+ scratch files), **§ S4** (readability), **§ Honesty**.

`vision.md` is written once, at horizon 1, and every later mode reads it as authoritative: PLAN treats
it as the long-term objective (`modes/plan.md`), MAP orders the whole candidate tail toward it and
keeps it over the user's own free text on conflict (`modes/map.md`), RETIRE decides what is stale
against it (`modes/retire.md`). That is the right default — a goal that drifts every horizon is not a
goal. But a project genuinely does outgrow its horizon-1 objective, and when that happens every mode
downstream is confidently ordering work toward a target the project abandoned. **This mode is the one
sanctioned way to change it.** It is deliberately narrow, requires explicit confirmation, preserves
what it replaces, and is bounded to **at most one Agent call**.

It revises *the stated goal*. It does not plan, execute, grade, retire, or touch a single horizon.

## Input

Skill args: `revise-vision`, then a project slug or any path under `docs/roadmaps/<project-slug>/`,
then optional free text on what changed.

- **The path may be omitted in a follow-up conversation** — if exactly one project's memory or roadmap
  has been read in this conversation, that is the target; say which one you resolved. If more than
  one, or none, ask.
- **The free text is optional.** When it's absent, the drift evidence assembled in Step 1 is the whole
  input, and the bar for revising on that evidence alone is higher (see Step 2). When it's present, it
  is the user's own statement of the new goal and is authoritative for *intent* — but it never
  substitutes for evidence that the project actually moved, and it is never silently merged into the
  file. Everything still goes through the confirmation in Step 3.

Resolve the project per **§ S1** and read its memory (bounded read + compaction, with the mandatory
one-line `memory:` report). Read `vision.md` in full — it is the thing under revision.

**If the project directory doesn't exist, or has no `vision.md`, stop.** There is no vision to
revise, and this mode never creates one. A first `vision.md` is PLAN's horizon-1 output and nothing
else's; say so and point at PLAN mode.

## Step 1 — assemble the drift evidence (mechanical, no LLM)

The question this mode answers is not "is the vision good?" but "has the project moved away from
it?", and that is answered from what the project has actually done. Gather, and state the size of
what you read:

- `vision.md` in full — the stated objective, success definition, and `domainShape` + reason.
- `state.md` — the **whole** horizon journal, not § S1's last-6 window. Drift is visible in the arc,
  and the arc is the point here. This is the one mode that reads it in full.
- `decisions.md` in full — a binding decision that contradicts the vision is the strongest single
  piece of evidence there is.
- `analysis.objective` and `analysis.successDefinition` from every
  `horizons/horizon-*-roadmap.json`, in horizon order. This is the project's real trajectory: what it
  actually set out to do, horizon by horizon.
- `blockers.md` open entries, and `MAP.md` if one exists — a map whose `visionGap` reads as
  unreachable or irrelevant is drift showing up in a mode that already noticed it.

Emit one line before Step 2: `evidence: <H> horizons, <s> state lines, <d> decisions, map:
found|none, user reason: given|none`.

## Step 2 — assess the drift (at most one Agent call, `general-purpose`)

Use the **Vision Drift** prompt ([../prompts/vision-drift.md](../prompts/vision-drift.md)), given the vision text, the
per-horizon objectives, `state.md`, `decisions.md`, and the user's free text. It returns a
`VisionRevision` (see [../schemas/execution.md](../schemas/execution.md)) with one of four verdicts:

| Verdict | Meaning | What happens |
|---|---|---|
| `consistent` | The horizons trace back to the stated objective. What looked like drift is normal narrowing within it. | Stop. Report that the vision holds, with the evidence. **Write nothing.** |
| `narrowed` | The project is pursuing a real subset of the vision and has visibly stopped pursuing the rest, with no intention to return | Offer the revision at Step 3 |
| `widened` | The project is delivering the vision *and* substantial work the vision never named | Offer the revision at Step 3 |
| `redirected` | The delivered horizons serve a different objective than the stated one | Offer the revision at Step 3 |

**Skip the Agent call entirely when the user's free text already states the new goal plainly and
Step 1's evidence visibly agrees with it.** The call exists to detect drift the user hasn't named,
not to re-derive a conclusion the user already handed you with evidence behind it. Say that you
skipped it and why.

**Every claimed drift must name its evidence** — the horizon number, the `state.md` line, or the
decision that shows it. A verdict with no grounding is rejected: send it back once with that
instruction, and if it comes back ungrounded again, treat the verdict as `consistent` and say the
assessment couldn't be grounded.

**`consistent` is the expected verdict, not the disappointing one.** Two or three horizons that
narrow onto one part of a broad objective are a project executing its vision, not abandoning it.
Revise when the vision has become *wrong*, not when it has become *broad*. With no user free text,
require drift visible across **at least two horizons** before returning anything but `consistent` —
a single divergent horizon is a horizon, not a new direction.

**A `domainShape` change is called out separately, never folded in silently.** `domainShape` decides
whether later PLAN runs cut phases along bounded contexts or stay lightweight (`principles.md`), so
changing it changes how every future horizon is planned. If the assessment proposes one, report it as
its own line in Step 3's confirmation with that consequence stated plainly.

## Step 3 — confirm, then apply

**Never write without explicit confirmation.** Show the user, in plain language (§ S4): the current
objective, the proposed one, the verdict, the two or three strongest pieces of evidence with their
horizon numbers, and — if it changes — the `domainShape` line and what it means for future planning.
Then ask once, `AskUserQuestion`, with `revise` / `keep the current vision` / `revise but let me
reword it` as the options. Anything but a clear yes means write nothing.

On confirmation:

1. **Preserve what you replace.** Copy the current `vision.md` to `vision.rev<n>.md`, where `<n>` is
   the number of `vision.rev*.md` files already present (so the horizon-1 original is always
   `vision.rev0.md`). Never overwrite an existing `.rev` file, and never delete one.
2. **Write the new `vision.md`** in the same shape `schemas/execution.md` ("Project memory files") defines — objective, success
   definition, `domainShape` + reason — and nothing more. It stays one short static block; a vision
   that accretes a revision history in its own body has become `state.md`. Add exactly one trailing
   line: `revised <ISO date> — horizon <N> — <one-line reason>; previous at vision.rev<n>.md`.
3. **Carry forward what still holds.** A revision is not a rewrite from scratch: keep the wording of
   every part of the objective the drift assessment didn't find fault with. Changing untouched
   sentences makes the diff unreadable and hides what actually moved.

## Step 4 — record and report

- One line to `state.md`: `<date> | horizon <N> | vision-revised | <verdict>: <one-line reason>`,
  where `<N>` is the count of planned horizons at the time of the revision. This is the only mode
  that writes a `vision-revised` line.
- One line to `decisions.md` **only if** the revision settles a binding choice that must not be
  re-opened (a dropped goal, a chosen direction). A revision that merely restates the objective is
  not a decision.
- Mark any `blockers.md` entry the revision answers resolved in place, per § S1. Never delete a line.
- Report plainly: what changed, the evidence behind it, where the previous version is, and what to
  run next. When later horizons were planned against the old objective, say so explicitly and name
  them — this mode does not fix them, and the user needs to know a REPLAN or a RETIRE may be due.

## What REVISE-VISION must not do

- **Create a `vision.md`.** That is PLAN's horizon-1 output, once, and this mode stops without one.
- **Write without confirmation**, or treat the user's free text as confirmation. Free text says what
  they think changed; the confirmation says to write it.
- **Delete or overwrite a `vision.rev<n>.md`.** The chain of what the project used to be for is the
  reason this mode is safe to run.
- **Touch anything under `horizons/`**, any roadmap, any ledger, any grade, or `next-horizon-brief.md`.
  A revised vision does not retroactively invalidate a planned horizon — that judgment is REPLAN's
  (`escalate`) or RETIRE's, and it is a separate, user-run act.
- **Retire, plan, or execute.** If the revision means a planned horizon is now pointless, say which
  one and point at RETIRE mode. Do not act on it here.
- **Run more than one Agent call**, or widen Step 1's read into a repo Discovery. Drift is visible in
  the project's own memory; if it genuinely isn't, the honest answer is that the evidence doesn't
  support a revision.
- **Revise to match a task the user just typed.** A new task is an input to the *next horizon*, not
  evidence that the goal moved. Requiring drift across two horizons exists precisely to stop the
  vision from being rewritten into whatever was asked for most recently.

---

**Schema note (v5.12):** the project-memory conventions this mode reads are in
[../schemas/execution.md](../schemas/execution.md); its own output shape (`VisionRevision`) is in
[../schemas/planning.md](../schemas/planning.md). Read only those two sections — not the whole schema set.
