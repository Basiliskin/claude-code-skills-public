# PLAN — Stage 4, assembly and Stage 5 (rubrics and the quality gate)

Part of PLAN mode — read it when Stage 3.4 (and Stage 3.5, if it runs) is done, not before. Starts from [plan.md](plan.md), whose
rules (orchestration, call budget, path choice, § S1/S3/S4/Honesty) still apply.

**Read at this point too:** the `RubricDimension`, `RoadmapPhase` and `Roadmap` sections of [../schemas/execution.md](../schemas/execution.md), the `CriticIssue`, `VerifyVerdict` and `HealerOutput` sections of [../schemas/planning.md](../schemas/planning.md), and the "minScore table" section of [../rubric.md](../rubric.md) only — the critic reads the full rubric itself.

### Stage 4 — Invent per-phase rubrics (one call for the whole horizon)

**One Agent call total**, not one per phase. Write the kept phase set to its scratch file first
(§ S3), then run the **candidate search** (v5.20, mechanical, from the repo root):
`python3 <skill>/scripts/plancheck.py candidates docs/roadmaps/.tmp/<slug>/stage3-kept-phases.json
--out docs/roadmaps/.tmp/<slug>/stage4-candidates.json` — the files that use a code name each phase
mentions but are not in its `filesAffected`. Then make a single `general-purpose` call with the
**Invent Rubrics** prompt (`prompts/invent-rubrics.md`) (inject the phases *file path* + objective +
domain shape + ubiquitous language + the Step 0.5 guards file path + the candidates file path +
`acceptanceCriteria` if supplied). **This helper reads the repo (v5.20):** it opens the code a rubric
line describes and cites it, judges each candidate file, and traces values that cross layers.

Why: rubrics written without the code guessed at status codes, selectors and stub replies (41
mismatches in one past project); phases missed the callers, tests and maps of what they changed (59
unplanned-file events); and values were dropped by a schema or helper nobody listed (16). It returns
`{ rubrics: { "<phaseId>": { rubric: [3..6 dimensions], healerHint: string }, ... } }` — one entry per
kept phase.

A horizon is at most 7 phases, and rubric dimensions are heavily stereotyped across the phases of one
roadmap, so judging them together costs roughly one call's context instead of N and makes the set more
coherent: the model can see that it is about to give three phases the same dimension and sharpen them
apart. Fanning out bought latency, never tokens.

**Validate the mapping before merging.** Every kept phase id must appear exactly once as a key, and no
key may name a phase that isn't in the kept set. On a mismatch, retry the call once with the missing
or extra ids named (the § S3 single-retry budget). If it fails again, generate the missing phases'
rubrics with one further call scoped to just those phases, and if *that* fails, stop and report —
never ship a phase with no rubric, and never copy another phase's rubric onto it.

**Watch for flattening.** One call over all phases risks near-duplicate rubrics. After merging, check
mechanically: if any two phases share more than half their `dimensionId`s *and* those shared
dimensions' `passCriteria` are byte-identical, the call flattened. Retry once with those phase ids
named and "these phases received interchangeable rubrics — give each dimensions grounded in that
phase's own deliverable". If still flat, keep them and record it as a Stage 3.4-style note in the
final report; the `testable-rubrics` dimension at the gate will score it.

**Drop paperwork dimensions — mechanical, no call.** After merging, remove any `passCriteria` bullet
whose only named artifact is a project-memory file (`discoveries.md`, `decisions.md`, `blockers.md`,
`state.md`) or the roadmap / ledger itself, and remove a dimension left with no bullets — provided
the phase keeps at least 3 dimensions (the `Roadmap` shape requires 3–6; when dropping would go below
3, keep the dimension and record it in the final report instead). Evidence a phase must leave is a
file a command can check, never the wording of a memory line. State
`rubrics: <n> paperwork bullets dropped, <d> dimensions removed`.

This rubric is not just documentation — EXECUTE/VERIFY grades the finished deliverable against exactly these dimensions, so a
vague or ungrounded rubric here becomes an execution-time problem later.

If `acceptanceCriteria` were supplied, at least one rubric dimension must be derived from them
directly rather than invented — the rubric must not silently override the caller's stated bar with
the planner's architectural preferences. The reverse failure is just as real: if honoring a supplied
criterion would mean dropping a rubric dimension that guards a known security or correctness
invariant, keep both — do not let the caller's criteria silently delete the safeguard. Flag the
conflict in that dimension's `ruleStatement` so it is visible at the gate.

**Calibrate the scale, or the gate stops discriminating** — a rubric everything passes at full marks
is measuring nothing. Two requirements on every invented dimension, enforced in the Stage 4 prompt
and spot-checked here:
- `failureExamples` must include at least one **plausible-implementation** failure — a way a
  competent developer's honest attempt would still miss this bar — not only an absurd one ("the file
  is empty"). A dimension whose only failure mode is "they didn't do it" is a restatement of the
  goal; drop it.
- `minScore` is the bar for *acceptable*, not for *perfect*. The prompt states the calibration
  explicitly: 10 means no reviewer could ask for more; 8 is the expected score for a competent,
  complete implementation. Grading (Stage V steps 4–5, `prompts/verify-phase.md`) is given the same calibration.

Merge each entry into its skeleton by `id` to form `RoadmapPhase` objects.

**Fold in the repo findings — mechanical, no call (v5.20).** From the same output:
- **Candidates.** Every candidate in `stage4-candidates.json` must appear in that phase's
  `fileAdditions` or `ruledOut`; one missing is treated like a missing rubric (the same retry). Append
  each `fileAdditions` path to the phase's `filesAffected` with its `why` as the annotation
  (`<path> (caller of X — update the call)`). These are small fixes — no question to the user.
- **Value hops.** For each `valueHops` hop with `carries: false`, the path is already in
  `fileAdditions`; also append one `changes` bullet: "Pass `<value>` through `<file>`, which drops it
  today." State `repo: <a> files added, <r> ruled out, <h> dropping hops fixed`.
- **Citations.** Write `citations` to `stage4-citations.json` and run `python3 <skill>/scripts/plancheck.py
  citations docs/roadmaps/.tmp/<slug>/stage4-citations.json`. A rubric statement about how existing code
  behaves that has no citation also fails. On any failure, retry the call **once**, scoped to the
  phases with failures, naming each failed citation. Still failing → delete that `passCriteria` bullet
  (and a dimension left with none), provided the phase keeps at least 3 dimensions — otherwise keep it
  and report it — and state `citations: <c> confirmed, <d> bullets dropped after retry`.
- **Limits again.** Re-run `plancheck.py limits` on the merged phases when `fileAdditions` added a new
  file; a new collision goes to the Stage 5 healer as a `major` `respects-repo-guards` issue.

### Assemble the roadmap (no LLM call)

```json
{
  "task": "<task>",
  "analysis": { ... },
  "discoveryFindings": [ ... ],
  "repoGuards": [ ... ],
  "requiredMaterials": [ ... ],
  "phases": [ ... ],
  "successCriteria": [
    "<analysis.successDefinition>",
    "<phase.name>: <phase.expectedResult>"
  ],
  "deferred": [ "<analysis.outOfScope items, plus anything a phase pushed out>" ]
}
```

Before the gate, run these checks yourself — mechanical, no LLM:

- every `dependsOn` id exists; no cycles; `order` is consistent with dependencies
- for `business`-shaped phases only: layer direction is valid. Rank layers innermost-first
  (`domain`=3, `application`=2, `infrastructure`=1, `interface`=0; `cross-cutting` is exempt from
  ranking, it may depend on or be depended on by anything). A phase may only `dependsOn` a phase
  whose rank is **≥** its own. A phase depending on a strictly lower rank (e.g. `domain` dependsOn
  `infrastructure`) is a reversed arrow — fix it directly (re-point the dependency, or flag for
  Stage 3 re-run if unfixable mechanically) rather than spending a critic/verifier round-trip on it.
- every phase `boundedContext` appears in `ubiquitousLanguage` or the objective — soft check only: if
  it fails, add the missing term to `ubiquitousLanguage` yourself rather than treating it as a
  defect.
- every `requiredMaterials` entry is consumed by some phase's `inputs`
- `repoGuards` is the Step 0.5 inventory verbatim (`[]` when none was found); re-run the Stage 3
  guard check against the assembled phases — every `guardNotes` id resolves, every path-scoped
  collision has its note, no `changes` bullet bypasses a guard. A healed or patched phase can
  reintroduce a collision, so this runs again after the healer too.

Fix mechanical violations directly and note the fix. Send only judgement-level problems (is this
really one bounded context, is this port modeling right, does this phase actually deliver the
objective) to the critic.

### Stage 5 — Quality gate (critic → screen blockers → heal, ONE iteration)

**The gate runs once.** A second iteration is authorized only by the narrow escalation in step 7, and
a third never is. Self-critique's return falls off sharply after the first pass: iteration 1 catches
the real structural defects, while 2 and 3 mostly re-litigate wording and churn scores, at the price
of a full critic + verify + heal cycle each. The lite path has always capped at one pass; the full
path now does too, and what used to be spent on iterations 2–3 is spent instead on showing the user
the residual issues, which they can judge in seconds and the gate cannot.

1. **Critic** Agent call with the **Roadmap Critic** prompt (`prompts/roadmap-critic.md`). Substitute `{{roadmapFilePath}}` and
   `{{skillBaseDir}}` only: the prompt already tells the critic to read
   `{{skillBaseDir}}/rubric.md` in full and the **Critique** checklist section of
   `{{skillBaseDir}}/principles.md` for itself. Do not paste the rubric or the checklist into the
   prompt (§ S3). The prompt states plainly that dependency existence/cycles and layer
   direction were already checked mechanically — the critic must not re-litigate them and should
   treat any remaining `valid-dependencies` concern as necessarily semantic (e.g., "this dependency
   exists and points the right way, but the phase doesn't actually need it"). Returns
   `{ pass, summary, issues[] }`, one issue per rubric dimension, each with `severity`. The rubric
   always includes `domain-shape-fit` regardless of the claimed `domainShape` — the critic checks
   whether the phases' actual content (business nouns, rule-heavy goals) matches what `domainShape`
   claims. Any failure of this dimension is escalated to `blocker` by the orchestrator *regardless of
   the severity the critic assigned it* — a wrong `domainShape` silently switches off the protections
   this whole pipeline exists to apply, so it is treated with the same weight as a dependency cycle.
   `respects-repo-guards` is scored only when `repoGuards` is non-empty; unscored is not a failure.
2. Compute failing issues yourself: `pass === false` **or** `score < minScore`; an unmatched
   `dimensionId` also fails. The critic's `pass` is advisory.
3. **Screen blockers against their own quoted evidence — no Agent call.** The critic is now required
   to return an `evidenceQuote` with every `blocker`: the verbatim text out of the roadmap field at
   `evidencePath` that demonstrates the defect. Most false blockers die here, for free, because a
   critic objecting to something the roadmap doesn't say cannot produce the quote. For each blocker,
   check mechanically:
   - **No `evidenceQuote`, or `evidencePath` doesn't resolve to a real field** → the issue is not
     evidence-backed. Downgrade to `major` and note it; it still reaches the healer.
   - **The quote is not a substring of the field at `evidencePath`** (normalizing whitespace) → the
     critic paraphrased or invented it. **Discard the issue entirely** and record the discard in the
     gate report.
   - **The quote resolves and sits inside the roadmap's `deferred` array, or restates something
     `analysis.outOfScope` names** → discard; objecting to declared non-goals is the single most
     common false blocker.
   - **The quote resolves and the defect is visible in it** → confirmed. Send to the healer.
   State one line: `blockers: <n> raised, <d> discarded on evidence, <g> downgraded, <c> confirmed`.
4. **Verification call — at most one, and only for what the screen left undecided.** A blocker whose
   quote resolves but whose defect is a judgment call the quote alone doesn't settle goes into a
   single `general-purpose` call with the **Verify Blockers** prompt (`prompts/verify-blockers.md`), carrying *all* such issues at
   once. If the screen left none undecided — the common case — **make no call**. `major` issues never
   reach verification; they go straight to the healer (a `blocker` misleads the executor; a `major`
   costs rework the healer absorbs directly — see `CHANGELOG.md` items 1 and 6). If the caller says
   so explicitly ("verify major issues too"), honor it.
5. Route by severity: heal surviving (screened or verified) `blocker` issues and all `major` issues.
   Record surviving `minor` issues as accepted debt and do not heal them.
6. No surviving blocker/major issues → gate passed, done.
7. Otherwise **Healer** Agent call with the **Roadmap Healer** prompt (`prompts/roadmap-healer.md`): current roadmap as
   `{{roadmapJson}}`, surviving issues as `{{failingIssuesJson}}`. Returns the FULL corrected
   roadmap. The healer may not add phases no issue asked for, but **may split one phase into two, or
   merge two into one, when a surviving issue's `fixProposal` specifically calls for it** — e.g.
   "this phase spans two bounded contexts" is a request to split, not just to relabel.
   Splitting/merging in direct response to a named issue is a fix; adding unrelated phases is still
   forbidden growth. Must preserve `deferred` unless an issue names it.

   **Confirm scope-changing heals (v5-11).** Diff the healed roadmap against the pre-heal one. Small
   fixes (wording, contracts, file lists, rubric tweaks) are applied without asking. Any heal that
   adds/removes/splits/merges a phase, changes `deferred`, changes scope, or contradicts a
   `decisions.md` line is shown to the user as "I want to do X because Y. Okay?" in one
   `AskUserQuestion` round (≤3 items, recommended answer first). A rejected heal is reverted and
   its issue is reported as unresolved in step 8.

   **Escape hatch: the healer is a patcher, not a rewriter, and must say so when that's not enough.**
   If the surviving issues describe a decomposition that is broken at the structural level — more
   than patch/split/merge can fix (e.g. the whole phase set was cut along the wrong axis, or a
   `domain-shape-fit` blocker means Stage 3 ran under the wrong checklist entirely) — the healer
   returns `{ needsRedecomposition: true, reason: string, failingIssueIds: [...] }` instead of a
   patched roadmap. The orchestrator then re-runs **Stage 3** once (not the whole pipeline), feeding
   it the corrected `domainShape` if that was the cause plus the failing issues as extra constraints,
   regenerates Stage 4 for the new phase set (still one call), and re-enters the gate at step 1. This
   is the **only** thing that authorizes a second gate iteration, it may fire **at most once per
   roadmap**, and a `needsRedecomposition` returned on that second iteration is refused — fall through
   to step 8. Otherwise the healed roadmap is the deliverable: **do not re-run the critic on it.**
   Healing is patching against named issues, and re-scoring a patch is what the removed iterations 2–3
   were spending their budget on. Record what was healed and go to step 8.
8. **Close the gate honestly.** The run ends after one iteration (or two, if the re-decomposition
   escape hatch fired). Keep the roadmap as it stands and report, per **§ Honesty**:
   - every issue healed, every issue discarded on evidence with why, and every unresolved `major` or
     `minor` issue carried as accepted debt, each in one plain line;
   - a bail-out note if the critic was malformed after retry, the healer failed after retry, or the
     re-decomposition fired and still failed — in those cases keep the best roadmap so far and say so.

   **Do not offer to "run the gate again" as a fix, and do not run it again unprompted.** If the
   residual issues look serious to the user, the right next move is REVIEW mode (a fresh read-only
   pass with repository access, which a second critic iteration does not have) or REPLAN — both of
   which see something the gate has already seen twice and cannot.


When the gate closes, read [plan-output.md](plan-output.md).
