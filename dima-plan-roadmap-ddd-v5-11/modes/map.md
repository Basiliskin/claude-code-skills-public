# MAP mode

Read-only. Produces **one priority-ordered view of a whole project** — every horizon already
completed, the one in flight, the one already briefed, and the work still believed to remain — in a
single `MAP.md`, ordered by what unblocks the most progress toward `vision.md`.

MAP answers "where are we, and what is the shortest ordered path from here to the goal?" It is the
view *above* the horizon layer. It plans nothing.

## What MAP is not

The v5 design deliberately refuses to plan far ahead: `plan-decompose.md`'s size-cut is safe *because* the
Planning Brief and project memory carry context forward "with better grounding than a frozen plan
would." MAP does not reverse that. It is a **view over memory**, regenerated on demand, never a new
source of truth — and its far tail is explicitly candidate-level, never phases.

Three hard rules follow, and none of them is negotiable:

1. **MAP writes Markdown only, never a `Roadmap` JSON, and never anything under `horizons/`.**
   The artifact must be impossible for EXECUTE to consume — a map that could be executed would
   bypass PLAN's entire quality gate.
2. **MAP never writes the project memory files.** `vision.md`, `state.md`, `decisions.md`,
   `discoveries.md`, `blockers.md` and `next-horizon-brief.md` are read-only here. MAP records no
   decision and opens no blocker; if the map surfaces one, say so in chat and point at PLAN.
3. **MAP.md is overwritten, never appended.** It always describes the project as of now. A stale map
   that disagrees with `state.md` is worse than no map, so it is derived fresh every run.

MAP also never renumbers horizons, never assigns a `horizon-NN` number to a candidate, and never
marks a phase or horizon `done` — status is read from the ledgers and `state.md`, never decided here.

## Input

`map <project-slug | any path under docs/roadmaps/<project-slug>/>`, plus **optional free text**
stating the goal or the lens to prioritize toward ("we need the import pipeline usable by Q3",
"prioritize whatever unblocks the mobile client"). In a follow-up conversation with no argument, use
the project whose memory or roadmap was most recently read in this conversation.

The free text **re-weights the ordering and can narrow the goal; it never overrides `vision.md`.**
If it conflicts with the vision, keep the vision, order to the user's stated goal anyway, and state
the conflict in one line in both the chat summary and the map's header. If it conflicts with a
binding `decisions.md` entry, the decision wins — surface the conflict, do not silently reverse it.

**A repeated conflict is a signal about the vision, not about the user.** Because the vision wins
here by design, a stale one quietly produces a confidently wrong ordering. If the user's stated goal
conflicts with `vision.md`, or the delivered horizons plainly do, order to the vision as above and
then add one line to the chat summary naming REVISE-VISION mode. MAP never revises it, and never
orders to a goal the vision doesn't state.

If the project directory doesn't exist, or has no `vision.md`, stop: there is no project to map, and
the user wants PLAN mode first. A project with exactly one planned horizon and nothing completed is
mappable but nearly empty — say so plainly rather than padding it.

## Orchestration rules for MAP mode

- **At most one Agent call** (Step 3, `general-purpose`, reasoning only). Steps 0–2 and 4 are
  mechanical orchestrator work with no LLM call. If Steps 0–2 find nothing deferred and no open
  blockers, **skip Step 3 entirely** — there is no speculative tail to order, and the map is just
  the factual tiers.
- Subagent call, JSON validation, single retry, and scratch-file handling follow **§ S3**.
- Readability follows **§ S4** and tone follows **§ Honesty**: confidence tiers are stated, never
  blurred.

## Step 0 — resolve the project and read memory

Resolve the project slug from the argument the way COMPRESS/VERIFY do (§ S1): the project directory
is two levels up from a `…/<project-slug>/horizons/…` path, or is `docs/roadmaps/<slug>/` directly.

Run **§ S1's compaction passes and its mandatory one-line `memory:` report**, then read — with one
deliberate deviation from § S1's bounded read, stated in that same line:

- `vision.md` — in full. This is the target the whole ordering points at.
- `decisions.md` — in full. Binding constraints on any candidate ordering.
- **`state.md` — in full, not the last 6 lines.** MAP is the one mode that needs the whole horizon
  history, and it stays cheap by construction: `state.md` is horizon-level only, two lines per
  horizon at ≤240 characters, and COMPRESS collapses archived horizons into a single digest line in
  the live file. Never read `archive/` to reconstruct more.
- `blockers.md` — every entry not suffixed `— resolved`, capped at 40.
- `discoveries.md` — **only** entries not marked `[landed]`, capped at 40. A landed discovery is
  already encoded in the repo and cannot constrain future ordering.
- `next-horizon-brief.md` — in full, if it exists.

## Step 1 — mechanical horizon inventory (no LLM)

Enumerate `horizons/horizon-*-roadmap.json`. For each, read the roadmap's `task` and `phases[].name`
and its `.status.json` ledger if present, and derive one row:

| Field | Source |
|---|---|
| `horizonNumber` | the filename's `NN` |
| `title` | the roadmap's `task`, trimmed to one line |
| `status` | **from the ledger and `state.md` only** — `completed` (a `state.md` `completed` line), `in-flight` (a ledger with any `done` / `awaiting-verification` / `blocked` row but no closure line), `planned` (a roadmap with no ledger, or an all-`not-started` ledger), `superseded` / `replanned` (a `state.md` line says so) |
| `phaseProgress` | counts from the ledger: `done` / `awaiting-verification` / `blocked` / `not-started` |
| `deferred` | that roadmap's `deferred[]` |

**Reconcile, and stop on contradiction.** If `state.md` says a horizon is `completed` but its ledger
has non-`done` rows, or a roadmap file exists with no `state.md` line at all, do not guess and do not
average the two — report the specific mismatch and ask the user to reconcile. § S2's stop conditions
apply for the same reason they do in EXECUTE: silently smoothing over a disagreement between the
ledger and the journal is how a map starts lying.

Then build the **carry-forward set**: every `deferred[]` entry from every horizon that no later
horizon's `task` or phase set actually delivered, plus every open `blockers.md` entry. This set is
the raw material for the speculative tail — and it is derived, not invented.

## Step 2 — establish the tiers (no LLM)

Sort what Step 1 produced into the four confidence tiers the map is built on:

| Tier | Content | Confidence |
|---|---|---|
| **Done** | horizons with a `completed` line | Fact — from ledgers and `state.md` |
| **In flight** | the horizon with a live ledger | Fact — from the ledger |
| **Next** | `next-horizon-brief.md`'s `recommendedNextHorizonScope` | Briefed — a scope hint, never phases |
| **Candidates** | the carry-forward set, plus the gap to `vision.md` | **Speculative — not yet planned** |

Tiers are structural, not cosmetic: the map renders them as separate sections with their confidence
stated in the section heading, so no reader mistakes a candidate for a commitment.

## Step 3 — order the candidate tail (one Agent call, `general-purpose`)

Skip entirely if the candidate tier is empty.

Use the **Horizon Map** prompt ([../prompts/horizon-map.md](../prompts/horizon-map.md)). Inject the vision, the user's
free-text goal if any, the carry-forward set, the open blockers, the unlanded discoveries, and
`decisions.md`. It reads the **Mapping checklist** section of `{{skillBaseDir}}/principles.md`
itself — do not paste it (§ S3).

Returns a `HorizonMap` (see [../schemas/execution.md](../schemas/execution.md)): `candidates[]`, each with a plain
`theme` name, `delivers`, `unblocks[]`, `blockedBy[]`, `rationale`, and `confidence`; plus
`orderingRationale` and `visionGap`.

**Ordering criterion — unblocks-the-most-first.** A candidate ranks above another when more of the
remaining carry-forward set depends on it. Ties break toward retiring an open blocker, then toward
the earliest observable capability. The subagent must state `unblocks[]` for every candidate, because
that list *is* the ordering's evidence — a candidate claiming high priority with an empty `unblocks[]`
and no blocker retired is unjustified, and the orchestrator demotes it rather than accepting it.

**Candidates are themes, not horizons.** No candidate gets a `horizon-NN` number, a phase list, a
file path, or a deliverable named to a precision the memory doesn't support. A candidate that arrives
with phases is over-planned: strip them to the theme and note it. Cap the tail at **7 candidates** —
past that the ordering is noise; fold the remainder into one "beyond current visibility" line.

Validate against [../schemas/execution.md](../schemas/execution.md); on malformed output retry once (§ S3), then proceed
with an empty candidate list and say so in the map rather than failing the whole run.

## Step 4 — assemble and write `MAP.md` (no LLM)

Write `docs/roadmaps/<project-slug>/MAP.md`, overwriting. Structure, in order:

1. **Header** — project name, the vision's objective in one sentence, the date, the ordering
   criterion used, and the user's goal text if one was supplied. Plus one line stating this is a
   regenerated view, not a plan, and that only the first two sections are fact.
2. **Where the project stands** — 2–3 plain sentences: horizons completed, what is in flight, what
   the remaining gap to the vision looks like. No skill vocabulary (§ S4).
3. **The ordered path** — one table, every tier in one list so the user sees a single ordered path,
   with a `Confidence` column making the tier explicit:

   | # | What | Delivers | Unblocks | Status / Confidence |
   |---|---|---|---|---|

   Done and in-flight horizons keep their real numbers; candidates are numbered continuing the
   sequence but rendered as `next`, `candidate` — **never** as `horizon-NN`.
4. **Done** — one line per completed horizon with its phase count. History, compact.
5. **Open questions blocking the path** — the open `blockers.md` entries, each tagged with which
   candidate it gates. This is what makes the map actionable rather than decorative.
6. **Beyond current visibility** — anything cut by the 7-candidate cap, plus one line noting the
   tail is re-derived on every run and gets sharper as horizons land.

Then delete the scratch directory (§ S3) and print a short chat summary: where things stand, the top
three of the ordered path, and the single next action (usually `PLAN` for the next horizon, or
`EXECUTE` if a horizon is in flight).

## What "done" looks like (MAP mode)

- `MAP.md` written, tiers visibly separated, every candidate carrying its `unblocks[]` evidence.
- No memory file, roadmap, or ledger modified — verify this before reporting success.
- At most one Agent call was made, and zero if there was no tail to order.
- Any ledger/`state.md` contradiction was reported, not smoothed over.

## Tone

Say plainly which parts of the map are fact and which are guesses. A candidate ordering is a current
best reading of the carry-forward set, not a commitment — and the map is worth less than nothing if
it reads as more certain than the evidence behind it. If the vision gap is large and vague, say that
in one line rather than manufacturing a confident tail of themes to fill it.

---

**Schema note (v5.12):** the project-memory conventions this mode reads are in
[../schemas/execution.md](../schemas/execution.md); its own output shape (`HorizonCandidate / HorizonMap`) is in
[../schemas/planning.md](../schemas/planning.md). Read only those two sections — not the whole schema set.
