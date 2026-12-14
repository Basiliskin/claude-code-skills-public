# Shared conventions — dima-plan-roadmap-ddd-v5-8-manual

Split out of `SKILL.md` in v5.12 so that modes which need none of it (SETUP, COMPRESS, MAP, RETIRE,
REVISE-VISION) don't pay for it on every invocation. **Read only the sections your mode file names**;
each mode's "Reads conventions" row in `SKILL.md`'s dispatch table lists them. Mode files refer to
these by id (`§ S1` … `§ S4`, `§ Honesty`).

## § S1 — Resolve the project and read its memory

**Project slug (mechanical, no LLM).** Derive the kebab-case project slug: ≤6 words from the task
text. When this run continues an existing project, prefer that project's already-established slug so a
differently-worded continuation task doesn't fork a second project directory. Check whether
`docs/roadmaps/<project-slug>/vision.md` exists — its presence is what makes this a continuation
rather than a fresh project. (COMPRESS / VERIFY / REPLAN / REVIEW resolve the slug from the roadmap
path instead: the project directory is two levels up from a `…/<project-slug>/horizons/…roadmap.json`
file. If a roadmap isn't in that layout, there is no project memory and it is not required.)

**Bounded read — run *after* the compaction step below, and state the total size you actually read:**
- `vision.md` — always in full (static, short by design). Never `vision.rev<n>.md`: superseded goal
  text is an audit trail for the user, and reading it back as if it were current is exactly the
  confusion REVISE-VISION exists to prevent.
- `decisions.md` — always in full. Binding decisions never expire.
- `state.md` — header plus the **last 6 horizon-level lines** only.
- `discoveries.md` — every entry **not** marked `[landed]`, newest first, capped at **60**.
- `blockers.md` — every entry **not** suffixed `— resolved`, capped at **40**.

**Compaction — run before any memory file is read, on every continuation, with a mandatory one-line
output.** Five passes over `state.md`, `discoveries.md`, `blockers.md`, **and** `decisions.md` (the
240-character cap applies to all four; a decision needing more than that needs an ADR, not a memory
line):

1. **Truncate, reserving room for the pointer.** For an entry longer than 240 characters: build the
   pointer first (` — see horizon-<NN> roadmap.md`, length P), cut the entry to `240 - P` characters,
   **back up to the last whitespace** so it doesn't end mid-token or inside a quoted string, then
   append the pointer — finished line ≤240 characters *including* the pointer. Never re-truncate a
   line that already ends with the pointer.
2. **Mark `[landed]` mechanically.** In `discoveries.md`, prefix `[landed]` to **every** entry whose
   `horizon <N>` is recorded `completed` in `state.md`. That is the whole test — no judgment about
   whether the repo "contains" the change. A slightly over-inclusive mechanical rule beats a precise
   one that never fires: a landed entry is skipped, not lost.
3. **Dedupe.** Drop an entry byte-identical to one already in the file (ignoring the date field).
   Apply this on every append too, not only during compaction — see the memory-writes table in
   `schemas/execution.md`.
4. **Archive.** If a file still exceeds 400 lines, move everything older than the last 4 horizons to
   `docs/roadmaps/<project-slug>/archive/<file>-through-horizon-<NN>.md`, leaving one pointer line at
   the top of the live file. No stage ever reads `archive/`; it exists so nothing is lost.
5. **Report.** One line: `memory: <t> truncated, <l> marked landed, <d> deduped, <a> archived,
   <KB> read`, or `memory clean` if every count is zero. **Not optional** — its absence means the
   step didn't run.

## § S2 — Resolve and reconcile a roadmap + ledger

1. Read and schema-validate `<roadmap-file>` against the `Roadmap` shape in [schemas/execution.md](schemas/execution.md).
   On failure, stop and report which field is wrong — do not guess at a corrected shape, and never
   operate on a file that isn't a roadmap.
2. Read `<roadmap-file-without-extension>.status.json` (the `ExecutionLedger`) if it exists. If it
   doesn't and the mode needs one, create it fresh with one `not-started` `PhaseExecutionStatus` row
   per `Roadmap.phases[]`, in roadmap order. (REVIEW treats the ledger as optional; it never creates
   one.)
   **Ledger restore check.** If the ledger fails to parse, and
   `<roadmap-file-without-extension>.status.last_good.json` exists and parses, stop and tell the user
   the ledger is corrupt and the last good copy is available — restore it only on their confirmation.
   Never recreate a fresh ledger over a corrupt one.
3. **Reconcile — stop conditions.** If the ledger's phase ids don't match the roadmap's 1:1 (the
   roadmap was re-planned after execution started), or `roadmapRevision` is behind the roadmap, stop
   and report the mismatch — do not silently drop or renumber rows. If a row says `done` but a quick
   check of the deliverable files it should have produced (per that phase's `expectedResult`) shows
   nothing there, stop and reconcile with the user before proceeding.
4. **Detect the project directory.** If `<roadmap-file>` lives under
   `docs/roadmaps/<project-slug>/horizons/`, this horizon belongs to a project with memory files one
   level up — note the slug, and read its memory per **§ S1** (bounded read + compaction) when the
   mode needs it. If the roadmap isn't in that layout, proceed with no project memory; it is additive,
   not required.
5. **Resolve the sub-verb and fix the phase budget — state it in the one-line status.** Scan the skill
   args for a literal `--phase <id>`, `--retry <id>`, `--all`, or `--status`; anything else (including
   `--next`, `--continue`, or no verb at all) is the default. **Phase budget = 1 for every verb except
   `--all`** ("all remaining" for `--all`). Say which verb resolved and the budget before doing any
   work. If the budget is 1, you will run the mode's per-phase stage once and then stop — decide that
   now, not after you see how the first phase went. `--all` is **never inferred** — not from "continue
   the roadmap", "finish it", "keep going", an eligible next phase, a tiny next phase, time pressure,
   or your own read of what the user wants. Only the literal token authorizes multi-phase work.
6. State the resolved roadmap task, phase count, and current ledger status counts (`done` /
   `awaiting-verification` / `blocked` / `not-started`) in one line before continuing.

**Ledger writes (every mode that writes the ledger).** Never overwrite `.status.json` in place:
1. write the new content to `<ledger>.tmp`;
2. check it parses (`jq empty <ledger>.tmp`, or `node -e 'JSON.parse(require("fs").readFileSync(process.argv[1]))' <ledger>.tmp` when `jq` is absent);
3. on success, copy the current `.status.json` (if it exists and parses) to `.status.last_good.json`,
   then `mv <ledger>.tmp <ledger>`; on failure, delete the tmp file, fix the JSON, and retry — the
   live ledger is never replaced by unparseable content.
This is one shell command per write and costs no model tokens beyond it.

**Retry cap (shared by EXECUTE and VERIFY `--retry`).** Both `--retry` verbs increment the row's
`attempts`. If `attempts` is already **3 or more** and the row's current `blockedReason` names
essentially the same failure as the one recorded before the last retry (same dimension, same
missing API, same failing gate), refuse the retry: say it has failed the same way repeatedly and
point to REPLAN mode. Record the refusal in `notes`. The user may override with an explicit
instruction in the same message ("retry anyway"); that is never inferred.

**Phase amendment rules (shared by EXECUTE and REPLAN).** An **amendment** applies when a phase's
*contract* is wrong but the horizon's objective still stands — a path in `filesAffected` moved, an
`inputs` entry names a shape the dependency phase actually emits differently, `expectedResult` names
an artifact that turns out to be two, the real work is smaller than the phase assumed.
- Write a `PhaseAmendment` (see [schemas/execution.md](schemas/execution.md)) into the **ledger** — `phaseId`, `at`,
  `reason`, and a before/after of each changed contract field. The roadmap JSON stays immutable; the
  amendment is the diff on top of it, as the ledger is the progress on top of it.
- Amend only `inputs`, `filesAffected`, `changes`, and `expectedResult`, and only for that one phase.
  `goal`, `boundedContext`, `layer`, `dependsOn`, and `rubric` are **not** amendable — a change to
  any of those is a planning decision and belongs in REPLAN mode.
- If `expectedResult` changed materially, VERIFY grades against the amended `expectedResult` with the
  phase's existing rubric (EXECUTE never grades); name the amendment in the ledger `notes` so VERIFY sees it. A rubric
  dimension the amended deliverable can no longer satisfy is *not* an amendment — it is the signal
  that this is REPLAN territory.
- **Budget: at most 2 amendments per phase and 3 per horizon**, counted across EXECUTE and REPLAN
  together. Past that, stop with `REPLAN_REQUIRED` and say the budget is what triggered it.
- Amendments are additive to the ledger and never delete history; the roadmap `.md` twin is not
  rewritten. Every amendment is listed in the phase's final report and the horizon-closure `state.md`
  line.

## § S3 — Subagent calls and scratch files

- Reasoning-only stages use `subagent_type: general-purpose` and must NOT edit files — they may
  `Read` the scratch files and skill reference files named in their prompt. A stage that needs real
  repository read access (Discovery, the REVIEW reality check) uses `subagent_type: Explore` and must
  not write or edit anything either.
- Build each subagent prompt from the matching template in `prompts/` (index: [prompts.md](prompts.md)) — read that one file when you make the call, never the whole set, substitute the
  placeholders, and append the stage's exact JSON shape from [schemas/planning.md](schemas/planning.md) (or [schemas/execution.md](schemas/execution.md) for a roadmap-resident shape) plus: "Your
  final message must be ONLY the raw JSON object — no markdown fences, no commentary." (An `Explore`
  stage arrives at that JSON by reading files first, not by pure reasoning.)
- After each stage, validate the returned JSON yourself against the shape in [schemas/planning.md](schemas/planning.md).
  On malformed output, retry that stage's Agent call ONCE with the validation error appended; if it
  fails again, stop and report which stage failed.
- **File-backed handoff, not inline re-embedding.** As soon as a stage's output validates, write it to
  the scratch path named in [schemas/planning.md](schemas/planning.md)'s "Scratch file naming" section, under
  `docs/roadmaps/.tmp/<slug>/`. Every downstream prompt that needs it passes the **file path**, not
  the JSON — the prompt tells the subagent to `Read` that file first. This applies to any payload that
  is (a) a full stage output larger than a few lines, or (b) reused across more than one downstream
  call (the assembled/healed roadmap above all). Small, single-use, already-scoped values stay inline:
  `{{phaseJson}}`, `{{issueJson}}`, `{{failingIssuesJson}}`. File-path references: `{{analysisJson}}`,
  `{{discoveryFindingsJson}}`, `{{materialsJson}}`, and every `{{roadmapJson}}`.
- **Checklists and rubric are referenced, not pasted.** There is no rendering placeholder for them.
  Substitute `{{skillBaseDir}}` with the skill's own base directory; the prompt already names which
  file and which section the subagent must read for itself (e.g. "read the Scoping checklist section
  of `{{skillBaseDir}}/principles.md`", or `{{skillBaseDir}}/rubric.md` in full for the critic).
  Never inline the checklist or rubric text into a prompt — pass the path and let the subagent read
  it, so that content is spent in the subagent's context, not the orchestrator's.
- Delete the `docs/roadmaps/.tmp/<slug>/` scratch directory once the mode's deliverable is written.

## § S4 — Readability rules for questions and summaries

The user must understand every `AskUserQuestion` and every summary without knowing this skill's
vocabulary. Apply all of:

- **Question text:** one concrete sentence naming *this* task, not a template. Good: "This roadmap is
  for adding CSV export — should the existing PDF export code be refactored too, or left alone?" Bad:
  "What is explicitly out of scope?"
- **Options:** 2–4 of them, each a short plain-language phrase (≤ ~6 words) a non-expert reads at a
  glance. Put the option you'd otherwise assume **first** and append " (Recommended)" to its label.
  Never use skill-internal terms in a label — no "bounded context", "blast radius", "Discovery stage",
  "horizon", "lite/full path". Say "just this feature", "also clean up nearby code", "prototype
  quality", "production-ready with tests", "brand-new code", "changing an existing app".
- **`description` per option:** one sentence on what choosing it changes about the plan, in outcome
  terms ("Adds a phase for data migration and a rollback step"), not pipeline terms ("Runs Stage 2").
- Rely on the built-in "Other" choice for escape; don't add a "something else" option yourself.
- After the answers come back, restate each choice in one plain line before continuing.
- Gloss every skill term on first use in any report or chat summary.

## § Honesty — the shared tone standard

`blocked` means the deliverable does not yet satisfy its own rubric — stated plainly with which
dimension and why, never softened into "mostly done". A phase marked `done` is a claim the repo's
real gates back up, not a best-effort summary. A REVIEW verdict is a claim the reality check and the
rubric both back up, not a skim. State clearly when `--all` stopped early and on which phase, so the
user isn't left guessing.
