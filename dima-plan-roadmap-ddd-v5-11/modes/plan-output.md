# PLAN — output (roadmap files, memory writes, chat summary)

Part of PLAN mode — read it when the Stage 5 gate has closed, not before. Starts from [plan.md](plan.md), whose
rules (orchestration, call budget, path choice, § S1/S3/S4/Honesty) still apply.

**Read at this point too:** the "When each file is written" table of [../schemas/memory.md](../schemas/memory.md).

Derive a kebab-case slug (≤6 words) from the task (or reuse the project's established slug — § S1),
and the horizon number from Step -1. Two files per horizon, in a per-project directory:

1. `docs/roadmaps/<project-slug>/horizons/horizon-<NN>-<slug>-roadmap.json` — the final roadmap for
   this horizon, pretty-printed, exactly the `Roadmap` shape; EXECUTE reads it identically whether or
   not it's part of a multi-horizon project. `<NN>` is zero-padded (`01`, `02`, …).
2. `docs/roadmaps/<project-slug>/horizons/horizon-<NN>-<slug>-roadmap.md` — human-readable twin, two
   layers: Layer 1 orients a reader in ~30 seconds; Layer 2 is executable by a developer who was not
   in the planning discussion. Every skill term is glossed on first use; no identifier-shaped phase
   names in prose.

   **Layer 1 — Executive Summary** (top of the file):
   - **🎯 What are we trying to achieve?** — 2–4 plain sentences, `analysis.objective` +
     `successDefinition` with the jargon removed.
   - **🧠 Why does this change need to happen?** — the current problem in plain language, assuming no
     knowledge of this codebase, drawn from `analysis` + discovery findings.
   - **At a glance** — a compact block: number of phases; **complexity** (Low / Medium / High — your
     call from blast radii, phase count, and how much the gate had to heal); **main risk** (the top
     `analysis.risks` entry, plainly stated); **quality/performance target** (from
     `acceptanceCriteria` or the success definition, if any — omit the line if none); **testing
     focus** (themes recurring across the phase rubrics).

   **Layer 2 — Implementation plan:**
   - **Order of work** — the dependency chain as a vertical list of **plain phase names** with a
     one-line "why this comes after the previous" per step, in this arrow form:
     ```
     Phase 1 — Add streaming SSE parser
             ↓  (Phase 2 checks the parser didn't change existing output)
     Phase 2 — Confirm existing transformer output is unchanged
     ``` Keep a mermaid `graph TD` below it, nodes labelled with the plain name and the
     Technical ID in parentheses.
   - **Per phase**, in this order:
     - `### Phase N — <name>` (the plain name)
     - one line: `Technical ID: <id>` · bounded context · layer · blast radius
     - **Goal** — what will exist after this phase (`goal` + `expectedResult`)
     - **Why** — `rationale`
     - **Changes** — `changes[]` as bullets
     - **Files / areas** — `filesAffected[]`
     - **How to verify** — one bullet per rubric dimension: its `label` + lead `passCriteria`
     - **Done when** — `expectedResult`, and "every check under *How to verify* passes its bar"
     - **Depends on** — plain names of `dependsOn` phases, or "nothing — can start immediately"
     - **Guards** — `guardNotes[]` as bullets, only if the phase has any
     - **Rollback** — `compensation`, only if the phase has one
     - **Reference** (collapsed sub-block) — the full rubric table (`ruleStatement`, `passCriteria`,
       `failureExamples`, `minScore`) and `healerHint`, kept for EXECUTE mode but no longer the
       primary read
   - **Discovery Findings** — table: area / finding / file path / implication (omit on greenfield
     tasks where Stage 1.5 was skipped)
   - **Repo guards this plan works under** — table: what it enforces / when it fires / where it is
     defined / which phases it touches and how they comply (from `repoGuards` + each phase's
     `guardNotes`). Omit the section when `repoGuards` is empty.
   - **Out of Scope** — the `deferred` list, each with its reason
   - **Required Materials** — table (omit entirely on lite path rather than printing empty)
   - **Success Criteria** — the list
   - **Candid Review** — always present (v5.21): the final verdict (Go / Rethink), the biggest worry,
     each size check's math against its limit, and — when a Rethink was redirected or overruled —
     what was changed, or the user's reason as recorded in `decisions.md`
   - **Alignment Preview** — other concerns raised at Stage 3.4 (if any), whether the user redirected and
     how many rounds, and any best-effort note if the redirect budget was exhausted (omit the section
     entirely if the user accepted the first preview with no concerns)
   - **Quality Gate** — path taken; issues raised → discarded on evidence (with why) → healed;
     accepted debt; whether the one optional verification call ran; final verdict
   - **Cost** — Agent calls actually made against the budget stated before Stage 1, and a note naming
     any stage that overran it
   - **Full analysis** — `domainShape` + reason, ubiquitous language table, assumptions, full risks
     list (moved here from the top so Layer 1 stays short)

**Project memory writes** — mechanical, no LLM, after the gate passes and before the chat summary.
Follow the "When each file is written" table in [../schemas/memory.md](../schemas/memory.md)
— it is the single source for which file gets which entry on horizon 1 vs. every horizon, and it
covers the Stage 3.5 case (`next-horizon-brief.md` is already written by Stage 3.5; its `unknowns[]`
also get appended to `blockers.md`).

Before the chat summary, delete the `docs/roadmaps/.tmp/<slug>/` scratch directory (§ S3).

Finish with a chat summary in two parts:

**Short answer** — 2–4 plain sentences a non-expert reads in one pass: what the roadmap will and
won't do, and why. If the original task was posed as a question (e.g. "do we need a stream
abstraction?"), answer that question first, in plain words, before anything else.

**At a glance** — a compact block, one item per line:
- Implementation: N phases (and, if the size cut deferred phases, how many went to the next horizon +
  a one-line pointer to the Planning Brief)
- Complexity: Low / Medium / High
- Main risk: the top risk, plainly stated
- Target: the quality/performance bar, if any (omit if none)
- Testing focus: the recurring test themes
- Then the mechanical details: project slug, horizon number, path taken, domain shape (glossed on
  first use — e.g. "business: mostly business rules, so phases follow DDD boundaries"), whether
  Discovery ran, how many repo guards (hooks, lint rules, CI gates) the plan works under, whether the user redirected at the Alignment Preview and how many rounds, gate
  verdict, accepted-debt count
- Both roadmap file paths, and a one-line pointer that the roadmap can now be executed with
  `/dima-plan-roadmap-ddd-v5-11 execute docs/roadmaps/<project-slug>/horizons/horizon-<NN>-<slug>-roadmap.json`

Gloss every skill term on first use (§ S4). The per-phase detail the user executes from lives in the
`.md` twin's Executive Summary and Implementation plan — point there rather than dumping the phase
list into chat.

