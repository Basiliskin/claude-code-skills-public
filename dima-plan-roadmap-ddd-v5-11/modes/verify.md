# VERIFY mode

Loaded from `SKILL.md`. Uses shared conventions from [../conventions.md](../conventions.md) — **§ S1** (project + memory), **§ S2** (roadmap +
ledger resolve/reconcile, sub-verb + phase budget), **§ Honesty**.

The user-run pass that takes a phase EXECUTE left at `awaiting-verification`, runs the repository's
real gates against it, grades it against its own rubric, applies the `healerHint` retry if it fails,
and — on the last phase — closes the horizon. **Stage V below is the procedure a default `execute`
runs inline** — it is written here once. As a separate invocation, VERIFY is for a phase left at
`awaiting-verification` by `execute --implement-only` (or by a `v5-9` run), and for `--retry` of a
phase blocked on its grade.

## Input

Skill args: `verify`, then a roadmap JSON path, then an optional sub-verb.

- **The path may be omitted in a follow-up conversation** — if exactly one roadmap has been executed
  or verified in this conversation, that is the target; say which one you resolved. If more than one,
  or none, ask for the path.
- Sub-verbs, resolved per **§ S2** step 5 (state which resolved and the phase budget before doing any
  work):

| Verb | Effect |
|---|---|
| `--next` / `--continue` (default) | Run Stage V for **exactly one phase** — the earliest phase whose `status` is `awaiting-verification` — then **STOP and end the turn**. Budget 1. |
| `--phase <id>` | Verify a specific `awaiting-verification` phase out of order. |
| `--retry <id>` | Re-run Stage V for a phase `blocked` on a failing grade or `GRADER_UNAVAILABLE` (e.g. after the user fixed the code by hand, or grading was down). Keeps ledger history in `notes`. Increments `attempts` and is subject to the **retry cap** in § S2. |
| `--all` | The **only** verb that verifies more than one phase. Chain Stage V across every `awaiting-verification` phase in dependency order, stopping at the first phase that ends `blocked` or when none remain. Never inferred (§ S2 step 5). |
| `--status` | Report-only: the ledger's per-phase status table. |

If no `awaiting-verification` phase exists, report that plainly — the next step is an EXECUTE run to
implement the next phase, or the horizon is already fully `done`.

## Step 0 — resolve and reconcile

Do **§ S2** steps 1–6 (read + validate the roadmap and its `.status.json` ledger; the reconciliation
stop conditions; project-directory detection and, if present, the § S1 **scoped read** — this
horizon's lines only, by `grep`, no compaction; sub-verb + budget; one-line status with the
`done` / `awaiting-verification` / `blocked` / `not-started` counts). If the ledger has no
`awaiting-verification` or (`--retry`) `blocked` phase, stop per the Input note above.

## Orchestration rules for VERIFY mode

- VERIFY edits the ledger and fixes red gates itself. Running the gates and grading are one helper
  call per pass (Stage V steps 4–5, `prompts/verify-phase.md`), `subagent_type: general-purpose`,
  which may run commands but edits nothing; it gets the phase's own rubric verbatim via
  `scripts/phase.py`.
- VERIFY may fix a red gate the same way EXECUTE would — by addressing the underlying issue, never by
  skipping, loosening a type, or softening an assertion. It may **not** implement new phase scope,
  pull a later phase's work forward, or change a phase contract; a contract that turns out wrong here
  is a `REPLAN_REQUIRED` stop (set `blockedReason` with that prefix and point at REPLAN mode).

## Stage V — verify one phase

Read [stage-v.md](stage-v.md) and follow it for the selected phase.

## What VERIFY must not do

- Implement phase scope, or fix a failing grade by writing the feature the grader said was missing
  rather than applying `healerHint`. If `healerHint` plus its one retry can't get the phase to pass,
  it is `blocked` — the user decides whether to fix the code, the plan, or accept an override.
- Grade its own healer fix any more kindly than the first attempt — same rubric, same call.
- Loosen a rubric, a `minScore`, or the grade sheet. That is an override, requires the user, and is
  recorded as an `Override` object.
- Change a phase contract. A wrong contract discovered at verification is `REPLAN_REQUIRED`.
- Verify more than one phase without a literal `--all`.

## Tone

Per **§ Honesty**. Say plainly when `--all` stopped early and on which phase.
