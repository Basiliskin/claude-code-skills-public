# Shared conventions — dima-plan-roadmap-ddd-v5-11

Split out of `SKILL.md` in v5.12 so that modes which need none of it (SETUP, COMPRESS, MAP, RETIRE,
REVISE-VISION, RETRO) don't pay for it on every invocation. **Read only the sections your mode file names**;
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

**Brief read — PLAN uses this instead of the bounded read (v5.18).** On a long-running project the
bounded read below put ~60 KB of memory (`decisions.md` alone reached 61 KB at horizon 61) into the
orchestrator's window before any planning began. PLAN now never opens a memory file whole:

1. Compaction runs as a script, before anything is read:
   `python3 <skill base dir>/scripts/memory.py compact docs/roadmaps/<project-slug>` — its one
   printed line *is* the mandatory compaction report (`memory: … live` / `memory clean (…)`).
2. One `general-purpose` call reads every memory file in full,
   inventories the repo's guards and returns a `MemoryBrief` (`schemas/planning.md`), filed at
   `docs/roadmaps/.tmp/<slug>/stage0-brief.json` (§ S3). That brief is PLAN's memory. Its prompt is
   a launcher — "Read `<skill base dir>/prompts/memory-brief.md` and follow the fenced instructions,
   with task = …, projectDir = …, skillBaseDir = …" — never the template pasted in, so the template
   is spent in the helper's context.
3. **Decisions stay binding — every one of them.** What changed is who reads them: the helper reads
   them all and returns each that could constrain the task, verbatim. When a later stage raises a
   question the brief does not answer, `grep -i -F '<term>' decisions.md` for it (the same targeted
   lookup EXECUTE uses). A hit is binding exactly as before.
4. State one line: `memory: brief — <d> decisions (<od> not returned), <b> open questions, <g> guards`.

If the brief call fails validation twice, fall back to the bounded read below and say so.

**Bounded read — the modes other than PLAN, EXECUTE and VERIFY that read memory; run *after* the
compaction step below (`scripts/memory.py compact`), and state the total size you actually read:**
- `vision.md` — always in full (static, short by design). Never `vision.rev<n>.md`: superseded goal
  text is an audit trail for the user, and reading it back as if it were current is exactly the
  confusion REVISE-VISION exists to prevent.
- `decisions.md` — always in full. Binding decisions never expire.
- `state.md` — header plus the **last 6 horizon-level lines** only.
- `discoveries.md` — every entry **not** marked `[landed]`, newest first, capped at **60**.
- `blockers.md` — every entry **not** suffixed `— resolved`, capped at **40**.

**Compaction — run before any memory file is read, on every continuation, with a mandatory one-line
output. `scripts/memory.py compact <project dir>` does all five passes mechanically and prints the
report; run it rather than editing the files by hand. The passes, for reference:** Five passes over `state.md`, `discoveries.md`, `blockers.md`, **and** `decisions.md` (the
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
   `schemas/memory.md`.
4. **Archive.** If a file still exceeds 400 lines, move everything older than the last 4 horizons to
   `docs/roadmaps/<project-slug>/archive/<file>-through-horizon-<NN>.md`, leaving one pointer line at
   the top of the live file. `decisions.md` is never archived (binding; COMPRESS keeps the same rule). No planning or execution stage ever reads `archive/` (RETRO mode, which studies history, is the one exception); it exists so nothing is lost.
5. **Report.** One line: `memory: <t> truncated, <l> marked landed, <d> deduped, <a> archived,
   <KB> read`, or `memory clean` if every count is zero. **Not optional** — its absence means the
   step didn't run.

**Scoped read — EXECUTE and VERIFY use this instead of the bounded read, and never run compaction.**
PLAN read every binding decision and open question when it wrote the phase contracts, and compacts
the files once per horizon; a phase run only needs what its own horizon recorded. Never open a memory
file whole in these modes — each line below is one shell command whose output is all you read
(`<N>` is this roadmap's horizon number, from its file name):

- decisions: `grep -F '| horizon <N> |' decisions.md`
- discoveries: `grep -F '| horizon <N> |' discoveries.md | grep -v '^- \[landed\]'`
- blockers: `grep -F '| horizon <N> |' blockers.md | grep -v -e '— resolved'`
- `vision.md`, `state.md`: not read. Horizon closure appends its one `state.md` line without reading
  the file.
- **One targeted lookup when the phase needs it**, not a full read: if the phase contract or the code
  raises a question an earlier horizon may have settled, `grep -i -F '<term>' decisions.md` for that
  term (a module, tool or rule name from the phase's `filesAffected` / `changes`). A hit is binding,
  exactly as before.
- Appends dedupe with `grep -F -c -e '<entry text>' <file>` before writing (`-e`: every entry starts with `- `) — no read needed.

State one line: `memory: scoped to horizon <N> — <d> decisions, <f> discoveries, <b> open questions`.

## § S2 — Resolve and reconcile a roadmap + ledger

**Scoped roadmap read — EXECUTE and VERIFY.** A roadmap plus its ledger runs to 200KB and a phase
run needs one phase of it. Never open either file whole in these modes; run

`python3 <skill base dir>/scripts/phase.py <roadmap-file> --mode <execute|verify> [--phase <id>] [--status]`

and read its output instead. It does steps 1, 2 (parse and restore check), 3 (id and revision
match) and 6 mechanically, then prints the selected phase's full contract, its ledger row, the
`repoGuards`, and the discovery findings on the phase's files. A `STOP (<code>)` line is that
step's stop condition — report it as the step says. With `--retry <id>`, pass `--phase <id>`. The
"`done` but nothing on disk" check in step 3, creating a missing ledger in step 2, and steps 4–5
stay yours. For a top-level field the script names as not printed, pull that one field with `jq`
when the phase needs it. Ledger writes below are unchanged; do them with `jq` or a short script
on the file, without reading it into context.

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
   level up — note the slug, and read its memory per **§ S1** when the mode needs it: the **scoped
   read** for EXECUTE and VERIFY, the bounded read + compaction for every other mode. If the roadmap isn't in that layout, proceed with no project memory; it is additive,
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
   live ledger is never replaced by unparseable content;
4. **check it (v5.20):** `python3 <skill>/scripts/phase.py <roadmap> --check-ledger --phase <id of the
   row just written>` — once per changed row when a write changes several (REPLAN). Exit 6 means the row breaks the ledger shape or shows a failure that was never
   recorded — e.g. `attempts` 2 with no `failures` entry, a failing `gradeResult` with no `grade`
   failure, a `done` row with an unresolved failure. Fix the row (append the missing `PhaseFailure`,
   fill `resolvedBy` / `resolution`, use the schema's field names) and write again; never continue a
   mode past a failed check. Other rows and the top level only warn, so ledgers written by older
   versions are still read as they are.
This is two shell commands per write and costs no model tokens beyond them.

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

## § S4 — Readability rules for questions and summaries (v5.17.2: plain, not just short)

The user must understand every `AskUserQuestion` **in five seconds**, without knowing this skill's
vocabulary **or the code you have been reading**. The dialog may hide earlier chat text, so each
question must stand alone. **Clear beats short:** a full plain sentence of 30 words beats a
15-word telegram. Short-but-cryptic is the main failure (v5.17.1 user report, see Bad example).

**Shape of every question — symptom → ask:**
`<what is going wrong or what is open, in user-visible terms>. <the yes/no or A/B ask>?`
Option labels then **answer that exact ask** (e.g. "Yes, allow it" / "No, keep it strict"), so the
user can match label to question without decoding.

| Field | Limit | Holds |
|---|---|---|
| `header` chip | ≤ 12 chars | a topic the user recognises: `Word check`, `Scope`, `Next step` — never a code identifier or a fragment like `seeded word` |
| `question` | ≤ 35 words, 1–2 **complete** sentences | symptom → ask, naming *this* task |
| option `label` | ≤ 6 words | a direct answer to the ask, readable on its own |
| option `description` | ≤ 18 words, 1 complete sentence | what the user will notice afterwards; the trade-off |
| option `preview` | ≤ 6 lines, `Key: value` form | only for comparing rich options (see below) |

**No shorthand.** In question, label, description and chip:
- No code identifiers, ids, flags, file names, field names or internal check/step names
  (`seeded-N`, `retry`, `chapter-plan check`, `thread notes`) unless the user typed that word
  themselves this session. Describe what the thing **does** instead ("the step that re-writes notes").
- No fragment openers (`Switch on:`, `Re:`, `Context:`), no dropped verbs or articles, no `;`-joined
  half-sentences, no "X unchanged" phrasing — say what stays the same in words.
- Same name for the same thing in question and options (don't say "allow" in one and "switch on" in
  the other for one choice).

**Read-aloud check before sending:** read each question as if to a colleague who has not seen this
session. If they would ask "what is X?" — rewrite, or put a ≤3-line plain context note in chat right
before the dialog and keep the question self-contained anyway.

- **One decision per question.** No "and/or" double questions; split them across rounds.
- **2–4 options.** The one you'd otherwise assume is **first**, label ends with " (Recommended)".
  Rely on the built-in "Other"; never add a "something else" option.
- **Rich options → `preview` card, not long descriptions.** Horizon options, the EXECUTE surprise
  fork and prerequisite resolutions carry many fields — put them in each option's `preview` as a
  fixed card, plain keys, `—` for empty:

  ```
  Gets you:  CSV export works end to end
  Moves:     exports/week 0 → ~40
  Unlocks:   scheduled reports later
  Makes harder: —
  Undo risk: low
  Needs first: nothing missing
  ```
  (Preview is single-select only; a question that needs multiSelect drops the preview.)
- **Banned words in question/label/description/preview:** bounded context, blast radius, horizon,
  lever, north-star, prerequisite, rework risk, assumption, phase contract, ledger, Discovery,
  Stage N, lite/full path, REPLAN, rubric, critic, healer. Say instead: "this round of work",
  "the goal number", "needs first", "undo risk", "the plan for this step", "a review check".

**Good / bad pairs:**

- **Bad (cryptic shorthand, real user report):**
  chip `seeded word` · question "Switch on: the language check rejects "seeded" in thread notes,
  and that retry renames ids. Allow "seeded" in the chapter-plan and reviewer checks?" ·
  labels "Allow, switch on" / "Ban ids in notes" · description "Formatter rule: never write
  seeded-N inside notes; check unchanged."
- **Good (same decision):**
  chip `Word check` · question "Notes keep failing the word check because they mention the word
  "seeded", so they get re-written. Should "seeded" be allowed in notes?" ·
  "Yes, allow "seeded" (Recommended)" — "Notes pass as written; no more automatic re-writes." ·
  "No, keep the word out" — "Notes are written without "seeded"; the check stays as strict as now."
- **Bad (jargon):** "What is explicitly out of scope for this horizon, considering the bounded
  context of the export domain and possible rework risk for downstream phases?"
- **Good:** "The new CSV export shares a formatter with the old PDF export. Fix the PDF export too?"
  · "No, leave PDF alone (Recommended)" — "Only CSV changes; existing PDF bugs stay as they are."

**Lists shown before a question** (preview of the phases, the closing assumptions list, horizon
recaps): a numbered list, **one line each, ≤ 12 words**, at most 8 lines; group the rest as
"+ N minor items (ask to see)". Format: `3. Money format — integer cents`.

**After the answers:** one line per choice, `✓ <topic>: <choice>` — no paragraph.

**Reports and chat summaries:** gloss any skill term on first use, prefer a short table or
`✓/✗` lines over prose, and keep the summary under ~12 lines.

## § Honesty — the shared tone standard

`blocked` means the deliverable does not yet satisfy its own rubric — stated plainly with which
dimension and why, never softened into "mostly done". A phase marked `done` is a claim the repo's
real gates back up, not a best-effort summary. A REVIEW verdict is a claim the reality check and the
rubric both back up, not a skim. State clearly when `--all` stopped early and on which phase, so the
user isn't left guessing.

A passing rubric grade means the plan was followed, not that the plan or the code is right — that is
the **candid review**'s job ([candid.md](candid.md)). Always report its verdict and biggest worry
next to the grade, never fold a Rethink into "passed", and never resolve one for the user. A
Rethink the user overrules is recorded with their reason, not forgotten.
