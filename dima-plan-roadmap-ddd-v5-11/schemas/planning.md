# Shapes — stage envelopes and per-mode outputs

The shapes that exist only during a run and never appear in a roadmap or ledger file: the scratch-file
convention, PLAN's stage envelopes, the gate's critic/verify/heal shapes, and the single output shape
each of REPLAN, RETIRE, MAP, REVISE-VISION, REVIEW and RETRO produces.

The shapes that end up *in* the roadmap or ledger — `Roadmap`, `PhaseSkeleton`, `RubricDimension`,
`ExecutionLedger`, `PhaseExecutionStatus`, `PhaseAmendment`, `Override`, `PhaseGradeResult` — and the
project-memory file conventions are in [memory.md](memory.md). PLAN and REVIEW need both shape files;
EXECUTE, VERIFY and REPLAN need only that one.

## Scratch file naming (orchestrator-only convention)

Not a subagent-returned shape — a path convention the orchestrator uses to hand a previous stage's
already-validated output to the next stage by reference instead of pasting it inline (see `conventions.md` § S3
"Orchestration rules"). All scratch files live under one run-scoped directory and are deleted once the
roadmap passes the gate and both PLAN output files are written:

```
docs/roadmaps/.tmp/<slug>/
  stage0-brief.json                 # MemoryBrief  (Step -1, every PLAN run)
  stage0-guards.json                # { repoGuards: [...] }  (copied from the MemoryBrief; [] when the repo has none)
  stage0-limits.json                # { limits: [...] }  (copied from the MemoryBrief; [] when no hook states a number)
  stage1-analysis.json              # TaskAnalysis
  stage1.5-discovery.json           # { discoveryFindings: [...] }  (only if Stage 1.5 ran)
  stage2-materials.json             # { requiredMaterials: [...] }  (only when Stage 2 ran: greenfield, no Discovery)
  stage3-phases.json                # { phases: [...], deferredFromPhases: [...] }  (overwritten on a Stage 3.4 redirect re-run)
  stage3-kept-phases.json           # { phases: [...] } — the post-cap kept set ONLY; Stage 4's input file
  stage3.4-candid.json              # CandidPlanReview  (every path; overwritten per redirect round)
  stage4-candidates.json            # plancheck.py candidates output — files using names each phase changes
  stage4-citations.json             # the Stage 4 `citations` array, checked by plancheck.py citations
  roadmap-iteration-<n>.json        # the assembled/healed Roadmap as of gate iteration n (n starts at 0)
  review-reality.json               # { realityFindings: [...] }  (REVIEW mode only)
  review-critic.json                # the Roadmap Critic envelope   (REVIEW mode only)
  retro-events.json                 # { events, gateCommands, enforcementInventory }  (RETRO mode only)
```

`<slug>` is the same kebab-case slug used for the final output files. `roadmap-iteration-<n>.json` is
overwritten-by-new-file per iteration (not in place) so a failed run leaves a trail an operator can
inspect; on success only the final iteration's content matters and the whole `<slug>` directory is
removed per `modes/plan-output.md`.

`stage3-kept-phases.json` exists because Stage 4 is **one call for the whole horizon** rather than one
per phase: the phase set is now a multi-phase payload reused by a single downstream call, which § S3
files rather than inlines. Write it right after the phase cap and before Stage 4, and write only the
*kept* phases — a deferred phase must never reach Stage 4 and pick up a rubric it will never be graded
against. Stage 4's own output still isn't filed: it is merged straight into the next
`roadmap-iteration-<n>.json` the orchestrator assembles.

If two PLAN runs use the same slug concurrently, the second run's writes overwrite the first's scratch
files — this is fine because scratch files are never the source of truth for anything once the run
completes and the real output files are written; it is not a concern worth adding locking for.

## MemoryBrief (PLAN Step -1 output — `prompts/memory-brief.md`)

What the orchestrator knows of the project memory and the repo's guards during a PLAN run. The
memory files themselves are read only by this helper; the orchestrator reads them only through a
targeted `grep -F` when a stage needs a line the brief did not return. Not to be confused with
`PlanningBrief` below (Stage 3.5's hand-off to the *next* horizon).

```json
{
  "isNewProject": "boolean — true when the project directory has no vision.md",
  "vision": "string — the objective in one line ('' on a new project)",
  "visionDrift": "string — 'consistent' or 'drifted — <one line>'",
  "state": ["string — the last 6 state.md lines, verbatim"],
  "decisions": [{ "line": "string — a decisions.md line, verbatim", "why": "string — why it may bind this task" }],
  "conflicts": [{ "source": "string — the decision or blocker line, verbatim", "taskPart": "string — the task words it contradicts", "why": "string" }],
  "discoveries": ["string — open discoveries.md lines relevant to the task, verbatim"],
  "blockers": ["string — open blockers.md lines, verbatim, relevant first, ≤40"],
  "agedQuestions": [{ "line": "string — an open blockers.md line, verbatim", "firstHorizon": 6, "horizonsCarried": 25 }],
  "deferred": ["string — what the previous horizon deferred, one line each"],
  "omitted": { "decisions": "number", "discoveries": "number", "blockers": "number" },
  "repoGuards": [RepoGuard],
  "limits": [{ "kind": "folder-files | file-lines", "max": 12, "scope": "string — fnmatch glob on the repo-relative path, '' = all", "exclude": ["string — file-name globs not counted"], "source": "string — the hook or config that states the number" }],
  "codeMap": [{ "path": "string", "role": "string — one clause" }]
}
```

Validation: every `decisions[].line` must start with `- ` and contain `| horizon `; the orchestrator
checks each with one `grep -c -F` against `decisions.md` and drops (and reports) any line not found
verbatim. `codeMap` ≤15 entries, `repoGuards` ≤25. `agedQuestions` (v5.20) lists open questions carried
through **3 or more horizons**, oldest first — a question counts as carried once per horizon in which
it (or a reworded copy) appears, in `blockers.md` or its `archive/` files. `limits` (v5.20) lists only
numbers a guard actually enforces (a hook variable, a lint `max-lines` / `max-files` option); `[]`
when none.

## PlanningBrief (Stage 3.5 output)

```json
{
  "unknowns": ["string — a question this horizon couldn't answer"],
  "research": ["string — what to inspect/verify before planning the next horizon"],
  "decisionsNeeded": ["string — an architectural choice the next horizon can't avoid making"],
  "artifactsToInspect": ["string — file/module path worth a fresh look"],
  "recommendedNextHorizonScope": "string — one paragraph, a scope hint, not a phase list"
}
```

`unknowns`, `research`, `decisionsNeeded`, `artifactsToInspect` may each be empty, but not all four —
Stage 3.5 only runs when phases were actually deferred, so there is always at least something to say
about what comes next. Written to `docs/roadmaps/<project-slug>/next-horizon-brief.md` — see `modes/plan-decompose.md`
Stage 3.5.

## CandidPlanReview (Stage 3.4 output — every PLAN path)

```json
{
  "candidReview": CandidReview,
  "concerns": [
    {
      "kind": "phase-count | scope-doubling | domain-shape-doubt | acceptance-conflict | unclear-to-outsider | other",
      "summary": "string — one plain sentence a non-expert understands",
      "cheapestFix": "string — the smallest redirect that would resolve it, in outcome terms"
    }
  ]
}
```

`candidReview` is the `CandidReview` shape in [execution.md](execution.md), judged against
[../candid.md](../candid.md). Its `verdict: "rethink"` **blocks** the Stage 3.4 checkpoint on every
path until the user chooses (see `modes/plan-decompose.md` Stage 3.4). `concerns` are the other
advisory preview checks (at most 4, may be empty, never padded); over-engineering is no longer a
concern kind — it is candid question 2 and can Rethink. Replaces `PreviewConcerns` (v5.21).

## CriticIssue

```json
{
  "dimensionId": "string — must match a rubric dimension id",
  "pass": true,
  "score": 8,
  "severity": "blocker | major | minor",
  "reason": "string",
  "fixProposal": "string",
  "evidencePath": "string — JSON path of the offending field, e.g. phases[2].dependsOn",
  "evidenceQuote": "string — verbatim text copied out of the field at evidencePath; REQUIRED on every blocker"
}
```

`evidencePath` is required whenever `pass` is `false`; an issue with `pass: false` and no
`evidencePath` is treated as failing validation for that issue and dropped rather than healed.

`evidenceQuote` is required on every `blocker`-severity issue and is what the orchestrator screens
blockers against instead of spending an Agent call per blocker (`modes/plan-gate.md`, Stage 5 step 3). It
must be a verbatim substring of the roadmap field at `evidencePath`, whitespace-normalized. A blocker
whose quote is missing is downgraded to `major`; one whose quote does not actually appear at that path
is **discarded**, since the critic paraphrased or invented what it was objecting to; one whose quote
resolves inside `deferred` or restates an `analysis.outOfScope` item is discarded as an objection to a
declared non-goal. Only what survives the screen reaches the healer or the one optional verification
call.

Critic output envelope: `{ "pass": boolean, "summary": "string", "issues": [CriticIssue — exactly one per rubric dimension] }`

## VerifyVerdict (Stage 5 verify — at most one call, only for evidence-inconclusive blockers)

```json
{
  "dimensionId": "string — echoes the issue under verification",
  "verdict": "CONFIRMED | REFUTED",
  "adjustedSeverity": "blocker | major | minor",
  "evidence": "string — the field inspected and what is actually there"
}
```

Verification envelope: `{ "verifications": [VerifyVerdict] }` — one entry per issue sent, since the
whole set goes in a single call rather than one call each.

Only blocker issues the evidence screen left **undecided** reach this shape; a blocker the screen
confirmed or discarded never costs a call, and in most runs the screen decides all of them and no
verification call is made at all. `major` issues bypass verification entirely and are passed to the
healer as-is with the critic's original severity.

The orchestrator force-overrides any `domain-shape-fit` issue's severity to `blocker` before the
screen runs, regardless of what the critic assigned — see `rubric.md`. A forced-severity
`domain-shape-fit` issue is screened like any other blocker, and because the force-override happens
after the critic wrote the issue, a forced blocker that carries no `evidenceQuote` is downgraded back
to `major` rather than discarded — the escalation must not turn a quote-less issue into a discard.

## HealerOutput (Stage 5 heal — a union)

The Healer prompt returns ONE of two shapes:

```json
{ "...": "the FULL Roadmap shape, unchanged from before" }
```

or, when the failing dimensions describe a decomposition broken beyond what splitting/merging named
phases can fix:

```json
{
  "needsRedecomposition": true,
  "reason": "string — what is structurally wrong that patching can't address",
  "failingIssueIds": ["string — dimensionId", "..."]
}
```

The orchestrator distinguishes the two by the presence of `needsRedecomposition`. On the second shape,
it re-runs Stage 3 once (see `modes/plan-gate.md` Stage 5 step 7), regenerates Stage 4 for the resulting
phases (still one call), and re-enters the gate — this path fires **at most once per roadmap** and is
the only thing that authorizes a second gate iteration; a second `needsRedecomposition` response is
treated as a bail-out (step 8), not a second re-run.

---

## ReplanDelta (REPLAN mode Step 2 output)

```json
{
  "verdict": "amend | revise-phases | escalate",
  "summary": "string — one plain sentence a non-expert understands",
  "amendments": [
    { "phaseId": "string", "reason": "string", "grounding": "string",
      "before": { "<amendable field>": "as planned" },
      "after":  { "<amendable field>": "as amended" } }
  ],
  "phaseEdits": [
    { "kind": "add | replace | split | drop",
      "phaseId": "string — the target phase, or the new phase's id for add",
      "reason": "string", "grounding": "string",
      "phase": PhaseSkeleton (optional) — required for add/replace/split }
  ],
  "escalationReason": "string (optional) — required when verdict is escalate: why the horizon's own objective no longer holds",
  "candidReview": "CandidReview (v5.21) — a candid review of the changed part only: the amended or edited phases, judged against ../candid.md. Required unless verdict is escalate"
}
```

`amendments` is non-empty when `verdict` is `amend` and `phaseEdits` empty. `phaseEdits` is non-empty
when `verdict` is `revise-phases` (it may also carry amendments alongside). Both are empty when
`verdict` is `escalate`, which edits nothing.

Every entry's `grounding` must name a specific discovery finding, ledger fact, or user-stated checked
observation. An entry grounded only in reasoning is rejected — send the delta back once with that
instruction, then apply the grounded subset and report the rest as unresolved. `phaseEdits` may not
target a phase whose ledger row is `done`: completed phases are frozen.

## RetirementAssessment (RETIRE mode Step 2 output)

```json
{
  "assessments": [
    {
      "horizonNumber": 3,
      "recommendation": "retire | keep | unclear",
      "reason": "string — one sentence a non-expert can act on, naming what changed",
      "stillRelevant": ["string — anything in this horizon worth carrying forward even if retired"],
      "supersededBy": "string (optional) — the later horizon or decision that replaced it"
    }
  ]
}
```

One entry per **eligible** horizon (zero `done` phases — see `modes/retire.md`); horizons the
eligibility table rejected are never sent to this stage and never appear here.

**Advisory only.** This shape decides nothing: RETIRE requires an explicit user confirmation in the
run regardless of what it says, and `recommendation` merely orders and explains the question.
`unclear` is a legitimate, expected answer — a horizon whose staleness isn't evidenced from
`vision.md`, `decisions.md`, and the user's own words is `unclear`, not `retire`. A subagent that
returns no `unclear` entries across a varied set is guessing.

`stillRelevant` feeds Step 4's carry-forward: entries named here are the ones most likely to belong
in `blockers.md` rather than being dropped with the horizon.

## HorizonCandidate / HorizonMap (MAP mode Step 3 output)

```json
{
  "candidates": [
    {
      "theme": "string — a plain concrete name, no horizon number, no phase list",
      "delivers": "string — one sentence, what the user would be able to do that they can't now",
      "unblocks": ["string — carry-forward item or blocker this makes possible; the ordering evidence"],
      "blockedBy": ["string — carry-forward item or open blocker that must land first"],
      "rationale": "string — one plain sentence on why it sits at this position",
      "confidence": "likely | possible | speculative",
      "sourceRefs": ["string — the deferred[] entry or blockers.md line this was derived from"]
    }
  ],
  "orderingRationale": "string — one paragraph: why this order unblocks the most, in plain language",
  "visionGap": "string — one paragraph: what stands between the briefed next horizon and vision.md"
}
```

`candidates` is ordered — index 0 is the highest priority — and capped at **7**. Every entry is
**speculative by construction**: it is a theme derived from accumulated `deferred[]`, open
`blockers.md` entries, and the gap to `vision.md`, never a planned horizon. A candidate must never
carry a `horizon-NN` number, a `phases` array, an `id`, or a `dependsOn` — anything shaped like a
`RoadmapPhase` or `Roadmap` here is over-planning and is stripped by the orchestrator.

`sourceRefs` is what keeps the tail honest: a candidate that traces to nothing in memory was invented
and is dropped. `unblocks` is the ordering's evidence — a candidate with an empty `unblocks` that
also retires no open blocker is demoted rather than accepted (see `modes/map.md` Step 3).

`confidence`: `likely` = traces to an explicit `deferred[]` entry the vision clearly still needs;
`possible` = traces to memory but its shape depends on how earlier candidates land; `speculative` =
inferred from the vision gap alone, with no memory entry behind it.

**This shape is never written to disk as JSON.** MAP renders it into `MAP.md` and nothing else — see
`modes/map.md`'s three hard rules. There is no `HorizonMap` file for any mode to consume.

## VisionRevision (REVISE-VISION mode Step 2 output)

```json
{
  "verdict": "consistent | narrowed | widened | redirected",
  "assessment": "string — one paragraph, plain language: what the horizons actually pursued, against what vision.md says",
  "evidence": [
    {
      "source": "horizon | state | decision | user",
      "ref": "string — horizon number, the state.md line, or the decision text; 'user' for the free text",
      "shows": "string — one sentence: what this specific item establishes about the drift"
    }
  ],
  "proposedObjective": "string (optional) — the revised objective; omit when verdict is 'consistent'",
  "proposedSuccessDefinition": "string (optional) — omit when verdict is 'consistent'",
  "proposedDomainShape": "string (optional) — only when the shape itself changed; include the reason",
  "unchanged": ["string — the parts of the current vision the assessment found no fault with"],
  "consequences": "string (optional) — planned horizons the revision calls into question, by number"
}
```

`evidence` is what makes a revision more than an opinion: **at least two entries drawn from at least
two different horizons** are required for any verdict other than `consistent` when the user supplied
no free text (`modes/revise-vision.md` Step 2). An entry whose `ref` doesn't resolve to a real horizon
objective, `state.md` line, or `decisions.md` line is dropped, and a verdict left with too little
evidence becomes `consistent`.

`unchanged` exists to keep revisions surgical — the orchestrator carries those parts through verbatim
rather than letting a rewrite drift the wording of everything it touches.

`proposedDomainShape` is reported to the user on its own line, never folded into the objective, since
it changes how every later PLAN run cuts phases. `consequences` never triggers an action here: it
names horizons a REPLAN or RETIRE may be due for, and stops there.

**This shape is never written to disk as JSON.** It is rendered into the confirmation the user
answers, and the confirmed parts become `vision.md`. There is no `VisionRevision` file.

## RealityFinding (REVIEW mode Step 2 output)

```json
{
  "assumption": "string — what the roadmap takes as true about the repository",
  "whatRoadmapExpects": "string — one sentence",
  "whatRepoHas": "string — what was actually found on disk, stated as fact",
  "filePath": "string (optional) — where it was checked",
  "affectedPhaseIds": ["string — RoadmapPhase.id"],
  "verdict": "grounded | drifted | fictional | unverifiable",
  "severity": "blocker | major | minor"
}
```

Step 2 output envelope: `{ "realityFindings": [RealityFinding, ...] }`. Non-empty always — a fully
grounded roadmap returns one `grounded` finding that says so. `fictional` is the "science fiction"
verdict: the roadmap assumes something absent from the repo that is not covered by its own
`requiredMaterials`, its `deferred` list, or a recorded `decisions.md` / `discoveries.md` entry.
`drifted` = exists but not as described. `unverifiable` = needs a running system / external service /
credentials to check.

## RoadmapReviewReport (REVIEW mode Step 4 — the report the orchestrator assembles, no LLM)

Not a subagent-returned shape — the orchestrator builds it from `mechanicalFindings` (its own Step 1),
`realityFindings` (Step 2), and the failing critic issues (Step 3), and renders it to
`<roadmap-file-without-extension>.review.md`.

```json
{
  "roadmapFile": "string — path reviewed",
  "reviewedAt": "ISO 8601 string",
  "verdict": "grounded-and-sound | needs-revision | not-grounded",
  "verdictReason": "string — one plain sentence",
  "mechanicalFindings": [
    { "check": "string — which mechanical check", "severity": "blocker | major | minor",
      "field": "string — JSON path, e.g. phases[2].dependsOn", "problem": "string",
      "smallestFix": "string — in outcome terms" }
  ],
  "realityFindings": [RealityFinding],
  "criticFindings": [
    { "dimensionId": "string", "severity": "blocker | major | minor", "score": 0,
      "field": "string — evidencePath", "problem": "string", "smallestFix": "string" }
  ],
  "whatIsFine": ["string — what the roadmap gets right"],
  "alreadyExecuted": ["string — findings against a done phase (ledger present): new work, not a plan fix"],
  "recommendedNextStep": "string — the exact command + the findings that drive it"
}
```

**Verdict rules** (`modes/review.md` Step 4): `not-grounded` when any load-bearing `fictional` reality
finding, a failing force-escalated `domain-shape-fit`, or mechanical+critic findings together show the
plan was cut along the wrong axis → a fresh PLAN run (or REPLAN `escalate`). `needs-revision` when
there are real `blocker`/`major` findings or `drifted` reality findings but the objective and most of
the phase set stand → REPLAN mode (`amend` for `drifted` contracts, `revise-phases` for
decomposition/layer/YAGNI/rubric). `grounded-and-sound` otherwise → execute. A finding whose
`affectedPhaseIds` are all `done` in an optional ledger goes in `alreadyExecuted`, never toward the
`needs-revision` / `not-grounded` verdict.

REVIEW mode writes **no** project-memory entry (`state.md` / `decisions.md` / `discoveries.md` /
`blockers.md`) and no ledger — reviewing a plan is not a project event. Its only disk output is the
`.review.md` file.

## RetroEvent / RetroFindings (RETRO mode)

`RetroEvent` is **not** a subagent-returned shape — the orchestrator extracts events mechanically in
`modes/retro.md` Step 1 and writes them to the `retro-events.json` scratch file:

```json
{
  "events": [
    {
      "ref": "string — stable id: h<NN>/<phaseId>/<kind>/<n> for a ledger event, <file>:<line> for a memory event",
      "horizon": 3,
      "phaseId": "string (optional) — absent for memory-file events",
      "phaseName": "string (optional)",
      "kind": "gate-fail | blocked | replan-required | grade-fail | retried | amendment | override | unplanned-files | compensation | abandoned | replanned | blocker | discovery | review | rethink | rethink-overruled",
      "what": "string — the recorded text, verbatim or trimmed; never paraphrased",
      "resolution": "string (optional) — how the record says it ended; absent when still open"
    }
  ],
  "gateCommands": ["string — every distinct gateRun value found in the ledgers"],
  "enforcementInventory": {
    "claudeHooks": ["string — event + command of each hook already in .claude/settings*.json"],
    "gitHookTool": "husky | lefthook | pre-commit | none",
    "scripts": ["string — package.json script / Makefile target names"],
    "lintConfigs": ["string — config file names present"],
    "ciWorkflows": ["string — workflow file names"],
    "hasClaudeMd": true
  }
}
```

`RetroFindings` is Step 3's output:

```json
{
  "patterns": [
    {
      "title": "string — a plain name for what kept happening",
      "whatKeptHappening": "string — one or two sentences restating the records, no inference",
      "occurrences": [
        { "ref": "string — an exact RetroEvent.ref", "summary": "string — one line" }
      ],
      "resolutions": ["string — how each occurrence was actually resolved, per the events"],
      "resolutionsAgree": "same | differed | unresolved",
      "likelyCause": "string — the subagent's inference, stated as one",
      "alreadyGuarded": "string (optional) — the existing hook / rule / decision that should have caught it",
      "suggestion": {
        "type": "claude-hook | git-hook | lint-rule | ci-gate | decision-rule | none",
        "enforcement": "deterministic | advisory | none",
        "where": "string — the file the guard goes in, or what is missing to host it",
        "check": "string — the exact command, rule id, or match expression; empty only when enforcement is not deterministic",
        "snippet": "string (optional) — ready to paste; for claude-hook, a JSON hooks fragment",
        "wouldHaveCaught": ["string — occurrence refs this guard would really have stopped"],
        "falsePositiveRisk": "string — when it fires on legitimate work, and its rough cost per run"
      }
    }
  ],
  "oneOffs": [ { "ref": "string", "summary": "string — one line" } ],
  "hintVerdict": "string (optional) — whether the events support what the user suspected"
}
```

`patterns` may be empty — a project with no recurring issue is a valid result. Each pattern needs
**≥2 occurrences across ≥2 distinct phases** whose `ref`s resolve to real events; the orchestrator
enforces that in `modes/retro.md` Step 4 and demotes what fails to `oneOffs`. An event appears in at
most one pattern. `enforcement: deterministic` with an empty `check` is relabelled `advisory`.
`decision-rule` is the only `type` RETRO can apply itself (Step 6, on confirmation); the rest are
printed for the user to install.

**`RetroFindings` is never written to disk as JSON.** It is rendered into `RETRO.md` and nothing else.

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
