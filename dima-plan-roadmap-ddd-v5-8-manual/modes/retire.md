# RETIRE mode

Retires old horizons that were planned but never finished and are no longer worth finishing — the
stale plans that accumulate when a project changes direction. It clears them out of the live project
so PLAN's stalled-horizon check, MAP's carry-forward set, and the user's own reading of the project
stop tripping over plans nobody intends to execute.

**"Retire" means archived and recorded, never deleted.** Every retired horizon's files move to
`archive/`, its ledger rows are marked `superseded`, and `state.md` gains a line saying so. Nothing
is destroyed and every retirement is reversible by moving the files back. This is the same floor
COMPRESS holds ("nothing is ever deleted"), and for the same reason: a wrongly-retired horizon must
cost a `mv`, not a re-plan.

## Relationship to the supersede path that already exists

PLAN's Step -1 already handles **one** stalled horizon at planning time, and that remains the right
path when you are about to plan the next horizon. RETIRE is the standalone, possibly bulk version:
several stale horizons, cleaned up on purpose, without planning anything. It records retirement using
**exactly** PLAN Step -1's convention — same `state.md` line shape, same ledger treatment — so the two
paths produce identical history and nothing downstream needs to tell them apart.

RETIRE **never invents a new `state.md` status value.** `state.md` permits `planned`, `completed`,
`replanned`, `superseded` and nothing else; a retirement is recorded as `superseded`.

## Input

`retire <project-slug | any path under docs/roadmaps/<project-slug>/>`, optionally followed by
specific horizon numbers (`retire my-project 3 4`) and optional free text saying why they're stale
("we dropped the GraphQL direction"). With no horizon numbers, RETIRE proposes candidates and asks.

In a follow-up conversation with no argument, use the project most recently read in this conversation.

## Eligibility — mechanical, and not negotiable

A horizon may be retired **only** if its ledger contains **zero `done` phases**. That is the whole
test, and it is checked before anything else:

| Horizon state | Eligible? |
|---|---|
| No `.status.json` at all — planned, never executed | **Yes** |
| Ledger with every row `not-started` | **Yes** |
| Ledger with `blocked` and/or `not-started` rows, no `done` | **Yes** — but say plainly that a `blocked` horizon is REPLAN's case, and confirm the user means to abandon it rather than repair it |
| **Any** row `done` or `awaiting-verification` | **No** |
| Already `completed` or `superseded` in `state.md` | **No** — nothing to do |

**Why the `done` rule is absolute.** A `done` phase is a claim that real changes landed in the
repository, and its ledger row is the only structured record of what landed. Retiring that horizon
would archive the record while the code stays — leaving changes in the repo that no live horizon
explains. A partly-executed horizon whose remaining phases are stale is a **REPLAN** target
(`revise-phases`), never a RETIRE target. Say that and stop; do not offer to retire it anyway, and
do not offer to split it.

An `awaiting-verification` row is likewise ineligible: the work exists and is waiting on VERIFY. Point
at VERIFY.

## Orchestration rules for RETIRE mode

- **At most one Agent call** (Step 2, `general-purpose`, reasoning only), and **none at all** when
  the user named the horizon numbers explicitly — an explicit list is an instruction, not a question,
  so there is nothing to assess. Steps 0, 1, 3 and 4 are mechanical.
- RETIRE **never** runs Discovery and never reads the repository. Whether a plan is still wanted is
  a question about intent, answered from `vision.md`, `decisions.md`, and the user — not from code.
- Follows **§ S1** (project resolution, compaction), **§ S4** (readability), **§ Honesty**.

## Step 0 — resolve and inventory (no LLM)

Resolve the project directory as COMPRESS/MAP do (§ S1), run § S1's compaction with its mandatory
one-line `memory:` report, then read `vision.md`, `decisions.md` in full, `state.md` in full, and
open `blockers.md` entries.

Enumerate `horizons/horizon-*-roadmap.json` with their ledgers and classify each against the
eligibility table. Produce one line per horizon: number, title, status, phase counts, eligible or the
specific reason it isn't. **Never** retire the highest-numbered horizon or one currently in flight
without the user naming it explicitly — the newest plan is the most likely to still be wanted.

If nothing is eligible, say so in one line and stop. That is a clean result, not a failure.

## Step 2 — assess relevance (one Agent call, `general-purpose`, skippable)

Skip entirely when the user named horizon numbers.

Otherwise use the **Retirement Assessment** prompt ([../prompts/retirement-assessment.md](../prompts/retirement-assessment.md)), injecting
`vision.md`, `decisions.md`, the user's free-text reason if any, and — for each eligible horizon —
its number, task, phase names, and `deferred[]`. It returns a `RetirementAssessment` per horizon:
`recommendation` (`retire` | `keep` | `unclear`), `reason`, and `stillRelevant[]` naming anything in
the horizon worth carrying forward.

The assessment is **advisory input to a question, never a decision.** It ranks and explains; the user
retires. Validate against [../schemas/execution.md](../schemas/execution.md); on malformed output retry once (§ S3), then
proceed with every eligible horizon marked `unclear` and let the user decide unaided.

## Step 3 — confirm with the user (mandatory, always)

**Never retire anything without explicit confirmation in this run** — not on a `keep`/`retire`
recommendation, not on the user's earlier free text, not because a horizon is obviously ancient.
Archiving a plan someone still intended to execute silently destroys planning work, and the whole
point of `superseded` being a recorded act is that a human recorded it.

One `AskUserQuestion` round (§ S4). Name the horizons in plain language — their task text, not their
numbers alone — with what each would deliver and why it looks stale. If the candidates differ in
kind, offer them as separate questions rather than one all-or-nothing choice. Restate the resolved
list in one plain line before touching anything.

`--dry-run` in the args stops here: print exactly what would happen and change nothing.

## Step 4 — retire (mechanical, no LLM)

For each confirmed horizon, in ascending number order:

1. **Preserve what the horizon learned.** Its `discoveries.md` and `decisions.md` entries **stay
   exactly where they are, untouched.** A retired plan was the wrong plan; the facts discovered while
   writing it and the decisions bound during it are still true. Never retire a memory entry because
   the horizon that produced it is being retired — this is the single easiest way to make a project
   dumber, and it is forbidden.
2. **Carry forward its deferred work.** For every `deferred[]` entry in the retired roadmap that the
   user did not explicitly call stale, append one line to `blockers.md`:
   `- <ISO date> | horizon <N> | deferred work from retired horizon <N>: <entry>` (≤240 chars,
   deduped per § S1). **This is not optional.** Retired horizon files move to `archive/`, no stage
   reads `archive/`, and MAP builds its carry-forward set from live `deferred[]` — so without this
   step, retiring a horizon silently deletes work from the project's future. If the user did call a
   deferred entry stale, drop it and say which ones were dropped.
3. **Mark the ledger.** Set every non-`done` row's `status` to `superseded` with the reason in
   `notes`, creating the ledger first if there wasn't one — identical to PLAN Step -1's treatment.
4. **Record it.** Append one line to `state.md`:
   `- <ISO date> | horizon <N> | superseded | retired: <one-line reason>`. Where the user named a
   later horizon that replaces it, use PLAN Step -1's wording instead: `by horizon <M>: <reason>`.
5. **Archive the files.** Move `horizon-NN-*-roadmap.json`, its `.md` twin, its `.status.json`, and any
   `.status.last_good.json` into `docs/roadmaps/<project-slug>/archive/retired/`, preserving filenames. **Move, never delete
   and never rewrite** — the archived roadmap keeps its original content so a reversal is a `mv`.

**Numbering is never repaired.** Horizon numbers are historical identifiers, not an index. Retiring
horizon 3 of 5 leaves a gap, and the gap is correct — every `state.md` line, `discoveries.md` entry,
and archived file referring to "horizon 3" must keep meaning the same thing. Renumbering 4→3 and 5→4
would silently rewrite the meaning of history already recorded elsewhere. The next PLAN run still
numbers from the count of horizon files **including archived ones**, so a retired number is never
reused.

## What "done" looks like (RETIRE mode)

- Every retired horizon: archived, ledger `superseded`, one `state.md` line, deferred work carried to
  `blockers.md`.
- `vision.md`, `decisions.md`, `discoveries.md` unchanged — verify before reporting success.
- No horizon with a `done` or `awaiting-verification` phase was touched.
- No horizon numbers were changed.
- A report: what was retired and why, what was carried forward, what was dropped, and the one-line
  reversal instruction (`mv` the files back out of `archive/retired/`).

## What RETIRE must not do

- Retire a horizon with any `done` or `awaiting-verification` phase — REPLAN or VERIFY, always.
- Delete anything, or rewrite an archived roadmap's content.
- Retire memory entries, or edit `vision.md`.
- Renumber horizons or reuse a retired number.
- Act without an explicit confirmation in this run.
- Read the repository or run Discovery — relevance here is about intent, not code.
- Plan a replacement. If retiring leaves an obvious gap, say so and point at PLAN; do not fill it.

## Tone

Say plainly what is being walked away from — a retired horizon represents real planning effort, and
the report should let the user see what they gave up, not just a count. If a horizon looks stale but
the evidence is thin, say `unclear` and let the user decide rather than nudging toward a tidy project
directory. A tidy directory is not worth a plan someone still wanted.

---

**Schema note (v5.12):** the project-memory conventions this mode reads are in
[../schemas/execution.md](../schemas/execution.md); its own output shape (`RetirementAssessment`) is in
[../schemas/planning.md](../schemas/planning.md). Read only those two sections — not the whole schema set.
