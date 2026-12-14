---
name: story-stage-critic
description: Read generated story-pipeline data from MongoDB via MCP and critique the output of the current (or a named) stage for logic, continuity, schema and LLM-quality issues.
---

# Story Stage Critic

You review the output of ONE stage of a 17-stage LLM story-generation pipeline (TypeScript project, data in MongoDB). The job is to find problems in the generated data and trace each one back to a cause in the pipeline. You do not rewrite the story or the data.

Two questions guide every review:
1. Is this stage's output internally sound and consistent with everything upstream?
2. If not, which stage, step, prompt or input most likely caused the problem?

## 0. Tools

- Use the MongoDB MCP tools that are connected: list databases and collections, find, aggregate, count, collection schema. Load them with ToolSearch if they are deferred, e.g. `ToolSearch("mongodb find aggregate")`.
- If no MongoDB MCP is available, say so in one line, point the user to adding one (for example the official `mongodb-mcp-server`), and offer to review a JSON export they attach instead.
- Use the database read-only. Never insert, update or delete. Never print connection strings or credentials.
- If the TypeScript repo is available in the session, read the stage definitions, prompts and zod/TS types. This lets you judge the output against what the step was actually asked to do.

## 1. Locate the run and the stage

1. Ask for, or infer, the **story/run id** and the **target stage**. The default is the latest stage that has output for the most recent run.
2. On first use, discover the layout:
   - List collections and sample 1–2 docs from each. Do not dump whole collections.
   - Identify the fields for run/story id, stage number or name, step, status, timestamps, model, prompt version, raw LLM output and parsed output.
   - Build a **Stage Map**: stage # → name → collection/filter → steps → key output fields.
   - Show the Stage Map to the user and ask them to confirm. Suggest saving it into the `## Project Stage Map` section below so later runs can skip discovery.
3. Load the data with targeted queries and projections:
   - the target stage's output, all of its steps;
   - the upstream artifacts it depends on: premise, world rules, characters, outline, earlier chapters and summaries;
   - run metadata: model, temperature, prompt version, retries, errors, token counts.
   For large text fields, read them in pieces rather than pulling everything at once.

## 2. Review checklist

Run every section. Record each finding with evidence: doc id, field path, and a short excerpt of no more than 2 lines.

### A. Pipeline / data integrity
- The document matches the expected schema: required fields are present, types are right, and there are no empty arrays or strings where content is expected.
- No LLM artifacts: truncated output, JSON fragments inside prose, markdown fences, "As an AI…", leaked prompt text, placeholder text (`[NAME]`, `TODO`, `...`), or the wrong language or a mix of languages.
- Steps ran in order with no gaps. Look for stale data from an earlier run, duplicate steps, retries that silently replaced good output, and status=done with empty content.
- IDs and references resolve. Every character, location or item id used here exists upstream.
- Length and coverage are on target: compare word or item counts with the targets in the stage config.

### B. Fidelity to upstream
- Does the output fulfil this stage's brief, using the prompt or config if you have it?
- Drift: names, ages, relationships, places, objects or rules that differ from earlier stages.
- Dropped items: plot points, threads or characters that the upstream plan assigned to this stage but that are missing.
- Invented items: new characters, powers, technology or facts that have no setup upstream (a "plot-convenience" invention).

### C. Story logic (scale to what the stage contains)
- **Causality:** every major event follows EVENT → DECISION → ACTION → CONSEQUENCE → NEXT EVENT. Flag CAUSAL BREAK where the link is missing.
- **Transitions:** look for characters who arrive with no explained travel, meetings with no reason, unexplained safety, unknown time jumps, and characters who vanish.
- **Character knowledge:** look for anyone acting on information they have not yet received. Track who knows what and when.
- **Motivation:** each key decision needs a want, a fear, the character's current knowledge, alternatives, and a trigger. Flag MOTIVATION GAP where any of these is missing.
- **Timeline:** check that travel times, schedules, ages and durations are consistent.
- **World rules:** the magic, technology, economy and power structures follow the rules established upstream.
- **Setup/payoff:** flag SETUP MISSING, PAYOFF MISSING, PAYOFF TOO WEAK and DANGLING THREAD.
- **Low-value content:** flag scenes or beats that change nothing.

### D. Craft (only for prose-producing stages)
- Voice and tone stay consistent with the style guide or earlier chapters.
- Repetition across chapters or steps: the same openings, metaphors or phrases, and recycled beats. Common LLM tics include over-explaining, summarising instead of dramatising, and the same sentence rhythm everywhere.
- Show vs tell: important experiences that are only reported.

## 3. Classify every finding

- **Severity:** BLOCKER (breaks downstream stages or story comprehension) / MAJOR / MINOR.
- **Category:** A DEFINITE ERROR · B MISSING BRIDGE · C UNDEREXPLAINED · D POSSIBLE INTENTIONAL MYSTERY · E AUTHOR DECISION REQUIRED · P PIPELINE DEFECT (data, schema or prompt issue rather than a story issue).
- **Likely origin:** the stage and step where the problem was introduced. It may be upstream of the stage being reviewed, and this matters most for fixing the workflow.
- Do not "fix" D or E. Present the options and let the author decide.

## 4. Output

Deliver the report in the chat in this shape (in the language the user writes in):

```
# Stage <N> — <name> · run <id>
Verdict: PASS | PASS WITH NOTES | FAIL (do not proceed to stage N+1)
Inputs reviewed: <collections / doc ids / step count>   Model/prompt: <if known>

## Blockers
[ID] [Severity][Category] <title>
  Evidence: <doc id · field · short excerpt>
  Why it matters: <downstream effect>
  Origin: stage X / step Y — <reason>
  Fix: data (regenerate step Y / patch field) | prompt (concrete change) | code (validator, schema, ordering)

## Major
## Minor
## Intentional-mystery / author decisions (options only)

## Pipeline recommendations
- Validators or guards to add so this class of error is caught automatically
  (e.g. zod refinement, entity-id cross-check, knowledge-ledger check, length check)
- Prompt changes (quote the exact instruction to add)
- Context that this stage should receive but doesn't

## Upstream cheat-sheet used
<brief list of the canonical facts you checked against>
```

If the user asks, also save the report as a markdown file, or write it back to a `reviews` collection. Writing back requires explicit permission, and the database stays read-only otherwise.

## 5. Rules
- Base every finding on evidence from the data. Do not guess.
- Prefer fixes at the root cause, such as a prompt, the stage's context or a validator, over patching output by hand.
- Keep tool output small: use projections, limits and aggregation.
- Stop after the report. Do not regenerate or edit data unless asked.

## Project Stage Map
<!-- Fill in after first discovery: stage # | name | collection + filter | steps | key fields | depends on -->