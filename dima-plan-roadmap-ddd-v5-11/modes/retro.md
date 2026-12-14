# RETRO mode

Loaded from `SKILL.md`. Uses the shared conventions from [../conventions.md](../conventions.md) —
**§ S1** (project resolution only — see Step 0), **§ S3** (subagent call + scratch files), **§ S4**
(readability), **§ Honesty**.

Looks back over every horizon a project has run, finds the issues that **kept happening** and how
each was resolved, and proposes a **deterministic** guard for each — a hook, a lint rule, a gate
command, or a binding planning rule — that would have caught the issue mechanically, before a phase
got blocked, amended, retried, or overridden for it again.

Every other mode treats a problem as local: VERIFY blocks one phase, REPLAN repairs one horizon. Nothing
notices that the same gate failed in horizons 2, 4 and 5, or that three horizons in a row needed an
amendment because `filesAffected` named a path that had moved. RETRO is that notice.

## Three hard rules

1. **A pattern is counted, not sensed.** A pattern needs **at least 2 occurrences in at least 2
   different phases**, each traced to a specific ledger row or memory line. One bad phase is an
   incident, not a pattern, and gets no rule. The count is checked mechanically (Step 4) — the
   subagent's say-so is not enough.
2. **Deterministic first, and honest when it can't be.** A suggestion is `deterministic` only when a
   machine can run it and return pass/fail with no model judgment: a command with an exit code, a
   lint rule, a path/regex match in a hook. "Be more careful about X" is not a rule. When no such
   check exists, the suggestion is labelled `advisory` (a CLAUDE.md or `decisions.md` line) or the
   pattern is reported with **no** suggestion — never dressed up as enforcement.
3. **RETRO suggests; it installs nothing.** Its only unprompted disk output is `RETRO.md`. It never
   writes a hook, a settings file, a lint config, a CI file, or `CLAUDE.md`, and never touches a
   roadmap, a ledger, or the repository's code. The one optional write is Step 6: binding planning
   rules appended to `decisions.md`, only on explicit confirmation in this run.

## Input

`retro <project-slug | any path under docs/roadmaps/<project-slug>/>`, optionally followed by:

- `--since <N>` — consider only horizons numbered `N` and later (default: all, including archived);
- free text naming what the user already suspects ("we keep breaking the typecheck") — passed to
  Step 3 as a hint, never as a finding.

In a follow-up conversation with no argument, use the project most recently read in this conversation,
and say which one was resolved before doing anything. If `docs/roadmaps/<project-slug>/` has no
`horizons/` directory, stop — there is no history to study.

## Orchestration rules for RETRO mode

- **At most one Agent call** (Step 3, `general-purpose`, reasoning only), and **none** when Step 2
  finds too little history. Steps 0, 1, 2, 4 and 5 are mechanical.
- RETRO runs no Discovery and does not read the repository's source. It reads the project's roadmap
  history plus the handful of enforcement config files listed in Step 1 — nothing else.
- **RETRO is the one mode that reads `archive/`.** Every other mode skips it because archived entries
  are irrelevant to planning the next horizon; to a retrospective they are the evidence. Read-only.
- **No compaction.** RETRO does not run § S1's compaction passes and ignores the bounded-read slices:
  it reads memory files whole, `[landed]` and `— resolved` entries included, and must not modify
  them. Use § S1 only to resolve the project directory.

## Step 0 — resolve (no LLM)

Resolve the project directory (§ S1, resolution only). State the project, the horizon range in scope,
and whether `archive/` exists.

## Step 1 — collect the evidence (mechanical, no LLM)

Prefer one `jq` (or `node -e`) pass per ledger over reading ledgers into context — extract only the
fields below.

**A. Ledgers** — every `horizons/horizon-*-roadmap.status.json` and every one under
`archive/retired/`, within `--since`. For each phase row, emit one `RetroEvent`
([../schemas/planning.md](../schemas/planning.md)) per item:

| Ledger fact | Event `kind` | `what` | `resolution` |
|---|---|---|---|
| each `failures[]` entry, `kind: gate` | `gate-fail` | `gate` + `detail` | `resolvedBy` + `resolution`, or none if open |
| each `failures[]` entry, `kind: grade` | `grade-fail` | `dimensionIds` + `detail` | same |
| each `failures[]` entry, `kind: replan-required` / `amendment-budget` | `replan-required` | `detail` | same |
| each `failures[]` entry, `kind: rethink` (v5.21) | `rethink` | `detail` (the candid biggest worry) | `resolvedBy` (`redo` / `replan` / `kept`) + `resolution`, or none if open |
| each `failures[]` entry, `kind: grader-unavailable` | — skip: tooling outage, not a project issue | | |
| `status: blocked`, `blockedReason` starts `REPLAN_REQUIRED: ` | `replan-required` | the reason | the horizon's later `replanned` line in `state.md`, if any |
| `status: blocked`, `blockedReason` starts `GRADER_UNAVAILABLE: ` | — skip: tooling outage, not a project issue | | |
| `status: blocked`, anything else | `blocked` | `blockedReason` | none — still open |
| `gradeResult.dimensionScores[]` with `pass: false` | `grade-fail` | `dimensionId` + its `evidence` | `override` if present, else none |
| `attempts` ≥ 2 on a row now `done` | `retried` | `notes` (the only surviving account of what failed) | "passed on attempt <n>" |
| each `amendments[]` entry | `amendment` | changed field names + `reason` | the `after` values, summarized |
| `override` present | `override` | `dimensionIds` + `reason` | "accepted by user" |
| `unplannedFiles` non-empty | `unplanned-files` | the paths | none |
| `compensationInvoked: true` | `compensation` | `notes` | none |
| `status: superseded` / `dropped` | `abandoned` | `notes` | the superseding horizon, if named |

**One failure, one event.** A row with a `failures` array already holds its full history, so for
that row take the `failures` rows above and **skip** the `blocked`, `replan-required`, `grade-fail`
and `retried` rows below — they would count the same failure a second time. Rows without `failures`
(written before v5.13) use the rows below, which see only the row's final state.

Also collect every distinct `gateRun` string — the repo's real gate commands, which Step 3 needs to
write a hook that runs the right thing.

**B. Memory files** — read whole, plus their `archive/` counterparts:

- `blockers.md` (+ `archive/blockers-resolved.md`): one `blocker` event per line; `resolution` is the
  `— resolved …` suffix when present.
- `state.md` (+ `archive/state-through-horizon-*.md`): one event per `replanned` and `superseded`
  line (`kind: replanned` / `abandoned`); note amendment/override counts on `completed` lines.
- `discoveries.md` (+ `archive/discoveries-landed.md`): one `discovery` event per entry — a fact the
  plan didn't know. These matter as a group: the same `<area>` surprising three horizons is a pattern.
- `decisions.md`: **not** events. Read in full as the list of rules that already exist — except
  each `rethink-overruled:` line (v5.21), which is one `rethink-overruled` event (`what`: what the
  candid review objected to; `resolution`: the user's reason).
- **Overruled Rethinks that came back (v5.21).** For every `rethink-overruled` event, and every
  `rethink` event resolved `kept`, look in the *later* horizons' events for a failure, discovery,
  replan or blocker in the same area as the objection. Report the two counts in `RETRO.md`:
  `overruled Rethinks: <n>, later became a problem: <k>` with each matched pair listed. A high
  `k` means the candid review should be trusted more; Rethinks that were overruled and never
  came back point to a too-strict question in `candid.md` — say which one.
- `docs/roadmaps/LESSONS.md` (repo-wide), when present: **not** events — read as existing rules,
  so a pattern already covered by a lesson is reported as "lesson L<n> exists but did not stop it"
  rather than suggested again. A pattern repeated across projects may be offered as a new lesson
  (`candid.md` § Lessons file).
- `horizons/*.review.md`, if any: `not-grounded` / `needs-revision` verdict lines as `review` events.

**C. Enforcement inventory** — what already guards this repo, so nothing is suggested twice and every
snippet targets a mechanism that exists. Existence checks and a shallow read only:
`.claude/settings.json` and `.claude/settings.local.json` (`hooks` key), `.husky/`, `lefthook.yml`,
`.pre-commit-config.yaml`, `package.json` `scripts` names (or `Makefile` / `justfile` targets), which
lint/typecheck configs exist, `.github/workflows/` file names, and whether `CLAUDE.md` exists.

Write `{ events, gateCommands, enforcementInventory }` to
`docs/roadmaps/.tmp/<slug>/retro-events.json` (§ S3). Give every event a stable `ref`
(`h<NN>/<phaseId>/<kind>/<n>` for ledger events, `<file>:<line>` for memory events).

**What older ledgers cannot tell you — say it in the report.** Rows written from v5.13 on carry a
`failures` history, so every red gate and failing grade is counted even when it was fixed in the same
turn. A row written before that keeps only the *last* `gradeResult` and the *current*
`blockedReason`; a failure retried into a pass survives there only as `attempts` and whatever `notes`
says. State how many rows in scope have no `failures` history and how many `retried` events had an
unrecoverable cause — for those horizons RETRO under-counts issues that were fixed quickly.

## Step 2 — is there enough history? (mechanical)

Stop here, with a one-paragraph report and **no Agent call and no `RETRO.md`**, when either holds:

- fewer than **2 horizons** have a ledger with at least one executed phase; or
- fewer than **4 events** were collected in total.

That is a clean result — "not enough history to tell a pattern from an incident" — not a failure.
Print the event counts by `kind` so the user sees what was looked at.

## Step 3 — find patterns and propose guards (one Agent call, `general-purpose`)

Use the **Retro Patterns** prompt ([../prompts/retro-patterns.md](../prompts/retro-patterns.md)),
passing the scratch file path, the `decisions.md` path, and the user's hint if any. It returns
`RetroFindings` ([../schemas/planning.md](../schemas/planning.md)). Validate; on malformed output
retry once (§ S3), then stop and report.

## Step 4 — check the findings (mechanical, no LLM)

Apply in order; every drop is listed in the report with its reason:

1. **Refs resolve.** Drop any `occurrences[].ref` that is not an event `ref` in the scratch file.
2. **The count holds.** Drop a pattern left with fewer than 2 occurrences or spanning fewer than 2
   distinct phases — move it to `oneOffs`.
3. **Determinism is real.** A suggestion marked `deterministic` must carry a non-empty `check` that
   names a command, rule id, or match expression. If it doesn't, relabel it `advisory`.
4. **Snippets parse.** A `claude-hook` snippet must be valid JSON shaped as a `hooks` fragment for
   `.claude/settings.json`; check with `jq empty`. On failure, keep the pattern, drop the snippet, and
   say the snippet was malformed.
5. **Not already enforced.** If the inventory shows the same guard already exists (same command in a
   hook, same lint rule on), keep the pattern and replace the suggestion with the note "already
   guarded by <mechanism> — and it still recurred", which is a more useful finding than a duplicate
   rule.
6. **Cap.** Keep at most **7** patterns, ordered by `occurrences` count, then by how many horizons
   they span. Say how many were cut.

## Step 5 — write `RETRO.md` (no LLM)

Write `docs/roadmaps/<project-slug>/RETRO.md`, **overwriting** — like `MAP.md`, it describes the
project as of now. Structure, in order:

1. **Header** — date, horizons covered, event counts by kind, and the older-ledger caveat from Step 1 when any row in scope lacks `failures`.
2. **Summary table** — one row per pattern: name, occurrences, horizons, suggested guard, enforcement
   (`deterministic` / `advisory` / `none`).
3. **One section per pattern:**
   - *What kept happening* — plain language, naming the actual work.
   - *Where* — each occurrence: horizon, phase name, one line, its `ref`.
   - *How it was resolved each time* — and whether the resolutions agree. Resolutions that differ
     each time are themselves a finding: nobody settled it.
   - *Likely cause* — marked as the subagent's inference, not a fact.
   - *Suggested guard* — type, where it goes, the ready-to-paste snippet, what it checks, which past
     occurrences it would have caught, and its false-positive risk.
4. **Already guarded but recurring** — patterns from Step 4.5.
5. **One-offs** — incidents that did not repeat, one line each, no suggestion.
6. **How to apply** — per suggestion type: a `claude-hook` goes into `.claude/settings.json` (the
   `/update-config` skill does this safely); a `git-hook` / `lint-rule` / `ci-gate` is an ordinary
   repo change best run through PLAN; a `decision-rule` can be bound in Step 6.

Delete the scratch directory (§ S3).

## Step 6 — offer to bind planning rules (optional, confirmation required)

Only when at least one surviving suggestion has type `decision-rule`. One `AskUserQuestion`
(§ S4, `multiSelect: true`) listing those rules in plain language. For each rule the user selects,
append one line to `decisions.md` in its standard shape
(`- <ISO date> | horizon <latest N> | <rule> — because <pattern, with occurrence count>`), ≤240
characters, deduped — after which every later PLAN run reads it as binding. Selecting nothing is a
normal outcome. Never ask about, or apply, any other suggestion type.

RETRO writes **no** `state.md` line: a retrospective is not a horizon event, and `state.md`'s status
values are a closed set.

## What "done" looks like (RETRO mode)

- `RETRO.md` written, or a plain "not enough history" report with event counts.
- Every pattern carries ≥2 resolvable occurrences; every `deterministic` label has a concrete check.
- Roadmaps, ledgers, `vision.md`, `state.md`, `discoveries.md`, `blockers.md`, `archive/`, and the
  repository itself are byte-for-byte unchanged; `decisions.md` changed only by confirmed Step 6 lines.
- Chat summary: the patterns in one line each, the single guard most worth adopting first and why,
  and the path to `RETRO.md`.

## What RETRO must not do

- Report a pattern from one occurrence, or from the feeling that something "comes up a lot".
- Call a suggestion deterministic when it depends on a model reading and judging.
- Install, edit, or enable any hook, config, or `CLAUDE.md`.
- Compact, mark, archive, or otherwise modify a memory file, or edit a ledger.
- Read the repository's source or run Discovery, the gates, or any grading.
- Blame a phase or re-grade past work — a retrospective explains recurrence, it does not reopen
  `done` phases.
- Suggest a guard for a `GRADER_UNAVAILABLE` stop, or for a change of direction the user chose
  (`superseded` by decision is not a defect).

## Tone

Report what the records show, with counts. "No recurring pattern found across 5 horizons" is a good
result and is said plainly — do not inflate one-offs into patterns to have something to deliver. When
a rule would be noisy, say so next to it: a guard that fires on every commit and is right one time in
ten gets disabled, and then guards nothing.


**v5-11:** treat `missed-prereq:` lines in `discoveries.md` as a first-class pattern source — group them by kind and propose additions to Stage 1.6 / the Discovery `needs:` checklist.
