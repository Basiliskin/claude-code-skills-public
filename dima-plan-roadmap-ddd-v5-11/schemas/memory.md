# Project memory files (orchestrator-only convention)

Not subagent-returned shapes — five small, append-only Markdown files under
`docs/roadmaps/<project-slug>/` that persist across every horizon of one project, read by every
continuation PLAN run's Step -1 and written by both PLAN output and EXECUTE mode's Stage 6. Kept
deliberately small: each is a flat list of short entries, not prose history, so reading all five in full
is always cheap regardless of how many horizons a project has run.

**Bounded, compacted, and read in slices — not read whole.** The v5 claim that "reading all
five is cheap" held for three horizons and failed by ten: in the audited project the five files reached
~150 KB, of which `state.md` alone was 37 KB across 38 lines (average 974 characters per "one-line"
entry, longest 4259). Three rules now hold the property the design depends on:

1. **240 characters is a hard cap per entry, enforced on write, across all four files** — `state.md`,
   `discoveries.md`, `blockers.md`, and `decisions.md` alike. The cap includes the
   ` — see horizon-<NN> roadmap.md` pointer: reserve its length, cut back to the last whitespace, then
   append it. Truncating to 240 and appending afterwards (v5.6's arithmetic) produces over-cap lines
   whose own pointer is clipped mid-word, destroying the way back to the detail it just removed. A line
   already ending in a pointer has been truncated once and is never truncated again.
1b. **Appends are deduplicated.** Before appending, drop the entry if a byte-identical one
   (ignoring its date field) already exists in the file. Memory writes were not idempotent in v5.6 and
   an audited `state.md` carried the same `horizon 8 | planned` line twice.
2. **`state.md` is horizon-level only.** Two lines per horizon (`planned`, `completed`), plus at most
   one `replanned` line per REPLAN run. Per-phase progress lives in the `ExecutionLedger`, which is
   structured, queryable, and already holds it. EXECUTE mode may not append a per-phase line.
3. **Reads are sliced and entries age out.** See `conventions.md` § S1's bounded-read and compaction rules:
   `discoveries.md` entries whose fact has landed in the repo are marked `[landed]` and skipped;
   anything past 400 lines is archived under `archive/` and never read again. Nothing is ever deleted.

**COMPRESS mode** applies these same rules on demand against a size target (`--by <pct>` /
`--to <pct>`), then, if still short, archives whole horizons older than a shrinking retention window
(never narrower than the last 2) and collapses each archived horizon's `state.md` lines into one
digest line. It never archives `decisions.md` entries or recent horizons to hit a number, makes no
Agent call, and writes cut lines to `docs/roadmaps/<project-slug>/archive/` (e.g.
`state-through-horizon-<NN>.md`, `discoveries-landed.md`, `blockers-resolved.md`). No stage but RETRO reads
`archive/`. See `modes/compress.md`.

**One-line rule, enforced mechanically on append.** Every entry in `state.md`, `decisions.md`,
`discoveries.md`, and `blockers.md` is a single line — one sentence, roughly ≤240 characters, no
internal newlines. Before appending, if the entry would exceed that, move the detail into the current
horizon's own roadmap `.md` twin (which is already horizon-scoped and on disk) and leave only a
one-sentence pointer in the memory file (`… — see horizon-<NN> roadmap.md`). A memory file whose
entries have grown into paragraphs defeats the "reading all five is cheap" property that the whole
continuation-horizon design depends on.

```
docs/roadmaps/<project-slug>/
  vision.md                 # written at horizon 1 — stable long-term goal; changed only by REVISE-VISION
  vision.rev0.md             # previous vision text, kept whenever REVISE-VISION replaces it (rev0 = the horizon-1 original)
  state.md                  # append-only journal: one line per horizon-level event
  decisions.md               # append-only: binding architectural choices, never re-litigated
  discoveries.md             # append-only: grounded facts learned during discovery/execution
  blockers.md                 # open questions; entries marked resolved in place, never deleted
  next-horizon-brief.md      # overwritten each horizon — Stage 3.5's PlanningBrief, if it ran
  horizons/
    horizon-01-<slug>-roadmap.json
    horizon-01-<slug>-roadmap.md
    horizon-01-<slug>-roadmap.status.json
    horizon-02-<slug>-roadmap.json
    ...
```

**`vision.md`** — one short block: objective, success definition, `domainShape` + reason, written from
Stage 1's horizon-1 output. Not a list — this file describes one stable thing and stays short by
staying static. A project can outgrow it; when it does, **REVISE-VISION mode** is the only thing that
rewrites it, and it keeps the replaced text as `vision.rev<n>.md` (`vision.rev0.md` is always the
horizon-1 original) plus one trailing `revised <date> — …` line in the new file. The `.rev` files are
an audit trail, not memory: no mode reads them, and none is ever deleted or overwritten.

**`state.md`** — one line per entry, newest last, horizon-level events only:
`- <ISO date> | horizon <N> | <planned|completed|replanned|superseded|vision-revised> | <one-line detail, ≤240 chars>`

 `executing` is no longer a valid value — a horizon in progress is described by its ledger,
not by a journal line. A line naming a phase (`horizon 4 phase 1 | done | …`) is invalid regardless of
its status value; that belongs in the `PhaseExecutionStatus` row.

**`decisions.md`** — one line per entry, newest last:
`- <ISO date> | horizon <N> | <decision, stated as a rule> — because <one-line rationale>`

**`discoveries.md`** — one line per entry, newest last:
`- <ISO date> | horizon <N> | <area> | <finding, stated as fact> [<file path>] → <implication>`
 a compacted entry carries a leading `[landed]` marker once its implication is encoded in the
repo: `- [landed] <ISO date> | horizon <N> | …`. Marked entries stay in the file and are skipped by
Step -1's bounded read.

**`blockers.md`** — one line per entry, newest last; resolved entries stay in the file with a suffix:
`- <ISO date> | horizon <N> | <open question>`
`- <ISO date> | horizon <N> | <open question> — resolved by decision <ISO date>`

### When each file is written (mechanical, no LLM)

Both PLAN output (after the gate passes, before the chat summary) and EXECUTE mode's Stage 6 append per
this table. `modes/plan-output.md` and `modes/execute.md`'s Stage 6 defer to it rather than restating it.
 VERIFY mode's Stage V is the mode that reaches horizon closure and the double-override
`decisions.md` write, since that is where phases reach `done`; a default `execute` runs Stage V
inline, so those same writes happen in the EXECUTE turn.

| File | Written by | Trigger | Entry |
|---|---|---|---|
| `vision.md` | PLAN | Horizon 1 only — created once. Later horizons read it, and **never** write it: PLAN's Step -1 reports `vision: consistent \| drifted` and keeps planning either way | Stage 1's `objective`, `successDefinition`, `domainShape` + reason |
| `vision.md` + `vision.rev<n>.md` | REVISE-VISION | The one mode that may change the stated goal — on a grounded drift verdict the user has explicitly confirmed | The revised block in the same shape, plus one trailing `revised <date> — horizon <N> — <reason>; previous at vision.rev<n>.md` line; the replaced text copied to `vision.rev<n>.md` |
| `state.md`, `decisions.md`, `discoveries.md`, `blockers.md` | PLAN | Horizon 1 only — created as empty append-only logs with just their header line | — |
| `state.md` | PLAN | Every horizon, after the gate | one line: date, horizon N, `planned`, phase count, gate verdict |
| `state.md` | VERIFY (or EXECUTE running Stage V inline) | On horizon closure (every phase in the roadmap `done`) — and at no other time; never per phase | one line: date, horizon N, `completed`, phase count, + amendment/override counts if non-zero |
| `state.md` | REPLAN | Once per REPLAN run | one line: date, horizon N, `replanned`, verdict + one-line reason |
| `state.md` | REVISE-VISION | Once per confirmed vision revision — never on a `consistent` verdict | one line: date, horizon N, `vision-revised`, verdict + one-line reason |
| `state.md` | PLAN | When the user supersedes a stalled or never-executed horizon at Step -1 | one line: date, horizon N, `superseded`, by horizon N+1 + reason |
| `discoveries.md` | REPLAN | Per grounded fact from the narrow discovery | one line each |
| `decisions.md` | VERIFY (or EXECUTE running Stage V inline) | When the same rubric `dimensionId` has been user-overridden twice in one project | one line: the corrected bar, stated as a binding rule |
| `decisions.md` | PLAN | Every horizon, if Stage 1/Stage 5 surfaced a binding architectural choice (resolved `domain-shape-fit`, a user-resolved acceptance-criteria conflict, a chosen persistence/auth strategy) | one line per choice, stated as a rule + one-line rationale. Do not record something still open. |
| `discoveries.md` | PLAN | Every horizon Stage 1.5 ran | one line per `DiscoveryFinding` |
| `discoveries.md` | EXECUTE | Immediately when implementing a phase reveals a grounded fact that changes how a later phase/horizon should be planned — not deferred to a phase summary | one line: fact stated as fact, never as a plan (see the Horizon-sizing checklist in principles.md) |
| `blockers.md` | PLAN | Every horizon Stage 3.5 ran — append its `PlanningBrief.unknowns[]` | one line per unknown |
| `blockers.md` | EXECUTE / VERIFY | On a `REPLAN_REQUIRED` stop — append the resulting open question | one line |
| `blockers.md` | PLAN | When a decision just recorded resolves an existing open question | mark that specific entry resolved in place (suffix `— resolved by decision <date>`); never delete the line |
| `decisions.md` | PLAN (Stage 3.4), PLAN `--like`, REPLAN, VERIFY / EXECUTE Stage V | When the user overrules a candid **Rethink** ("go ahead as planned" / "keep it as it is") | one line: `<date> \| horizon <N> \| rethink-overruled: <what it objected to> — <user's reason>` (RETRO counts these) |
| `docs/roadmaps/LESSONS.md` (repo-wide, not per project) | any mode named in `candid.md` § Lessons file | Only after the user answers "Add this lesson" — never on the orchestrator's own judgment | one line `- L<n> \| <date> \| <rule> \| source: …`; at most 30 lines; created on its first accepted line |

A roadmap file not created under this layout (a bare hand-authored roadmap, or one carried over from a
v3/v4 run before this convention existed) has no project directory and no memory files — PLAN and
EXECUTE mode both treat that as "no project," not an error; the memory layer is additive on top of the
mode dispatch and pipeline stages that already worked without it.
