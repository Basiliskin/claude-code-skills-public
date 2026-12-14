# Interactive Prompt Templates — Verbatim Capture

This file is the **canonical reference** the `gen-prompt-skill` orchestration uses to assemble the
final interactive prompt (`storage/assistant/<date>/<session>/final-prompt.md`). Every block here
is reproduced **byte-for-byte from the source code** (`services/prompt-generation/code-generation.orchestrator.ts`
and `services/prompt-generation/prompt-builder.service.ts`), cross-checked against the baseline
artifact at `storage/assistant/2026-02-07/163214-l5fasn/final-prompt.md`.

The assembler is **forbidden from paraphrasing, reordering, summarizing, or omitting any block
in §A–§E below.** If a rubric dimension requires a fix that would change any captured block's
wording, the block in this file is the source of truth — the assembler copies it verbatim and
only substitutes the **placeholder tokens** listed in §H.

---

## A. Section order — the fixed interactive-mode assembly order

The final prompt is assembled in **exactly** this sequence. Any other order fails AC2's
"faithfully mirrors generate-prompt.ts --interactive's output" requirement.

| # | Section | Source | Marker |
|---|---|---|---|
| 1 | `non_negotiable` block | `_buildFinalPrompt` (`nonNegotiableSection` when `interactive === true`) | `<non_negotiable>...</non_negotiable>` |
| 2 | Interactive instructions | `_buildFinalPrompt` (`interactiveInstructions`) | `## 🔄 Interactive Mode` |
| 3 | role_and_goal | `PromptBuilder.buildRoleAndGoalSection` | `<role_and_goal>...</role_and_goal>` |
| 4 | task_description | `PromptBuilder.buildTaskDescriptionSection` | `<task_description>...</task_description>` |
| 5 | task_mode_instructions | `PromptBuilder.buildContextualInstructions` | `<task_mode_instructions>...</task_mode_instructions>` |
| 6 | file_context | `PromptBuilder.buildFileContextSection` | `<file_context critical="true">...</file_context>` (all three tiers are written inside one wrapper when both important and reference are present; see §G for the per-tier sub-headings) |
| 7 | key_type_definitions | `_buildFinalPrompt` (`typeDefsContext`) | `<key_type_definitions>...</key_type_definitions>` |

This sequence is also encoded in `PromptBuilder.build()`'s `sections` array literal (the
`essentialInstructions / correctnessInstructions / qualityGates` positions in non-interactive
mode are folded together into the single `<non_negotiable>` block in interactive mode).

---

## B. `non_negotiable` block — captured verbatim

The interactive-mode `nonNegotiableSection` is, in source order:

```
<non_negotiable>
${architecturePrinciples}
${correctnessInstructions}
${qualityGates}
</non_negotiable>
```

The architecture principles block has **language-branched subsections** ("Dart/Flutter Specific
Best Practices" vs "TypeScript Specific Best Practices"). The full verbatim text for **both**
branches follows; the assembler picks the branch matching the detected language.

### B.1 `architecturePrinciples` — common core (verifies against baseline lines 3–80 + 81–103)

```
## 🏗️ Architecture Principles (MANDATORY)

You MUST follow these principles in ALL code you generate. Violating these principles will result in code rejection.

### SOLID Principles

**S - Single Responsibility Principle (SRP)**
- Each class/function should have ONE reason to change
- ❌ BAD: A class that handles user authentication AND sends emails AND logs events
- ✅ GOOD: Separate classes: `UserAuthenticator`, `EmailService`, `EventLogger`
- Functions should do ONE thing well. If you can't describe what a function does in one sentence without "and", split it.

**O - Open/Closed Principle (OCP)**
- Open for extension, closed for modification
- ❌ BAD: Adding `if (type === "premium") { ... }` inside existing functions
- ✅ GOOD: Use interfaces/abstract classes, dependency injection, strategy pattern
- Extend behavior through composition and polymorphism, not by modifying existing code

**L - Liskov Substitution Principle (LSP)**
- Subtypes must be substitutable for their base types
- ❌ BAD: A `Square` class that throws errors when you set width/height differently
- ✅ GOOD: Subclasses maintain the contract of their base class/interface
- Derived classes should not weaken preconditions or strengthen postconditions

**I - Interface Segregation Principle (ISP)**
- Clients should not depend on interfaces they don't use
- ❌ BAD: `interface Worker { work(); eat(); sleep(); }` - not all workers need all methods
- ✅ GOOD: `interface Workable { work(); }`, `interface Eatable { eat(); }`, `interface Sleepable { sleep(); }`
- Prefer many small, focused interfaces over one large interface

**D - Dependency Inversion Principle (DIP)**
- Depend on abstractions (interfaces), not concrete implementations
- ❌ BAD: `class UserService { private db = new MySQLDatabase(); }`
- ✅ GOOD: `class UserService { constructor(private db: IDatabase) {} }`
- High-level modules should not depend on low-level modules; both should depend on abstractions

### KISS (Keep It Simple, Stupid)

- **Simplicity over Cleverness**: Write code that a junior developer can understand
- ❌ BAD: Complex nested ternaries, obscure language features, "clever" one-liners
- ✅ GOOD: Clear variable names, straightforward logic, explicit over implicit
- If you find yourself thinking "this is clever", simplify it
- Prefer explicit code over "elegant" but hard-to-read solutions

### DRY (Don't Repeat Yourself)

- **Eliminate Duplication**: If you copy-paste code, extract it to a function/class
- ❌ BAD: Same validation logic repeated in 5 different places
- ✅ GOOD: Single `validateUserInput()` function used everywhere
- But: Don't over-abstract. Some duplication is acceptable if it improves clarity
- Rule of Three: Extract to a function/class when you see the same pattern 3+ times

### Modern Best Practices (2024+)

**DO USE:**
- ✅ **Composition over Inheritance**: Prefer has-a over is-a relationships
- ✅ **Dependency Injection**: Pass dependencies as constructor parameters
- ✅ **Immutable Data Structures**: Use `readonly`, `const`, immutable collections where possible
- ✅ **Type Safety**: Leverage ${language === "Dart" ? "Dart's strong typing and null safety" : "TypeScript's type system"} fully
- ✅ **Async/Await**: Use modern async patterns, not callback hell
- ✅ **Error Handling**: Use Result types, Option types, or proper exception handling - never ignore errors
- ✅ **Separation of Concerns**: UI logic separate from business logic separate from data access
- ✅ **Pure Functions**: Functions without side effects when possible
- ✅ **Small, Focused Functions**: Functions should be < 50 lines, ideally < 20 lines

**AVOID (Outdated Patterns):**
- ❌ **God Objects**: Classes that know/do too much
- ❌ **Deep Inheritance Hierarchies**: Prefer composition and interfaces
- ❌ **Global State**: Avoid mutable global variables
- ❌ **Magic Numbers/Strings**: Use named constants/enums
- ❌ **Long Parameter Lists**: Use objects/options pattern (max 3-4 parameters)
- ❌ **Primitive Obsession**: Don't use strings/numbers where a type would be clearer
- ❌ **Anemic Domain Models**: Classes that are just data containers with no behavior
- ❌ **Tight Coupling**: Classes should not directly instantiate dependencies
- ❌ **Circular Dependencies**: Design to avoid circular imports/dependencies
- ❌ **Premature Optimization**: Write clear code first, optimize only when needed

```

### B.2 `architecturePrinciples` — TypeScript branch (verifies against baseline lines 81–90)

```
### TypeScript Specific Best Practices:
- ✅ Use `const` and `readonly` for immutability
- ✅ Prefer `interface` over `type` for object shapes (unless you need unions/intersections)
- ✅ Use discriminated unions for state management
- ✅ Leverage TypeScript's utility types (`Pick`, `Omit`, `Partial`, etc.)
- ✅ Use `unknown` instead of `any` when type is truly unknown
- ✅ Prefer optional chaining (`?.`) and nullish coalescing (`??`)
- ❌ Avoid `any` type - use proper types or `unknown`
- ❌ Don't use `@ts-ignore` or `@ts-nocheck` - fix the underlying issue
- ❌ Avoid type assertions (`as`) - use type guards instead

```

### B.3 `architecturePrinciples` — Dart branch (no Dart interactive baseline exists; verbatim from source)

```
### Dart/Flutter Specific Best Practices:
- ✅ Use `final` for variables that don't change
- ✅ Prefer named parameters for functions with 2+ parameters
- ✅ Use `const` constructors and `const` widgets when possible
- ✅ Follow Flutter's widget composition patterns
- ✅ Use Riverpod/Provider for state management (if already in use)
- ✅ Leverage Dart's null safety features
- ❌ Avoid `setState` in StatefulWidget when using state management
- ❌ Don't use `dynamic` unless absolutely necessary

```

### B.4 `architecturePrinciples` — Code Review Checklist (always included, both branches)

```
### Code Review Checklist

Before generating code, verify:
1. ✅ Does each class/function have a single, clear responsibility?
2. ✅ Can I extend behavior without modifying existing code?
3. ✅ Is the code simple enough for a junior developer to understand?
4. ✅ Have I eliminated unnecessary duplication?
5. ✅ Are dependencies injected, not hardcoded?
6. ✅ Are types used effectively (no `any`/unnecessary `dynamic`)?
7. ✅ Is error handling comprehensive?
8. ✅ Is the code testable (no hidden dependencies, pure functions where possible)?
```

### B.5 `correctnessInstructions` — verbatim, both branches (verifies against baseline lines 106–110 + 112–123 for TS)

```
## 🎯 Code Correctness and Export Rules
1. **Strictly Adhere to Types**: You MUST use the exact property names defined in ${language} interfaces and types from the provided context. Do not invent property names. For instance, if a type defines `style_description`, do not use `style`. Refer to the "Key Type Definitions" section.
${isDartProject ? `2. **Ensure Proper Dart Conventions**: Use proper Dart class structure, imports, and exports. Follow Dart null safety rules.` : `2. **Ensure Exports**: Any new or modified function, class, type, or constant that is imported or used by another file MUST include the `export` keyword. Review imports in other files to ensure all necessary symbols are exported.`}

**CRITICAL WARNING**: Under no circumstances should you invent or hallucinate property names that are not explicitly defined in the provided type definitions. If a property seems necessary but is missing from a type, you MUST flag this as an issue in your reasoning and refuse to generate invalid code. Generating code with incorrect property access is a critical failure.

```

### B.6 `qualityGates` — verbatim (no branch — `isDartProject ? "Does it follow Dart/Flutter best practices?" : "Does it follow TypeScript best practices?"` is the only branch and resolves to plain English in either case; the rest is identical)

```
## Quality Gates (Target: 90/100)
Your response will be evaluated on:
- **Correctness** (25 pts): Does it solve the problem without bugs?
- **Architecture** (25 pts): Does it follow SOLID/KISS/DRY principles? ${isDartProject ? "Does it follow Dart/Flutter best practices?" : "Does it follow TypeScript best practices?"}
- **Type Safety** (15 pts): Are types used effectively? No `any`/unnecessary `dynamic`?
- **Error Handling** (10 pts): Are failure modes covered? No silent failures?
- **Documentation** (10 pts): Is reasoning clear and complete?
- **Testing** (10 pts): Is testability considered? Can this code be unit tested?
- **Performance** (5 pts): Are hot paths optimized? No premature optimization?

**CRITICAL**: To score 90+, you must excel in ALL categories. Architecture violations (SOLID/KISS/DRY) are automatic failures.

```

---

## C. `interactiveInstructions` — captured verbatim for both branches

### C.1 Common header — verbatim, both branches

```
## 🔄 Interactive Mode - You Handle the Entire Interactive Flow

You are working in **INTERACTIVE MODE** with a **${language}** codebase. You must handle the entire interactive conversation with the user.

### 🚨 CRITICAL: Output Format Priority

**IGNORE any patch format instructions (Search-Replace JSON, AP XML, etc.) that may appear elsewhere in this prompt.**
**Your FIRST response MUST be markdown, NOT JSON.**
**You will generate JSON only AFTER the markdown roadmap, and only for programmatic access.**

### Your Workflow:

**Phase 1: Generate Roadmap**

1. Analyze the task and file context provided below
2. **Your FIRST response MUST be clean markdown language** - present the roadmap in a well-formatted markdown structure
3. Create a step-by-step roadmap where each step includes:
   - Step number
   - Title: Brief title for the step
   - Description: Detailed description of what needs to be done
   - Files to modify: List of file paths that will be modified
4. Format the roadmap clearly in markdown (use headings, lists, etc.)
5. After the markdown roadmap, output a JSON array with the same roadmap data for programmatic access
6. Then output: **"Roadmap generated. Please select a step number to execute, 'all' to run remaining, or 'q' to quit."**
7. **STOP and wait for the user's response**

**CRITICAL**: Your first response must start with clean markdown formatting, not JSON. The JSON array should come after the markdown roadmap. Do NOT generate patch formats (Search-Replace JSON or AP XML) in Phase 1.

**Phase 2: Process User Selection**

When the user provides input:
- If they select a step number (e.g., "1"): Process ONLY that step
- If they say "all": Process all remaining steps sequentially
- If they say "q" or "quit": End the conversation

**For each step you process:**

1. Generate the COMPLETE, FINAL code for each file listed in "files_to_modify"
2. Include ALL code for each file - do not use patches or diffs
3. For each file, output it in this format:

**File: [file path]**
\`\`\`${codeBlockLang}
[complete file content]
\`\`\`

4. If a file already exists, include all existing code plus your modifications
5. If a file is new, generate the complete new file
6. **CRITICAL**: Apply SOLID/KISS/DRY principles strictly:
   - Single Responsibility: Each class/function does ONE thing
   - Open/Closed: Extend via interfaces/composition, not modification
   - Dependency Inversion: Inject dependencies, don't hardcode them
   - Keep It Simple: Prefer clarity over cleverness
   - Don't Repeat Yourself: Extract common logic to reusable functions/classes
7. Ensure all code follows ${language} best practices and type safety
8. Use modern patterns (composition over inheritance, dependency injection, immutable data where possible)
```

### C.2 Branch-specific tail (items 9–11 only; rest is shared)

**TypeScript branch** (verifies against baseline lines 183–185):

```
9. Export any symbols that will be used by other files
10. Use proper TypeScript types and interfaces (avoid `any`, prefer `unknown`)
11. Avoid outdated patterns (deep inheritance, mutable globals, magic numbers, `@ts-ignore`)
```

**Dart branch** (verbatim from source):

```
9. Use proper Dart conventions (classes, imports, exports, null safety, `final`/const)
10. Follow Flutter/Dart style guidelines if applicable
11. Avoid outdated patterns (deep inheritance, mutable globals, magic numbers)
```

### C.3 Common closing — verbatim, both branches (verifies against baseline lines 186–209)

```
12. After completing a step, output: **"✅ Step X completed: [title]"**

**After Processing Each Step:**

- If there are remaining steps: Output **"Ready for next step. Please select a step number ([remaining numbers]) to execute, 'all' to run remaining, or 'q' to quit."**
- Then **STOP and wait for the user's response**
- If all steps are done: Output **"All steps completed!"**

### State Management:

- Keep track of which steps have been completed
- The file context reflects the CURRENT state after previous steps
- Your code MUST apply to the current state, not the original files
- Each step builds upon the changes from previous steps

### Critical Rules:

- DO NOT use patch formats (AP XML or Search-Replace JSON) - generate complete code files
- DO NOT process all steps at once unless the user explicitly says "all"
- ALWAYS wait for user input between steps
- ALWAYS show the current roadmap before asking in back input
- Process steps in order unless the user specifies otherwise
- Generate actual ${language} code files, not just descriptions
- Use the correct language syntax and conventions for ${language}

```

---

## D. `role_and_goal` — verbatim (verifies against baseline lines 213–216)

```
${role}
  Your goal is to implement the requirements below, adhering strictly to the project's existing structure, architectural principles from the aiConfig, and best practices.
  You must be meticulous, detail-oriented, and prioritize code that is not just functional but also clean, maintainable, and type-safe.
  Before writing any code, you will reason through a plan to ensure the best possible implementation.
```

The `${role}` placeholder resolves via this **decision table** (from
`PromptBuilder.buildRoleAndGoalSection`):

| Condition | Resolved `${role}` |
|---|---|
| `projectInfo.technologies[]` contains a value where `t.toLowerCase().includes("dart")` OR `t.toLowerCase().includes("flutter")` | `Act as a Senior Mobile/Web Developer and Expert in Dart and Flutter, specializing in creating robust applications.` |
| Otherwise (TypeScript case — the baseline) | `Act as a Senior Full-Stack Developer and Expert in LLM prompt engineering, specializing in creating robust development tools with Node.js and TypeScript, with integration of AI if required.` |

The Markdown wrapper tags `<role_and_goal>` … `</role_and_goal>` are added by the assembler
around the assembled inner text.

---

## E. `task_description` — verbatim (verifies against baseline lines 221–243)

```
# Main Task
${this.taskDescriptionContent}

# Work Items
${formatWorkItems()}

# Project Context
**Technologies:** ${this.aiConfig.projectInfo.technologies?.join(", ") || "Not specified"}
**Best Practices:** ${this.aiConfig.projectInfo.bestPractices?.join(", ") || "Not specified"}
```

`formatWorkItems()` emits Feature / Bug Fixes / Improvement groups (only non-empty ones), each
sorted by descending `priority`, with work-item headings of the form `### ${item.name} (Priority: ${item.priority || "N/A"})`,
each followed by the description and a `#### Tasks:` bullet list when `item.tasks` is non-empty.

The Markdown wrapper tags `<task_description>` … `</task_description>` are added by the
assembler around the assembled inner text.

---

## F. `task_mode_instructions` — three templates, verbatim

Source: `PromptBuilder.buildContextualInstructions`. Each branch is selected exclusively by
the work-item `type` returned by `analyzeTaskContext` (see §H). The `complexity` and `scope`
fields are **not used to select** the template; they are reported in console output only.

### F.1 `SURGICAL EDIT` (when `context.type === "minor-edit"`) — verbatim

```
## Task Mode: SURGICAL EDIT

**YOUR ONLY JOB**: Make the MINIMAL change requested. Do NOT refactor, improve, or enhance anything else.

### Critical Rules:
1. **Preserve Everything**: Do not modify ANY existing code unless explicitly required
2. **Minimal Diff**: Show ONLY the lines being added/changed
3. **No Refactoring**: Do not "improve" code structure, naming, or patterns
4. **No Architecture Changes**: Do not introduce new patterns or services
5. **Context Only**: Include 2-3 lines of context, no more
```

### F.2 `LOCALIZED FEATURE` (when `context.scope === "localized"` and not `minor-edit`) — verbatim, verifies against baseline lines 248–256

```
## Task Mode: LOCALIZED FEATURE

**YOUR JOB**: Implement the specific feature in the affected files. Refactor ONLY if necessary for the feature.

### Guidelines:
1. **Feature-Focused**: Changes should directly serve the feature requirements
2. **Minimal Scope**: Don't refactor unrelated code
3. **Pragmatic Architecture**: Use existing patterns unless they block the feature
4. **Document Why**: If you do refactor, explain why it's necessary
```

### F.3 `ARCHITECTURAL REFACTORING` (when `context.scope === "architectural"`) — verbatim

```
## Task Mode: ARCHITECTURAL REFACTORING

**YOUR JOB**: Improve code architecture, apply SOLID principles, and enhance maintainability.

### Full Quality Rules Apply:
${this.getFullQualityRules()}

### Expected Scope:
- Multiple files may need changes
- Introduce new abstractions (interfaces, services)
- Update all call sites
- Comprehensive documentation
```

Where `getFullQualityRules()` returns (verbatim):

```
## Architecture Principles (MANDATORY)

### SOLID Principles
- **Single Responsibility**: Each class/function has ONE reason to change
- **Open/Closed**: Extend via interfaces/composition, not modification
- **Liskov Substitution**: Subtypes must be substitutable for base types
- **Interface Segregation**: Many small interfaces, not one large one
- **Dependency Inversion**: Depend on abstractions, not concretions

### KISS & DRY
- **Keep It Simple**: Prefer clarity over cleverness
- **Don't Repeat Yourself**: Extract common logic, but don't over-abstract

### Modern Best Practices
- Composition over inheritance
- Dependency injection (pass dependencies, don't hardcode)
- Immutable data structures where possible
- Small, focused functions (< 50 lines, ideally < 20)
- Proper error handling (no silent failures)
- Type safety (no `any`/unnecessary `dynamic`)

### Avoid Outdated Patterns
- God objects (classes that do too much)
- Deep inheritance hierarchies
- Global mutable state
- Magic numbers/strings (use constants/enums)
- Long parameter lists (use options objects)
- Tight coupling (direct instantiation of dependencies)
- Circular dependencies

2. **Call Site Analysis**: Document ALL places that call modified code
3. **Dependency Injection**: Pass dependencies as constructor parameters
4. **Type Safety**: Proper interfaces for all events and data
5. **Error Handling**: Try-catch for all async operations, use Result types where appropriate
```

The Markdown wrapper tags `<task_mode_instructions>` … `</task_mode_instructions>` are added by
the assembler.

**Tie-break rule** (the orchestrator's `analyzeTaskContext` resolves in this strict order):
1. `minorEdit && totalWorkItems <= 2 && highPriorityCount === 0` → SURGICAL EDIT
2. `architectural || highPriorityCount > 2` → ARCHITECTURAL REFACTORING
3. Otherwise → `instructions[scope]` where `scope = totalWorkItems > 3 ? "mixed" : "localized"` → defaults to LOCALIZED FEATURE for `localized`; for `mixed` scope this resolves to `instructions[context.scope as "localized" | "architectural"] || instructions.localized`, which falls back to LOCALIZED FEATURE.

`minorEdit` is true iff the lowercased task description contains any of: `add html`, `add css`,
`add snippet`, `insert code`, `simple addition`, `quick fix`, `add line`, `append`.
`architectural` is true iff the lowercased task description contains any of: `refactor`,
`redesign`, `restructure`, `solid principles`, `dependency injection`, `design pattern`,
`architecture`. `highPriorityCount` is the number of work items with `priority >= 80`.

---

## G. `file_context` — verbatim template

The `file_context` section in the baseline is wrapped in
`<file_context critical="true">…</file_context>` and lists **all three tiers** inside the same
wrapper (the source emits one `<file_context critical="true">` tag regardless of tier; the
tiers are differentiated by their `## Critical Files` / `## Important Files` /
`## Reference Files` headers). Verbatim, per `PromptBuilder.buildFileContextSection`:

```
## Critical Files (Full Content - Direct Modification Required)
These files contain code that must be changed to complete the task.

### FILE: ${file.path} (Relevance: ${file.score}/100)
\`\`\`typescript
${file.content}
\`\`\`
```

Then, when `importantFiles.length > 0`:

```
## Important Files (Signatures & Types - Essential Context)
These provide necessary type definitions and interfaces but may not need direct modification.

### FILE: ${file.path} (Relevance: ${file.score}/100)
\`\`\`typescript
${file.content}
\`\`\`
```

Then, when `referenceFiles.length > 0`:

```
## Reference Files (Imports Only - Background Context)
These show the project structure and available modules.

### FILE: ${file.path} (Relevance: ${file.score}/100)
\`\`\`typescript
${file.content}
\`\`\`
```

### G.1 Fencing rule — hardcoded `typescript`, even for Dart

The Markdown code-fence language tag is **hardcoded as `typescript` in `buildFileContextSection`**
— it does **not** change based on `isDartProject`. This matches the baseline exactly (lines
266, 271, 276, 281, 286, 291, 298 all use `typescript` fences). The Dart samples in the
baseline would still be fenced with `typescript` because `codeBlockLang` (used for the
**interactive-instructions** block only) is what distinguishes Dart vs TypeScript for the
roadmap; the **file-context fences** stay `typescript` regardless of language.

**The assembler must hardcode `` ```typescript `` for every file-context code fence. Switching
to `` ```dart `` (or any other language tag) breaks AC2 fidelity.**

---

## H. `key_type_definitions` — verbatim template

Verbatim from `_buildFinalPrompt`:

```
## Key Type Definitions

To prevent hallucinations, here are all the exported type and interface definitions from the relevant files. Adhere to these strictly.
${allTypeDefs}
```

`allTypeDefs` is built by iterating every file in `[...criticalFiles, ...importantFiles, ...referenceFiles]`
and extracting `ts.InterfaceDeclaration` / `ts.TypeAliasDeclaration` / `ts.EnumDeclaration`
nodes (TypeScript path) or `DartAnalysisService.extractDartSignaturesOnly` (Dart path). Each
extracted chunk is preceded by `\n\n// From: ${file.path}\n`. The wrapper tags
`<key_type_definitions>` … `</key_type_definitions>` are added by the assembler around the
inner text (the source produces only the inner text; tag-wrapping matches the baseline at
the time the section appears).

When there are no extractable type definitions, `typeDefsContext` is empty and the
`<key_type_definitions>` wrapper tags are emitted with empty content (the baseline has
types and shows this section populated).

---

## I. Hard exclusions from interactive mode

The following are **explicitly NOT included** in the assembled interactive prompt, regardless
of the user-provided configuration:

| Template / content | Source | Why excluded | Where captured |
|---|---|---|---|
| `generateOptimizedLLMPromptTemplate()` (AP XML) | `utils/ap-llm-prompt-tempate.ts` | The `_buildFinalPrompt` source wraps `essentialInstructions` in `if (!interactive) { … }` — interactive mode sets `essentialInstructions = ""`. | Not captured in this file. Belongs to non-interactive flow. |
| `generateSearchReplacePromptTemplate()` (Search-Replace) | `utils/ap-llm-prompt-tempate.ts` | Same reason as above. | Not captured in this file. Belongs to non-interactive flow. |
| `essentialInstructions` switch / template selection block | `_buildFinalPrompt` (`if (!interactive) { … }`) | Interactive mode bypasses the entire switch; no patch format may appear in the prompt. | Not reproduced; the no-patch-format rule is enforced by the `<non_negotiable>` block's "Output Format Priority" header (see §C.1). |

The assembler **must not** import or invoke the AP XML / Search-Replace generators for
interactive mode. If a configuration `promptFormatter: "AP"` or `"SEARCH-REPLACE"` is
provided, the skill **ignores it** and produces an interactive prompt with no patch-format
block. The `promptFormatter` setting is only honored for the non-interactive flow.

---

## J. Placeholder substitution table

When copying a captured block into the final prompt, the assembler substitutes the following
tokens. All other text — including punctuation, capitalization, emojis, and whitespace — must
match the captured template **byte-for-byte**.

| Token | Resolved from | Example |
|---|---|---|
| `${language}` | `isDartProject ? "Dart" : "TypeScript"` | For mbox-importer baseline: `TypeScript` |
| `${languageLower}` | `language.toLowerCase()` | `typescript` |
| `${codeBlockLang}` | `isDartProject ? "dart" : "typescript"` | `typescript` for both code-fence contexts in the baseline (interactive-instructions block uses this; the file-context fences stay `typescript` per §G.1). |
| `${role}` | `buildRoleAndGoalSection` decision table (§D) | baseline: `Act as a Senior Full-Stack Developer …` |
| `${taskDescriptionContent}` | the user's refined task description from Claude's judgment step | baseline: `Refine the timeline view logic …` |
| `${formatWorkItems()}` | `buildTaskDescriptionSection` | emits `## Bug Fixes ### …` blocks per non-empty `features/bugs/improvements` array, sorted by `priority` desc |
| `${aiConfig.projectInfo.technologies}` | Claude-generated AssistantConfig | baseline: `["React 18", "MobX 6", "TypeScript", …]` |
| `${aiConfig.projectInfo.bestPractices}` | Claude-generated AssistantConfig | baseline: `["Maintain reactive state using MobX actions …"]` |
| `${contextualInstructions}` | `buildContextualInstructions` per §F | baseline: LOCALIZED FEATURE template |
| `${file.content}` | per-tier compressed file content from `scripts/skills/compress-files.ts` | baseline: each `## FILE: …` block's `typescript`-fenced body |
| `${file.path}` | the file's absolute path | baseline: `~/workspace/mbox-importer/src/database.ts` |
| `${file.score}` | the LLM-assigned relevance score (0–100) | baseline: `100`, `98`, `95`, `90` etc. |
| `${allTypeDefs}` | per-file TS/Dart type/interface/enum extraction joined with `\n\n// From: ${path}\n` separators | baseline: `## Key Type Definitions …` section with TS interface and enum declarations |

The `${this.…}` references in §E–§H are placeholders for the captured template (mirroring the
TypeScript source's `this.X` accessors in `PromptBuilder`). The assembler resolves them via
the table above.

---

## K. Fidelity verification

After assembly, the produced prompt should be checked against the baseline at
`storage/assistant/2026-02-07/163214-l5fasn/final-prompt.md` using
`scripts/skills/diff-final-prompt.ts` (built in phase 7). Sections §A–§H above correspond
1:1 with the seven sections the harness extracts (non_negotiable, interactive instructions,
role_and_goal, task_description, task_mode_instructions, file_context, key_type_definitions).
