# Shapes — the roadmap itself, the ledger, and project memory

Everything EXECUTE, VERIFY and REPLAN need, and nothing they don't. Split out of the single
`schemas.md` in v5.12: those three modes run once per phase, so every byte here is re-read once per
phase per mode, and the planning-only shapes they can never reach were about 18KB of that.

PLAN and REVIEW read **both** this file and [planning.md](planning.md) — this one holds the shapes
that end up inside the roadmap file, that one holds the stage envelopes that never leave a run.

## JSON shapes

The orchestrator validates every subagent response against the matching shape. All fields are
required unless marked optional. Fields marked are new or changed vs. `dima-plan-roadmap-ddd`.
Fields marked are new in that version's EXECUTE mode — the PLAN-mode shapes are **unchanged
from v2 and v3**, so a roadmap file written by v2, v3, or v4 is still a valid v5 EXECUTE-mode input.
 changed nothing about the shapes themselves — see "Scratch file naming" below for that
contract, which is about *where* a shape's JSON lives during a PLAN run, not what it contains.
likewise changes nothing about the `Roadmap`/`RoadmapPhase`/ledger shapes — one horizon's roadmap file is
byte-for-byte the same `Roadmap` shape v3/v4 wrote. What's new in v5 is the `PlanningBrief` shape (Stage
3.5's output) and the project-memory file conventions below, which live *alongside* roadmap files, not
inside them.

## Project memory files (orchestrator-only convention)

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
`state-through-horizon-<NN>.md`, `discoveries-landed.md`, `blockers-resolved.md`). No stage reads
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
this table. `modes/plan.md`'s PLAN-output and `modes/execute.md`'s Stage 6 defer to it rather than restating it.
 VERIFY mode's Stage V is the mode that reaches horizon closure and the double-override
`decisions.md` write, since that is where phases reach `done`.

| File | Written by | Trigger | Entry |
|---|---|---|---|
| `vision.md` | PLAN | Horizon 1 only — created once. Later horizons read it, and **never** write it: PLAN's Step -1 reports `vision: consistent \| drifted` and keeps planning either way | Stage 1's `objective`, `successDefinition`, `domainShape` + reason |
| `vision.md` + `vision.rev<n>.md` | REVISE-VISION | The one mode that may change the stated goal — on a grounded drift verdict the user has explicitly confirmed | The revised block in the same shape, plus one trailing `revised <date> — horizon <N> — <reason>; previous at vision.rev<n>.md` line; the replaced text copied to `vision.rev<n>.md` |
| `state.md`, `decisions.md`, `discoveries.md`, `blockers.md` | PLAN | Horizon 1 only — created as empty append-only logs with just their header line | — |
| `state.md` | PLAN | Every horizon, after the gate | one line: date, horizon N, `planned`, phase count, gate verdict |
| `state.md` | VERIFY | On horizon closure (every phase in the roadmap `done`) — and at no other time; never per phase | one line: date, horizon N, `completed`, phase count, + amendment/override counts if non-zero |
| `state.md` | REPLAN | Once per REPLAN run | one line: date, horizon N, `replanned`, verdict + one-line reason |
| `state.md` | REVISE-VISION | Once per confirmed vision revision — never on a `consistent` verdict | one line: date, horizon N, `vision-revised`, verdict + one-line reason |
| `state.md` | PLAN | When the user supersedes a stalled or never-executed horizon at Step -1 | one line: date, horizon N, `superseded`, by horizon N+1 + reason |
| `discoveries.md` | REPLAN | Per grounded fact from the narrow discovery | one line each |
| `decisions.md` | VERIFY | When the same rubric `dimensionId` has been user-overridden twice in one project | one line: the corrected bar, stated as a binding rule |
| `decisions.md` | PLAN | Every horizon, if Stage 1/Stage 5 surfaced a binding architectural choice (resolved `domain-shape-fit`, a user-resolved acceptance-criteria conflict, a chosen persistence/auth strategy) | one line per choice, stated as a rule + one-line rationale. Do not record something still open. |
| `discoveries.md` | PLAN | Every horizon Stage 1.5 ran | one line per `DiscoveryFinding` |
| `discoveries.md` | EXECUTE | Immediately when implementing a phase reveals a grounded fact that changes how a later phase/horizon should be planned — not deferred to a phase summary | one line: fact stated as fact, never as a plan (see the Horizon-sizing checklist in principles.md) |
| `blockers.md` | PLAN | Every horizon Stage 3.5 ran — append its `PlanningBrief.unknowns[]` | one line per unknown |
| `blockers.md` | EXECUTE / VERIFY | On a `REPLAN_REQUIRED` stop — append the resulting open question | one line |
| `blockers.md` | PLAN | When a decision just recorded resolves an existing open question | mark that specific entry resolved in place (suffix `— resolved by decision <date>`); never delete the line |

A roadmap file not created under this layout (a bare hand-authored roadmap, or one carried over from a
v3/v4 run before this convention existed) has no project directory and no memory files — PLAN and
EXECUTE mode both treat that as "no project," not an error; the memory layer is additive on top of the
mode dispatch and pipeline stages that already worked without it.

## LanguageTerm

```json
{
  "term": "string — a word the task's domain/subsystem actually uses",
  "meaning": "string — what it means in this task, one sentence"
}
```

## DiscoveryFinding

```json
{
  "area": "string — what part of the system this is about",
  "finding": "string — what is actually there, stated as fact not assumption",
  "filePath": "string (optional) — where this was observed",
  "implication": "string — how this should change the plan"
}
```

## TaskAnalysis (Stage 1 output)

```json
{
  "objective": "string — one sentence",
  "successDefinition": "string — measurable bar for done-and-correct",
  "assumptions": ["string"],
  "risks": ["string"],
  "outOfScope": ["string — what this roadmap does NOT cover + why"],
  "domainShape": "business | technical",
  "domainShapeReason": "string — one sentence",
  "ubiquitousLanguage": [LanguageTerm]
}
```

`outOfScope` — minimum 1 entry. `domainShape` + `domainShapeReason` — required.
`ubiquitousLanguage` — 3 to 8 terms for `business`, 2 to 8 for `technical`.

## MaterialResource

```json
{
  "name": "string",
  "kind": "document | dataset | api | credential | knowledge | tool",
  "whyNeeded": "string",
  "acquisitionNote": "string"
}
```

Stage 2 output envelope: `{ "requiredMaterials": [MaterialResource, ...] }`.
On the lite path Stage 2 is skipped and `requiredMaterials` is `[]`.

## PhaseSkeleton

```json
{
  "id": "kebab-case string — the phase's Technical ID (used for dependsOn wiring and shown under the phase heading in the .md twin)",
  "order": 0,
  "name": "string — a plain, concrete-verb phrase a developer who was NOT in the planning discussion understands at a glance, e.g. \"Add streaming SSE parser\". Max ~8 words. NOT a kebab identifier, NOT built on an abstract verb (rewire/repin/align/finalize/consolidate/integrate/establish/orchestrate/…)",
  "goal": "string",
  "rationale": "string — 1-3 plain sentences: why this phase is needed, stated so a reader with no knowledge of this codebase or of prior architecture discussion understands it. Explain any technical term on first use.",
  "filesAffected": ["string — file, directory, or area this phase touches (grounded in discovery findings where present); on greenfield, the new paths to create"],
  "changes": ["string — one concrete edit, short imperative (\"Parse SSE events as they arrive\", \"Handle UTF-8 characters split across chunks\")"],
  "boundedContext": "string — bounded context (business) or subsystem/pipeline stage (technical)",
  "layer": "domain | application | infrastructure | interface | cross-cutting",
  "blastRadius": "small | medium",
  "inputs": ["string"],
  "expectedResult": "string — the single deliverable",
  "dependsOn": ["phase ids"],
  "compensation": "string (optional)"
}
```

 `rationale`, `filesAffected` (≥1 entry), and `changes` (≥1 entry) are required in Stage 3
output and carried through into the assembled `Roadmap`. EXECUTE mode tolerates their absence in a
hand-authored or pre-v5.4 roadmap — see the `Roadmap` note below.

Stage 3 output envelope:

```json
{
  "phases": [PhaseSkeleton, ...],
  "deferredFromPhases": ["string — candidate phase + which YAGNI gate it failed"]
}
```

Minimum 1 phase. `deferredFromPhases` may be empty.

## RubricDimension

```json
{
  "id": "kebab-case string",
  "label": "string",
  "ruleStatement": "string",
  "passCriteria": ["string"],
  "failureExamples": ["string"],
  "minScore": 7
}
```

`minScore` is an integer 0–10.

Stage 4 output envelope — **one object for the whole horizon**, keyed by phase id:

```json
{
  "rubrics": {
    "<phaseId>": { "rubric": [3 to 6 RubricDimension], "healerHint": "string — one sentence" }
  }
}
```

Exactly one key per kept phase, no extras. The orchestrator validates that mapping before merging and
retries on a mismatch (`modes/plan.md`, Stage 4); a phase is never shipped without its own rubric and
never given another phase's.

## RoadmapPhase

PhaseSkeleton + `rubric` + `healerHint`.

## Roadmap (assembled + healer output — the EXECUTE-mode input file)

```json
{
  "task": "string",
  "analysis": TaskAnalysis,
  "discoveryFindings": [DiscoveryFinding],
  "requiredMaterials": [MaterialResource],
  "phases": [RoadmapPhase],
  "successCriteria": ["string"],
  "deferred": ["string"],
  "revision": 0,
  "revisionReason": "string (optional) — required when revision > 0"
}
```

 `revision` (optional, defaults to `0`) and `revisionReason` are written only by REPLAN
mode's `revise-phases` verdict, which rewrites the roadmap in place after preserving the previous
content at `horizons/horizon-<NN>-<slug>-roadmap.rev<n>.json`. PLAN mode always writes `revision: 0`
and omits `revisionReason`. Their absence is not an error — a v3/v4/v5 roadmap file is still valid
input and is treated as revision 0.

`discoveryFindings` — `[]` when Stage 1.5 was skipped (greenfield task). `deferred` — the union of
`analysis.outOfScope` and Stage 3's `deferredFromPhases`, each entry carrying its reason. May not be
empty. This is the exact file EXECUTE mode reads as `<roadmap-file>` — never mutated by
EXECUTE; phase status lives in the sibling ExecutionLedger instead.

 A PLAN-produced roadmap always carries `rationale` / `filesAffected` / `changes` on every
phase. A hand-authored roadmap may omit them; EXECUTE mode's Stage 6 contract check treats them as
optional and falls back to `goal` / `expectedResult` / `inputs` when they are absent — it does not
reject the file for missing them.

## PhaseExecutionStatus (per phase, EXECUTE mode)

```json
{
  "phaseId": "string — matches a RoadmapPhase.id",
  "status": "not-started | in-progress | awaiting-verification | done | blocked",
  "attempts": 0,
  "baseRef": "string (optional) — git HEAD sha recorded when the phase went in-progress",
  "baseDirty": false,
  "unplannedFiles": ["path", ...] (optional) — changed files not in filesAffected,
  "gateRun": "string (optional) — command(s) actually run to verify the deliverable",
  "gradeResult": PhaseGradeResult (optional) — the last grading pass,
  "blockedReason": "string (optional) — required when status is blocked",
  "compensationInvoked": false,
  "amendments": [PhaseAmendment, ...] (optional) — contract repairs applied to this phase,
  "override": Override (optional) — present only when the user authorized a failing grade,
  "startedAt": "ISO 8601 string (optional)",
  "completedAt": "ISO 8601 string (optional) — set only when status is done",
  "pendingGradeResult": PhaseGradeResult (optional) — the failing sheet while a VERIFY fix instruction is outstanding; cleared when the re-check grades,
  "notes": "string (optional) — anything the executor wants the next session to know"
}
```

 `baseRef` / `baseDirty` — set by EXECUTE Stage 6 step 2 (`git rev-parse HEAD`; `baseDirty` is
`true` when `git status --porcelain` was non-empty). Absent when the target isn't a git repo, or on
rows written before v5.12b; every consumer falls back to the pre-v5.12b behavior then. When
`baseDirty` is `true`, diffs against `baseRef` also contain pre-existing edits — say so, and
subtract files that were already dirty at start (listed in `notes`). `unplannedFiles` — set by
EXECUTE step 3.5 from the mechanical diff; empty or absent means the change stayed in scope.

 `status` gains `awaiting-verification` — a phase EXECUTE mode has implemented (contract
checked, code written, any amendments recorded) but has **not** gated or graded. EXECUTE sets it and
stops; VERIFY mode (`modes/verify.md` Stage V) is what moves it to `done` or `blocked` by running the repo
gates and the rubric grade. The row carries a change summary in `notes` and no `completedAt` while in
this state. In this skill it also means "the user has an instruction to apply". A `blocked` phase is never `awaiting-verification`; a contract-level block in EXECUTE stops
before this state is set.

 When `status` is `blocked` because the phase's premise was invalidated rather than because a
`healerHint`-fixed retry still failed, `blockedReason` starts with the literal prefix `REPLAN_REQUIRED: `
— see `modes/execute.md` Stage 6 step 3. This is a convention within the free-text field, not a new enum value;
the orchestrator and the user both read the prefix to know a plain `--retry` won't help and a fresh PLAN
run is needed instead.

 `status` gains `superseded` — a phase in a horizon the user decided to abandon in favor of a
later one (see `modes/plan.md` Step -1's stalled-horizon check). The row keeps its history and carries the
supersession reason in `notes`; a `done` phase is never superseded, only the rows that never ran.

 `status` gains one value used by REPLAN mode only: `dropped` — a phase the revised roadmap
no longer contains. A dropped row is retained with the revision reason in `notes`, never deleted, so a
ledger read against an older roadmap revision still reconciles.

 `blockedReason` has one further reserved prefix beside `REPLAN_REQUIRED: ` —
`GRADER_UNAVAILABLE: `, set when the grading call failed after its retry. It means the implementation
may well be fine but was never graded, and it is cleared by `--retry <id>` once grading works; the
orchestrator must never substitute its own scores (`modes/verify.md` Stage V step 5).

## PhaseAmendment

A repair to one phase's *contract*, recorded in the ledger. The roadmap JSON stays immutable — an
amendment is to the roadmap what the ledger is to progress: the layer on top that records what actually
happened.

```json
{
  "at": "ISO 8601 string",
  "by": "execute | replan",
  "reason": "string — what the contract said, what the repo actually has, one or two sentences",
  "grounding": "string — the discovery finding or ledger fact that establishes it",
  "before": { "<amendable field>": "the contract as planned (same type the roadmap uses)" },
  "after":  { "<amendable field>": "the contract as amended (same type the roadmap uses)" }
}
```

 `before`/`after` are **partial `RoadmapPhase` objects** carrying only the changed fields, in
the roadmap's own types (`filesAffected` and `changes` stay arrays, not stringified). v5.6 specified a
`fields: [{field, before, after}]` array; every amendment actually written in the field used the
partial-object form instead, because it round-trips against the roadmap without a conversion and reads
as a diff. The written form wins. Both keys must carry the same field names, and those names must all
be amendable.

Only those four `field` values are amendable. `goal`, `boundedContext`, `layer`, `dependsOn`, and
`rubric` are planning decisions — changing one requires REPLAN mode's `revise-phases` verdict, not an
amendment. Budget: at most 2 amendments per phase and 3 per horizon, counted across EXECUTE and REPLAN
together; exceeding it is a `REPLAN_REQUIRED` stop, because at that point amendments are hiding a plan
that is wrong at a level they cannot reach.

## Override

A user decision to accept a phase whose grade failed. Recorded as data so it is countable and visible,
rather than narrated into a memory file where the next run cannot see it.

```json
{
  "authorizedBy": "user",
  "at": "ISO 8601 string",
  "dimensionIds": ["string — the rubric dimensions being overridden"],
  "reason": "string — why the user accepted it, in their terms",
  "gradeResultBefore": PhaseGradeResult
}
```

`gradeResultBefore` is the failing grade sheet, kept verbatim — an override does not erase what the
grader said, and every report must describe the phase as "done with an override," never plain `done`.
The orchestrator may never author an override; absent explicit user authorization a failing grade is a
`blocked` phase. When the same `dimensionId` appears in two overrides in one project, the rubric is
wrong: append the corrected bar to `decisions.md` as a binding rule (see the memory-writes table).

## PhaseGradeResult (EXECUTE mode, per grading pass)

```json
{
  "phaseId": "string",
  "dimensionScores": [
    { "dimensionId": "string", "score": 0, "pass": true, "evidence": "string" }
  ],
  "overallPass": true
}
```

`overallPass` is true only when every dimension's `score >= minScore` from the phase's own rubric.

## ExecutionLedger (the file EXECUTE mode reads and writes)

```json
{
  "roadmapFile": "string — path to the Roadmap JSON this ledger tracks",
  "roadmapTask": "string — echoes Roadmap.task, for a sanity check on reconciliation",
  "createdAt": "ISO 8601 string",
  "updatedAt": "ISO 8601 string",
  "roadmapRevision": 0,
  "phases": [PhaseExecutionStatus, ...]
}
```

 `roadmapRevision` (optional, defaults to `0`) echoes the `revision` field of the roadmap this
ledger currently tracks. REPLAN mode's `revise-phases` verdict increments both together; a ledger whose
`roadmapRevision` is behind the roadmap file's is the reconciliation stop condition, not something to
fix silently.

Written to `<roadmap-file-without-extension>.status.json`, e.g. a roadmap at
`docs/roadmaps/foo-roadmap.json` gets its ledger at `docs/roadmaps/foo-roadmap.status.json`. Created
with every phase `not-started` the first time EXECUTE mode runs against a roadmap file that has no
ledger yet. `phases` must contain exactly one row per `Roadmap.phases[].id`, in the same order — if the
roadmap file changes phase ids after a ledger already exists, reconciliation (see `conventions.md` § S2, used by
EXECUTE mode) must resolve the mismatch before any phase runs.
