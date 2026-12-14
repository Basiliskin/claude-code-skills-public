---
name: judgment
description: Ground-truth shapes for every Claude judgment step in the gen-prompt-skill pipeline (relevance scoring, refined task description, AssistantConfig, confidential-score check, task-mode classification). Every shape is copied verbatim from the repo source or the baseline session artifacts under storage/assistant/2026-02-07/163214-l5fasn/. Read this before emitting any judgment-step output.
---

# Judgment-step guidance — Claude's shapes, all derived from the baseline

This file is the reference Claude reads **before** emitting any of the judgment-step artifacts.
It encodes the exact shapes the repo pipeline produced in the
`storage/assistant/2026-02-07/163214-l5fasn/` baseline, so the skill's output mirrors
`generate-prompt.ts --interactive` (AC2).

Every section cites the source it was copied from. The contract is **copy verbatim, never
paraphrase** — if a rule here is restated in the author's own words, downstream Claude output
will drift from the baseline and AC2 fails.

---

## §A. Hard rules — apply to every judgment step

1. **Five judgment steps, all Claude-owned.** Steps 2–7 of the pipeline in `SKILL.md`
   (relevance scoring, task-description refinement, work-item/AssistantConfig generation,
   confidential-score check, task-mode classification) are the only places Claude emits
   structured content. Everything else is a shell-out to the repo utilities.
2. **Field names are case-sensitive and exact.** `relevantFiles` is not `relevant_files`
   and not `files`; `projectInfo.technologies` is not `techStack`. Renaming a field
   produces a config the repo pipeline rejects.
3. **Tier names are exactly `critical`, `important`, `reference`.** No fourth tier
   (`optional`, `extra`, `background`) is ever introduced.
4. **Work-item ids use the `${type}-${n}` convention starting at 0.** For bugs → `bug-0`,
   `bug-1`, …; for features → `feature-0`, …; for improvements → `improvement-0`, …
   The `id` field is **NOT in the WorkItemConfig type** — it is added post-hoc by
   `services/assistant-service/config-generation.service.ts` lines 247–255. Claude
   may either emit it directly or omit it; the post-processor fills in the rest
   (using the `if (!("id" in b))` guard, so a direct emit is preserved).
5. **No field is invented.** Anything not in `AssistantConfig` (no `severity`, no
   `contextFiles`, no free-form `tags`) — Claude emits exactly the schema in §D.

---

## §B. Relevance scoring rubric (Step 3)

The repo's scoring pipeline (`services/prompt-generation/code-generation.orchestrator.ts`
lines 510–513) classifies each context file into one of three tiers by a 0–100 relevance
score. The numbered thresholds are **exact** and must be reproduced verbatim:

| Tier | Score range | Final-prompt section header | What gets rendered |
|---|---|---|---|
| **critical** | `score >= 90` | `## Critical Files (Full Content - Direct Modification Required)` | compressed full body |
| **important** | `70 <= score < 90` | `## Important Files (Signatures & Types - Essential Context)` | compressed signatures-and-types |
| **reference** | `40 <= score < 70` | `## Reference Files (Imports Only - Background Context)` | compressed imports-only |
| _excluded_ | `score < 40` | _not rendered_ | dropped from final prompt entirely |

Final-prompt section source: `services/prompt-generation/prompt-builder.service.ts`
`buildFileContextSection` lines 195–226. Each rendered file carries a header
`### FILE: <path> (Relevance: <score>/100)` followed by a ` ```typescript ` fence (the
fence language is **hardcoded to `typescript`** even for Dart files — see
`references/templates.md` §G.1).

### Selection criteria (Claude's judgment)

Use these concrete signals to assign a score to each file in the enumerated set:

- **Edited / directly modified by the task description** → **critical** (90–100).
  Concrete data: the file appears in any work-item's `files[]` array (see §C).
- **Defines a type, interface, or contract the task description or a critical file
  depends on** → **important** (70–89).
- **Imports / is imported by a critical file but is not directly modified** →
  **reference** (40–69).
- **No transitive connection to the task** → excluded (< 40). Do not include.

Tie-break rule: when a file is both in a work-item's `files[]` AND a heavy dependency
graph hub, classify it as **critical** regardless of the graph fan-in.

> **Source-of-truth trace.** Threshold values `90 / 70 / 40` — see
> `services/prompt-generation/code-generation.orchestrator.ts` lines 510–513.
> Section headers — see `services/prompt-generation/prompt-builder.service.ts`
> `buildFileContextSection` lines 198–223. Baseline example of tiered output — see
> `storage/assistant/2026-02-07/163214-l5fasn/final-prompt.md` §file_context.

---

## §C. Refined task description and work-item shape (Step 4)

The refined task description (`refine-task-description-response.md`) is a single
plain-text paragraph that re-states the user's task description in **clear, specific,
actionable** language. Claude then converts it into the `AssistantConfig` shape in
§D. The baseline shows a one-paragraph refinement with no embedded JSON:

```
output (refine-task-description-response.md): a single paragraph restating the task
in implementation-ready language. Path: src/database.ts, client/src/store.ts,
client/src/components/Timeline.tsx. Mentions: getTimeline, sender/recipient/CC/BCC,
deduplication, chronological ordering.
```

The corresponding work-item list (from `generate-config-response.md`) is one or more
JSON objects with the exact fields below. Work items are emitted into the appropriate
section of `generated-config.json` based on type:

| Work-item type | JSON section key | id prefix |
|---|---|---|
| bugfix | `bugs` | `bug-` |
| feature | `features` | `feature-` |
| improvement | `improvements` | `improvement-` |
| refactor / debug / minor-edit / mixed | one of the above (claude picks the closest bucket) | matches the chosen bucket |

> **Source-of-truth trace.** Id assignment + section routing — see
> `services/assistant-service/config-generation.service.ts` lines 247–255.
> Baseline work-item example — see `generated-config.json` lines 2–20.

### Work-item field shape (every bug / feature / improvement)

Each entry in `bugs[]`, `features[]`, or `improvements[]` MUST contain exactly these
fields. `dependencies` and the type discriminator round-trip; the other fields are
required.

```typescript
// Verified field-by-field against services/assistant-service/assistant-service.types.ts
// lines 37–45. The `id` field is NOT in the type — it is assigned post-hoc by
// config-generation.service.ts (lines 247–255) via validateAndNormalizeConfig.
interface WorkItemConfig {
  name: string;               // short title, e.g. "Refine Aggregate Timeline Logic"
  description: string;        // 2–4 sentence summary of the change
  tasks: string[];            // imperative, concrete steps ("Modify X to do Y")
  files: string[];            // paths — see "Path style" note below
  priority: number;           // 0–100; >= 80 is "high" (drives task-mode)
  dependencies?: string[];    // ids of work-items this one depends on
  type: "feature" | "bugfix" | "refactor" | "debug" | "minor-edit" | "mixed";
}
```

### Baseline example (verbatim from `generated-config.json`)

```json
{
  "bugs": [
    {
      "name": "Refine Aggregate Timeline Logic",
      "description": "Update the timeline fetching and display logic to support multiple selected contacts. The search must include CC and BCC recipients, ensure emails involving multiple selected contacts are not duplicated, and maintain a strict chronological order.",
      "tasks": [
        "Modify EmailDatabase.getTimeline in src/database.ts to include checks for 'cc' and 'bcc' recipient types when filtering by contact addresses.",
        "Ensure EmailDatabase.getTimeline returns a unique set of email records even if multiple selected contacts appear in the same message.",
        "Verify that EmailDatabase.getTimeline sorts the final result set chronologically by date.",
        "Update EmailStore in client/src/store.ts to ensure loadTimeline is triggered correctly whenever the selectedContacts array changes.",
        "Ensure the Timeline component in client/src/components/Timeline.tsx correctly handles the aggregated data structure and maintains chronological grouping."
      ],
      "files": [
        "~/workspace/mbox-importer/src/database.ts",
        "~/workspace/mbox-importer/client/src/store.ts",
        "~/workspace/mbox-importer/client/src/components/Timeline.tsx"
      ],
      "priority": 9,
      "id": "bug-0"
    }
  ]
}
```

**Path style.** The actual `generated-config.json` carries **absolute** paths in
`files[]` and `relevantFiles[]`. The LLM-emitted shape in `generate-config-response.md`
carries relative paths. The pipeline's post-processor (see
`config-generation.service.ts` `validateAndNormalizeConfig` and any path-resolution
helpers in the same file) is what converts relative → absolute. **The skill MUST
emit absolute paths, matching the post-processed baseline.** Claude does not get to
choose the path style.

**`id` field.** The `id` field is **not in the WorkItemConfig type**
(`assistant-service.types.ts` lines 37–45). It is added **post-hoc** by
`config-generation.service.ts` lines 247–255: for each item in `bugs[]` /
`features[]` / `improvements[]` the repo assigns `bug-${i}`, `feature-${i}`,
`improvement-${i}` starting at 0. The `if (!("id" in b))` guard means the field is
only added if absent — so the LLM may also emit it directly and the pipeline will
keep it. The baseline example above shows the post-processed shape (with `id`),
because that is what the artifact-writer ships and what downstream prompts see.

**`type` field.** The `type` field **is** in the WorkItemConfig type and is required.
The actual baseline data in `generated-config.json` **omits it** — this is a real
gap in the baseline run (the LLM did not emit it and the post-processor does not
backfill it). The skill MUST NOT propagate this gap: Claude emits `type` as part of
the shape (it is the field that maps to the section key: `bugs[]` items carry
`type: "bugfix"`, `features[]` items carry `type: "feature"`, `improvements[]`
items carry `type: "refactor"` or whichever `WorkItemType` is closest).

---

## §D. AssistantConfig schema (Step 5)

The `AssistantConfig` type is the work-item container that gets carried into the
assembled interactive prompt's `<task_description>` section. The shape is fixed by
`services/assistant-service/assistant-service.types.ts` lines 47–62 and verified
field-by-field against `generated-config.json`:

```typescript
// Verified verbatim against services/assistant-service/assistant-service.types.ts
interface AssistantConfig {
  feature?: {
    name: string;
    description: string;
    tasks: string[];
  };
  features?: WorkItemConfig[];
  bugs?: WorkItemConfig[];
  improvements?: WorkItemConfig[];
  projectInfo: {
    technologies: string[];     // REQUIRED
    bestPractices: string[];    // REQUIRED
  };
  relevantFiles: string[];      // REQUIRED — repo-relative paths
  structuredDiff?: StructuredDiff;  // optional
}
```

**Required fields, no exceptions.** If Claude omits `projectInfo` or `relevantFiles`,
the repo pipeline's `validateAndNormalizeConfig` rejects the config
(`config-generation.service.ts` lines 260–272). The skill must ensure both fields are
present in the emitted JSON.

**The `feature` field (singular) is the legacy one-shot feature shape and is optional.**
If the task is a single feature with no separate work-item breakdown, populate it.
Otherwise leave it out and use the `features[]` array.

**The `features[]`, `bugs[]`, `improvements[]` arrays** are the work-item containers.
Each gets the same `WorkItemConfig` shape as §C. The skill's `AssistantConfig` writer
fills in the `id` field if Claude omits it (matching `validateAndNormalizeConfig`).

### Baseline example (full `generated-config.json`)

```json
{
  "bugs": [
    {
      "name": "Refine Aggregate Timeline Logic",
      "description": "Update the timeline fetching and display logic to support multiple selected contacts. The search must include CC and BCC recipients, ensure emails involving multiple selected contacts are not duplicated, and maintain a strict chronological order.",
      "tasks": [
        "Modify EmailDatabase.getTimeline in src/database.ts to include checks for 'cc' and 'bcc' recipient types when filtering by contact addresses.",
        "Ensure EmailDatabase.getTimeline returns a unique set of email records even if multiple selected contacts appear in the same message.",
        "Verify that EmailDatabase.getTimeline sorts the final result set chronologically by date.",
        "Update EmailStore in client/src/store.ts to ensure loadTimeline is triggered correctly whenever the selectedContacts array changes.",
        "Ensure the Timeline component in client/src/components/Timeline.tsx correctly handles the aggregated data structure and maintains chronological grouping."
      ],
      "files": [
        "~/workspace/mbox-importer/src/database.ts",
        "~/workspace/mbox-importer/client/src/store.ts",
        "~/workspace/mbox-importer/client/src/components/Timeline.tsx"
      ],
      "priority": 9,
      "id": "bug-0"
    }
  ],
  "projectInfo": {
    "technologies": [
      "React 18",
      "MobX 6",
      "TypeScript",
      "LMDB (Local Metadata Database)",
      "Express",
      "Vite",
      "date-fns"
    ],
    "bestPractices": [
      "Maintain reactive state using MobX actions and observables",
      "Perform efficient database lookups using range iterators",
      "Ensure URL-safe parameter encoding for API requests",
      "Minimize UI re-renders by grouping state updates in runInAction",
      "Strict typing for shared data structures"
    ]
  },
  "relevantFiles": [
    "~/workspace/mbox-importer/src/database.ts",
    "~/workspace/mbox-importer/src/api.ts",
    "~/workspace/mbox-importer/client/src/store.ts",
    "~/workspace/mbox-importer/client/src/api.ts",
    "~/workspace/mbox-importer/client/src/components/Timeline.tsx",
    "~/workspace/mbox-importer/client/src/types.ts"
  ],
  "features": [],
  "improvements": []
}
```

> **Source-of-truth trace.** `AssistantConfig` interface — see
> `services/assistant-service/assistant-service.types.ts` lines 47–62. Work-item
> id assignment — see `services/assistant-service/config-generation.service.ts`
> lines 247–255. `validateAndNormalizeConfig` — see same file lines 260–284.

---

## §E. Confidential-score checklist (Step 6)

The confidential-score step is a quality gate that runs **before** the final prompt is
assembled. The shape (prompt, output JSON, scoring rule) is copied verbatim from
`storage/assistant/2026-02-07/163214-l5fasn/get-confidential-score-prompt.md` —
no paraphrasing.

### Prompt template (verbatim)

```
You are a senior project manager responsible for evaluating the quality of a
development task description. Your goal is to determine if the task is clear,
specific, and actionable enough for a developer to start working on it without
needing further clarification.

**TASK DESCRIPTION TO EVALUATE:**
```
<task description here>
```

**EVALUATION CRITERIA:**
1.  **Clarity:** Is the language unambiguous? Is the goal clear?
2.  **Specificity:** Are the requirements detailed? Does it mention specific
    components, functions, or files?
3.  **Actionability:** Is it broken down into concrete steps or a single,
    achievable goal?
4.  **Completeness:** Does it provide all necessary context or mention where to
    find it?

**OUTPUT FORMAT:**
You MUST return a single JSON object with two keys:
- "score": A number from 0 to 100 representing the quality of the task
  description. A score below 80 means it needs significant improvement.
- "reasoning": A brief, one-sentence explanation for your score.

Example: {"score": 95, "reasoning": "The task is very clear, specific, and provides actionable steps."}
Example: {"score": 60, "reasoning": "The task is too vague and lacks specific details about the implementation."}
```

### Enumerated checklist (the four conditions Claude checks)

Claude's confidential-score judgment turns these four criteria into a discrete,
checkable list — NOT a free-form "is this clear" prompt:

1. **Clarity** — language is unambiguous; the goal is clear.
2. **Specificity** — requirements are detailed; specific components, functions, or
   files are named.
3. **Actionability** — broken down into concrete steps or a single, achievable goal.
4. **Completeness** — provides all necessary context or mentions where to find it.

### Scoring rule (verbatim from the prompt)

- Output a `score` between 0 and 100.
- **`< 80` means the description needs significant improvement** — the skill MUST
  ask the user to refine the task description before proceeding to prompt assembly.
- Output a one-sentence `reasoning` string explaining the score.

### Skill behavior

- **Score ≥ 80** → proceed to Step 7 (task-mode classification).
- **Score < 80** → the skill emits a `TaskNeedsRefinement` reply to the user listing
  which of the four criteria failed, and **does not** save a final prompt. This is
  not a silent failure — the user MUST see the gate.

> **Source-of-truth trace.** Prompt template — `get-confidential-score-prompt.md`
> lines 2–22. Score semantics — same file line 18. Baseline run cleared the gate
> (user-provided description was refined upstream into a 5-task work item).

---

## §F. Task-mode classification (Step 7)

The repo's `analyzeTaskContext` (verbatim from
`services/prompt-generation/prompt-builder.service.ts` lines 228–277) returns a
`TaskContext` object that drives the `<task_mode_instructions>` template
selection. The rule is deterministic — Claude runs it as a checklist, not a
free-form judgment.

### Inputs

- `taskDescription` — the user's task description (lowercased for matching).
- `workItems` — the `WorkItemConfig[]` array from the `AssistantConfig` (across
  `features`, `bugs`, `improvements`).

### Keyword signals (VERBATIM)

**Minor-edit signals** (case-insensitive `includes` on the lowercased description):

```
"add html", "add css", "add snippet", "insert code", "simple addition",
"quick fix", "add line", "append"
```

→ `isMinorEdit` is true if **any** signal is present.

**Architectural signals** (case-insensitive `includes` on the lowercased description):

```
"refactor", "redesign", "restructure", "solid principles",
"dependency injection", "design pattern", "architecture"
```

→ `isArchitectural` is true if **any** signal is present.

**Derived counts:**

- `totalWorkItems` = `workItems.length`
- `highPriorityCount` = `workItems.filter(w => w.priority >= 80).length`

### Decision rules (VERBATIM, in precedence order)

| Precedence | Condition | Task mode | Internal `TaskContext` |
|---|---|---|---|
| 1 | `isMinorEdit && totalWorkItems <= 2 && highPriorityCount === 0` | **SURGICAL EDIT** | `{ type: "minor-edit", scope: "localized", complexity: "low" }` |
| 2 | `isArchitectural || highPriorityCount > 2` | **ARCHITECTURAL REFACTORING** | `{ type: "refactor", scope: "architectural", complexity: "high" }` |
| 3 | otherwise | **LOCALIZED FEATURE** | `{ type: workItems[0]?.type ?? "feature", scope: totalWorkItems > 3 ? "mixed" : "localized", complexity: "medium" }` |

**Tie-break / precedence rule.** Rules are checked in the order above. Rule 1 wins
over Rule 2 even if Rule 2's condition is also true (e.g. a description containing
both "refactor" and "add html" → SURGICAL EDIT). This is exactly the code-path in
`analyzeTaskContext` lines 264–276: the first matching `if` returns immediately.

**Default fallback.** Rule 3 always matches (it has no negative condition). A
description that matches no keyword signals and has no work items with priority ≥ 80
falls into LOCALIZED FEATURE.

### Template rendering

The matched task mode selects which verbatim template from
`references/templates.md` §F gets rendered into the assembled prompt's
`<task_mode_instructions>` section. The mapping is:

| Task mode | `references/templates.md` section |
|---|---|
| SURGICAL EDIT | §F.1 |
| LOCALIZED FEATURE | §F.2 |
| ARCHITECTURAL REFACTORING | §F.3 |

> **Source-of-truth trace.** Keyword lists, decision rules, and TaskContext
> shape — see `services/prompt-generation/prompt-builder.service.ts`
> `analyzeTaskContext` lines 228–277. Template rendering — see
> `buildContextualInstructions` lines 279–327 of the same file.
> Baseline classification — the baseline task was classified as
> LOCALIZED FEATURE (1 work item, priority 9 — note priority 9 is NOT ≥ 80,
> so `highPriorityCount` is 0; no minor-edit or architectural keyword
> matched; default branch selected).

---

## §G. Cross-reference index (AC2 traceability)

Every shape above is derivable from a named baseline artifact. This is the
audit checklist the AC2 fidelity-diff harness uses to verify the skill's emitted
shapes haven't drifted:

| Shape | Source artifact | Section |
|---|---|---|
| Relevance tiers (critical / important / reference) | `services/prompt-generation/code-generation.orchestrator.ts` lines 510–513 | §B |
| Section headers + fence language | `services/prompt-generation/prompt-builder.service.ts` lines 195–226 | §B, §G |
| Work-item `id` convention (`bug-0`, `feature-0`, `improvement-0`) | `services/assistant-service/config-generation.service.ts` lines 247–255 | §C, §D |
| `AssistantConfig` field shape | `services/assistant-service/assistant-service.types.ts` lines 47–62 | §D |
| `AssistantConfig` validator (required fields) | `services/assistant-service/config-generation.service.ts` lines 260–272 | §D |
| Populated `AssistantConfig` example | `generated-config.json` | §C, §D |
| Work-item description prose (refined task) | `refine-task-description-response.md` | §C |
| Work-item JSON shape (driving `bugs[]`) | `generate-config-response.md` | §C |
| Confidential-score prompt template | `get-confidential-score-prompt.md` lines 2–22 | §E |
| Confidential-score score semantics | `get-confidential-score-prompt.md` line 18 | §E |
| Task-mode keyword signals | `services/prompt-generation/prompt-builder.service.ts` lines 234–259 | §F |
| Task-mode decision rules | `services/prompt-generation/prompt-builder.service.ts` lines 264–276 | §F |
| Task-mode internal `TaskContext` shape | `services/prompt-generation/prompt-builder.service.ts` lines 265–276 | §F |
| Task-mode template rendering | `services/prompt-generation/prompt-builder.service.ts` lines 279–327 | §F |
| Final-prompt section order | `references/templates.md` §A | _referenced_ |

> **Baseline run notes (AC2 traceability through to the baseline artifact).**
> The baseline task (`original-task.txt`) was a Timeline bugfix. The
> `refine-task-description-response.md` restated it as a one-paragraph
> implementation-ready description. `generate-config-response.md` produced
> one `bugs[]` entry with priority 9. The task-mode classifier ran Rule 3
> (no minor-edit keyword, no architectural keyword, `highPriorityCount === 0`,
> `totalWorkItems === 1`) → LOCALIZED FEATURE. The confidential-score prompt
> ran on the refined description and returned a score ≥ 80. The final
> `final-prompt.md` (53 KB) contains the seven-section assembly with the
> LOCALIZED FEATURE template inside `<task_mode_instructions>`.

---

## §H. Pipeline summary — how Claude uses this file

When the skill runs, Claude reads this file once **before** the first judgment
step. The full flow inside Claude's reasoning per step:

1. **Step 3 (relevance scoring)** — Apply §B: assign each file a 0–100 score
   using the selection criteria, place each file in the tier whose range it
   falls into, and emit the three `file_context` sections with the hardcoded
   ` ```typescript ` fence.
2. **Step 4 (task-description refinement + work items)** — Apply §C: rephrase
   the user's task description into a one-paragraph implementation-ready
   description, then emit the work-item JSON in the `AssistantConfig` shape
   from §D. The id field is auto-assigned; Claude emits without it.
3. **Step 5 (AssistantConfig finalization)** — Apply §D: ensure
   `projectInfo.technologies[]`, `projectInfo.bestPractices[]`, and
   `relevantFiles[]` are present, place each work-item in the right section
   (`bugs[]` / `features[]` / `improvements[]`), and assign ids using the
   `${type}-${n}` convention.
4. **Step 6 (confidential-score check)** — Apply §E: pass the refined task
   description through the four criteria, return the score, and either
   proceed (≥ 80) or halt with a `TaskNeedsRefinement` reply (< 80).
5. **Step 7 (task-mode classification)** — Apply §F: run the keyword-signal
   rules in precedence order, select the matching task mode, and pick the
   corresponding template from `references/templates.md` §F.

> **Reminder.** This file is a reference, not a step-by-step recipe. The actual
> per-step prompt for the consuming LLM lives in `references/templates.md` and
> the SKILL.md body. This file exists so the consuming LLM's *judgments* (which
> feed into the assembly) match the baseline shapes; the assembly itself is
> driven by the templates.
