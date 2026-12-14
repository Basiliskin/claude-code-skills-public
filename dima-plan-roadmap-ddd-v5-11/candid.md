# Candid review — the fixed outside standard (v5.21)

Read by the helpers that give a candid review (`prompts/candid-plan.md`, `prompts/template-horizon.md`,
`prompts/replan-delta.md`, `prompts/verify-phase.md`). The orchestrators never read this file; they
read only the `CandidReview` a helper returns ([schemas/execution.md](schemas/execution.md)).

## Why it exists

The Stage 5 critic checks a plan's *form* and the Stage V grade checks code against the rubric the
plan *itself* wrote. Neither can fail a plan that is going the wrong way, or code that follows such
a plan faithfully. Real case (boky, 2026-10/12): one project's plan wrote down that keeping every
delta inline in one Mongo document risks the 16 MB limit; the next day another project kept ~28 KB
per Turn inline anyway; a 64-Chapter book broke at Chapter 41 after a long, costly full run. A
candid review judges against this file instead, so a wrong plan or a sloppy implementation can fail.

## The four questions — answer every one, with evidence

1. **Right problem?** Does this solve the real goal, or a symptom of it? Is there a much smaller way
   to the same result? (An index instead of a cache; one rule instead of a plugin system.)
2. **Simplest that works?** Can a layer, wrapper, file, port, adapter or new abstraction go without
   losing anything the goal needs? Count them; name the ones that can go.
3. **Reliable?** What happens when it fails part-way, when it runs twice, and at the largest real
   size (the Size check below)? Are errors surfaced, or swallowed?
4. **Fits the repo?** Does it reuse the pattern the repo already has for this, or invent a second
   way to do the same thing? Name the existing pattern (file:line) when there is one.

Each answer is one or two plain sentences that cite what was looked at: a file:line, a command and
its output, a roadmap field, or the size arithmetic. An answer with no evidence is not an answer.

## Size check — a hard rule

For anything the work stores or accumulates — a growing array or map, a log, history, deltas,
messages, a document, a cache, a file, a queue — write the arithmetic for the **largest real case**:

`<per-item size> × <item count at the largest real case> = <total>` vs `<the limit of where it is stored>`

- Take real numbers from the repo, its fixtures, its logs or its data when they exist (the biggest
  book, the longest run, the largest tenant), and say where each number came from. Estimate only
  when nothing real exists, and say it is an estimate.
- Know the limit you compare against (a database's document or row limit, a request body limit, a
  model's context window, a queue message limit, memory).
- **Verdict:** a total within 2× of the limit, or any growth with no bound at all, is a **Rethink**.
  An accumulating store with no size check written is also a **Rethink** — skipping the math is the
  failure this rule exists to stop.
- Nothing accumulates → say so in one line (`sizeChecks: []` with `answers.reliable` saying why).

## Verdict

- **Go** — the work is the right thing, done simply and reliably enough. Nothing stops.
- **Rethink** — at least one question has a concrete, evidenced answer showing the direction is
  wrong, a clearly simpler path exists, or it will break (a failing or missing size check). A
  Rethink must state `simplerPath`: the concrete alternative, in outcome terms.

Taste is not a Rethink. "I would have named it differently", "could use a different library",
"slightly more abstraction than I'd like" — those are at most the Biggest worry on a Go.

## Biggest worry — always, even on Go

Every review names the single most serious weakness it found, with evidence. "No real concern" is
allowed **only** when `evidence` shows what was checked (files read, sizes computed). Do not invent
concerns to look thorough; do not hide one to look agreeable.

## Lessons file — `docs/roadmaps/LESSONS.md`

One repo-wide file, shared by every project under `docs/roadmaps/`. Every candid review reads it
first when it exists, and a work item that repeats a recorded lesson's mistake is a Rethink citing
that lesson's id.

Format, one line per lesson, at most 30 lines:

`- L<n> | <YYYY-MM-DD> | <the rule, ≤200 chars, plain words> | source: <project/horizon or file:line>`

Example: `- L1 | 2026-12-09 | Never keep a growing list inside one Mongo document; store items as their own documents | source: boky stage-delta-store.ts`

**Only the user adds lines.** An orchestrator *offers* one line — through one `AskUserQuestion` with
"Add this lesson (Recommended)" / "Reword it" / "Don't add" — at these moments only:
- a Rethink was resolved by redoing or replanning (the lesson is what the Rethink caught);
- EXECUTE's Surprise fork recorded a `missed-prereq:` that a general rule would have prevented;
- RETRO found a pattern that repeated across projects.

Never add a lesson without the user's yes. At 30 lines, the offer names the line it would replace.
