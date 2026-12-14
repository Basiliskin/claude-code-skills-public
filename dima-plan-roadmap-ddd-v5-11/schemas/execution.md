# Shapes — the roadmap itself and the ledger

Everything EXECUTE, VERIFY and REPLAN need, and nothing they don't. (v5.18: the project-memory
conventions moved to [memory.md](memory.md), and the Stage 1 / 1.5 / 2 envelopes `TaskAnalysis`,
`DiscoveryFinding`, `MaterialResource`, `LanguageTerm` to [planning.md](planning.md) — a phase run
reaches none of them.) Split out of the single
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

## Memory writes during a phase (EXECUTE / VERIFY)

The full project-memory conventions — layout, compaction, and which mode writes which file when — are
in [memory.md](memory.md); PLAN, REPLAN, MAP, RETIRE, REVISE-VISION, RETRO and COMPRESS read that file.
A phase run needs only this:

- Every entry is **one line, ≤240 characters including any pointer**; detail that does not fit goes
  in the horizon's roadmap `.md` twin and the line ends ` — see horizon-<NN> roadmap.md`. Dedupe
  before appending (`grep -F -c -e '<entry>' <file>`); never open the file to append.
- Line formats: `decisions.md` `- <ISO date> | horizon <N> | <rule> — because <reason>`;
  `discoveries.md` `- <ISO date> | horizon <N> | <area> | <fact> [<file path>] → <implication>`;
  `blockers.md` `- <ISO date> | horizon <N> | <open question>`; `state.md`
  `- <ISO date> | horizon <N> | completed | <detail>`.
- What a phase run may write, and when:

| File | Trigger | Entry |
|---|---|---|
| `discoveries.md` | Implementing a phase reveals a grounded fact that changes how a later phase/horizon should be planned — immediately, not in a summary | the fact, stated as fact, never as a plan |
| `blockers.md` | A `REPLAN_REQUIRED` stop | the resulting open question |
| `decisions.md` | Stage V: the same rubric `dimensionId` user-overridden twice in one project | the corrected bar, as a binding rule |
| `state.md` | Stage V horizon closure (every phase `done`) — never per phase | `completed`, phase count, + amendment/override counts if non-zero |

## RepoGuard (PLAN Step 0.5 — the repo's existing hooks and guards)

```json
{
  "id": "string — g1, g2, … stable within one roadmap",
  "mechanism": "claude-hook | git-hook | lint-rule | ci-gate | written-rule",
  "source": "string — the file that defines it (settings file, hook script, lint config, workflow, CLAUDE.md)",
  "trigger": "string — when it fires, e.g. \"PreToolUse Edit|Write\", \"pre-commit\", \"pre-push\", \"on lint\", \"on pull request\"",
  "effect": "blocks | requires | rewrites",
  "enforces": "string — one plain sentence: what it blocks, requires, or rewrites",
  "paths": ["string — glob or directory it applies to; empty array = the whole repo"],
  "command": "string (optional) — the command it runs"
}
```

Since v5.18 returned by the memory-brief helper (`prompts/memory-brief.md`), then filed by the orchestrator: PLAN's Step 0.5 reads the repo's enforcement sources and
records what is there, as fact. `repoGuards` is carried verbatim into the `Roadmap`; phases refer to a
guard by `id` in `guardNotes`. At most 25 entries. A guard whose script could not be read is kept with
`enforces: "unknown — could not read <path>"`.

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
  "guardNotes": ["string (optional) — \"<RepoGuard id>: <how this phase complies>\", one per guard the phase touches; \"<id>: UNRESOLVED — <why>\" when it cannot comply"],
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

v5.20 adds four optional keys beside `rubrics`, all scratch-only — the orchestrator folds them into
existing phase fields, so the `Roadmap` format is unchanged:

```json
{
  "fileAdditions": { "<phaseId>": [{ "path": "string", "why": "string — the caller/implementer/test/map link" }] },
  "ruledOut":      { "<phaseId>": [{ "path": "string", "why": "string — why the candidate needs no change" }] },
  "valueHops":     { "<phaseId>": [{ "value": "string", "hops": [{ "file": "string", "carries": true }] }] },
  "citations":     [{ "phaseId": "string", "dimensionId": "string", "file": "string", "line": 42, "literal": "string" }]
}
```

Every candidate from `stage4-candidates.json` appears in exactly one of `fileAdditions` / `ruledOut`.
A hop with `carries: false` is a file that drops the value; its path is in that phase's
`fileAdditions`. `citations` holds one entry per rubric statement about how existing code behaves.

Exactly one key per kept phase, no extras. The orchestrator validates that mapping before merging and
retries on a mismatch (`modes/plan-gate.md`, Stage 4); a phase is never shipped without its own rubric and
never given another phase's.

## RoadmapPhase

PhaseSkeleton + `rubric` + `healerHint`.

## Roadmap (assembled + healer output — the EXECUTE-mode input file)

```json
{
  "task": "string",
  "analysis": TaskAnalysis,             // shape in planning.md
  "discoveryFindings": [DiscoveryFinding], // shape in planning.md
  "repoGuards": [RepoGuard],
  "requiredMaterials": [MaterialResource], // shape in planning.md
  "phases": [RoadmapPhase],
  "successCriteria": ["string"],
  "deferred": ["string"],
  "revision": 0,
  "revisionReason": "string (optional) — required when revision > 0"
}
```

`repoGuards` (optional, defaults to `[]`) is PLAN's Step 0.5 inventory. A roadmap written before
v5.14, or hand-authored, has none; EXECUTE, VERIFY and REVIEW treat a missing field as "not recorded",
not as "this repo has no guards".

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
  "failures": [PhaseFailure, ...] (optional) — append-only history of every failure this phase hit,
  "candidReview": CandidReview (optional, v5.21) — the last candid review of this phase's code,
  "startedAt": "ISO 8601 string (optional)",
  "completedAt": "ISO 8601 string (optional) — set only when status is done",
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
this state. `--and-verify` skips it (EXECUTE goes straight to `done`/`blocked` in one turn, pre-v5.9
behavior). A `blocked` phase is never `awaiting-verification`; a contract-level block in EXECUTE stops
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

## PhaseFailure

One entry per failure a phase hit, appended to the row's `failures` the moment it happens. The rest of
the row describes only the phase's *current* state — `gradeResult` is the last sheet, `blockedReason`
the current block — so a red gate that was fixed, or a failing grade the `healerHint` retry turned
into a pass, used to leave no trace but `attempts`. RETRO mode reads this history across horizons.

```json
{
  "at": "ISO 8601 string",
  "attempt": 1,
  "by": "execute | verify | replan",
  "kind": "gate | grade | grader-unavailable | replan-required | amendment-budget | rethink",
  "detail": "string — ≤240 chars: what failed, in the record's own terms",
  "gate": "string (optional, kind gate) — the command that went red",
  "dimensionIds": ["string (optional, kind grade) — the rubric dimensions that failed"],
  "resolvedBy": "gate-fix | healer-fix | manual-fix | amendment | replan | override | retry | redo | kept (optional) — absent while open",
  "resolution": "string (optional) — ≤240 chars: what actually fixed it"
}
```

- **Append-only.** An entry is never removed, reordered, or reworded. The single permitted edit is
  filling `resolvedBy` + `resolution` on an entry that lacks them, when the failure it records is
  resolved. A phase that fails the same way twice gets two entries.
- **`detail` states the failure, not the diagnosis**: for `gate`, the first failing marker line (the
  test name or compiler error); for `grade`, each failing dimension with its score against
  `minScore`; for the rest, the `blockedReason` text without its prefix.
- **`attempt`** echoes the row's `attempts` at the time, so entries group by attempt.
- Written mechanically from facts already in hand — no Agent call and no extra gate run. Who writes
  what: `modes/verify.md` Stage V steps 4, 5, 6, 7, 7b; `modes/execute.md` Stage 6 step 3;
  `modes/replan.md` Step 3.
- Optional on rows written before v5.13 and on phases that never failed. Reconciliation (§ S2)
  never rejects an older ledger for lacking it. From v5.20, `phase.py --check-ledger` (§ S2 "Ledger
  writes" step 4) refuses a row just written whose own state shows a failure `failures` does not
  record.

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
wrong: append the corrected bar to `decisions.md` as a binding rule (see "Memory writes during a phase" above).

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

## VerifyResult (Stage V helper output — `prompts/verify-phase.md`)

```json
{
  "phaseId": "string",
  "gateRun": [{ "name": "string", "command": "string", "exit": 0, "pass": true }],
  "gateFailures": [{ "gate": "string — the command", "detail": "string — the first failing marker line", "excerpt": "string — ≤80 lines around the failure" }],
  "graded": "boolean — false whenever gateFailures is non-empty",
  "gradeResult": "PhaseGradeResult | null — null when graded is false",
  "candidReview": "CandidReview | null — null when graded is false; on a re-grade pass, null unless the healer fix changed files outside the failing dimensions",
  "payloadNote": "string — e.g. 'notes + 6 files, 210 diff lines' ('' when not graded)"
}
```

The orchestrator writes `gateRun` into the ledger row's `gateRun` string as `<name>: pass|fail` pairs (the ledger shape is unchanged), turns each `gateFailures` entry
into a `PhaseFailure` (`kind: "gate"`), and treats a missing, malformed (after one retry) or
empty result as `GRADER_UNAVAILABLE`. It never reads the gate logs or the diff itself.

## CandidReview (v5.21 — plan and code alike)

The judgment against the fixed outside standard in [../candid.md](../candid.md), not against the
phase's own rubric. Given by the Stage 3.4 plan helper, the `plan --like` call, the REPLAN delta
call, and the Stage V helper.

```json
{
  "verdict": "go | rethink",
  "biggestWorry": "string — ≤240 chars, the single most serious weakness, with its evidence; required even on go",
  "answers": {
    "rightProblem": "string — ≤240 chars, with evidence",
    "simplest": "string — ≤240 chars, with evidence",
    "reliable": "string — ≤240 chars, with evidence",
    "fitsRepo": "string — ≤240 chars, with evidence"
  },
  "sizeChecks": [
    { "what": "string — the thing that accumulates and where it is stored",
      "math": "string — <per-item> × <count at largest real case> = <total>, with each number's source",
      "limit": "string — the limit it is compared against",
      "ok": true }
  ],
  "lessonsApplied": ["L<n> — lessons from docs/roadmaps/LESSONS.md this review checked against"],
  "simplerPath": "string — required when verdict is rethink: the concrete alternative, in outcome terms",
  "evidence": ["string — file:line, command, or roadmap field actually looked at; never empty"]
}
```

- `sizeChecks: []` only when nothing accumulates, and `answers.reliable` says so.
- Any `sizeChecks[].ok: false` forces `verdict: "rethink"`. The orchestrator enforces this
  mechanically: a `go` with a failing size check is treated as `rethink`.
- `evidence` empty → the review is malformed (retry once, as for any helper output).
- A code `rethink` is recorded as a `PhaseFailure` with `kind: "rethink"`; it resolves as `redo`
  (re-implemented along `simplerPath`), `replan`, or `kept` (the user's reason in `resolution`, and
  one `decisions.md` line tagged `rethink-overruled:`). A plan `rethink` the user overrules writes
  the same tagged `decisions.md` line. RETRO counts those lines.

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
