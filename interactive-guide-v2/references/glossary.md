# Glossary specification (Requirement 3)

## Coverage — total, no exceptions

Every abbreviation, acronym, and initialism that appears **anywhere in the produced guide** gets exactly one Glossary row. Anywhere means all of these, not just running prose:

- section headings and the guide title
- body prose and bullet lists
- **table cells** — including rows of the Do/Don't table
- **code blocks**, in identifiers as well as strings
- **code comments**, including the inline decision comments on Do/Don't pairs
- pseudo-code in the Mental model section
- diagram labels and figure captions
- the Defend-it drill questions and model answers

There is no "too obvious to define" exemption. `API`, `HTTP`, and `SQL` get rows like everything else. The reader may be senior and still new to the topic's vocabulary, and a Glossary with holes cannot be trusted, so they stop using it.

### What counts

Any token of two or more characters that stands in for a longer form:

- All-caps runs: `WAL`, `CRDT`, `SLA`, `ACID`, `RPC`
- Mixed-case and punctuated forms: `TL;DR`, `i18n`, `e2e`, `gRPC`, `I/O`
- Language and format short names when used as abbreviations: `TS` for TypeScript, `CSS`, `HTML`

**Deliberate exclusions,** with the reason:

- The four target languages written in full — TypeScript, Go, Rust, Python — are names, not abbreviations. `TS` used as a short form *is* included.
- Ordinary English abbreviations that are not domain terms: `e.g.`, `i.e.`, `etc.`. They abbreviate Latin, not a concept the reader must learn.
- Symbols and operators (`->`, `::`, `?.`). Explain these inline where they appear if they are unfamiliar; they are not glossary entries.

### Mechanical check before emitting the guide

1. Scan the full draft — every section, including code blocks and comments — for `\b[A-Za-z][A-Za-z0-9;./]*[A-Z][A-Za-z0-9;./]*\b` tokens of length ≥ 2 that contain at least two capitals, plus the known mixed-case forms listed above.
2. Remove the deliberate exclusions.
3. Diff that set against the Term column of your Glossary.
4. Any term in the draft but not in the table is a missing row. Add it. Any row whose term never appears in the draft is dead weight. Delete it.

The Glossary is a map of the text that actually exists, not a generic reference list.

## How this coexists with define-on-first-use

Rule 2 in [plain-language.md](plain-language.md) requires expanding every term inline at its first appearance. Both rules apply. This is **both-and**, not either-or — but they carry different content, so nothing is duplicated.

| | Inline first use (Rule 2) | Glossary row |
|---|---|---|
| Carries | The expansion, plus at most one clause | The authoritative meaning **in this topic's context** |
| Length | Part of the sentence it appears in | One sentence in the third column |
| Authority | None — it is a pointer | **Authoritative.** If the two ever disagree, the Glossary is correct |

**Forbidden:** re-expanding a term after its first use. Write `write-ahead log (WAL)` once, then `WAL` forever after. Repeated expansion is a defect under Rule 2, not extra helpfulness.

**Forbidden:** copying the third-column sentence into the inline expansion. Inline gets the words behind the letters; the Glossary gets what it means here.

Worked example — `WAL` in a guide on crash recovery:

- Inline, first use: "…appends to the write-ahead log (WAL) before touching the page cache."
- Glossary row: `WAL` | `Write-Ahead Log` | `The append-only file this topic's recovery path replays after a crash; nothing is durable until its record lands.`

Different content in each place. No repetition.

## Table shape — pinned

Exactly three columns, these headers, this spelling:

```markdown
| Term | Expansion | What it means here |
|------|-----------|--------------------|
| WAL  | Write-Ahead Log | The append-only file this topic's recovery path replays after a crash; nothing is durable until its record lands. |
```

Content rule per column:

- **Term** — the abbreviation exactly as it appears in the guide. Not expanded, not reformatted.
- **Expansion** — only the literal words behind the letters. No commentary, no definition. If a term has no expansion because it is not an initialism, write `—`.
- **What it means here** — one sentence, in plain language, tied to *this guide's topic*. Not a textbook definition. It must be readable by a senior engineer who does not know the topic, and it must not define the term using another abbreviation that has no row of its own.

Rules on the table itself:

- One row per term. Never two rows for the same term.
- Ordered alphabetically by Term, case-insensitive.
- Do not add, rename, reorder, or make optional any of the three columns.

## Placement — fixed

**Section 9, immediately after Gotchas & failure modes, as the last section of the guide.** This is a fixed position, not a writer's choice.

It sits at the end because it is a lookup table, not a reading step — a reader hits an unfamiliar term mid-guide, jumps to the end, and comes back. Rule 2 already means they rarely have to.

In the HTML/artifact output the table renders per [mobile-responsive.md](mobile-responsive.md): wrapped in a `.scroll-x` container, `class="glossary"`, Term column `nowrap` above the breakpoint and wrapping below it. Keep the third column to one sentence so it wraps instead of forcing a scroll on a phone.

## Seeded starter glossary

These terms are emitted by the skill itself in nearly every guide. Copy the rows you need, verbatim — the expansions are correct as written.

| Term | Expansion | What it means here |
|------|-----------|--------------------|
| API | Application Programming Interface | The contract another program calls; in this guide, the surface whose behavior you are designing and defending. |
| DDD | Domain-Driven Design | Modeling the code around the real business domain, so the boundaries in the code match the boundaries in the problem. |
| DRY | Don't Repeat Yourself | Factor out knowledge that genuinely has one owner — and leave duplication alone when the two copies change for different reasons. |
| I/O | Input / Output | Work that leaves the process — disk, network, database — and therefore can be slow, fail, or arrive out of order. |
| KISS | Keep It Simple, Stupid | Choose the least machinery that solves the actual problem; every extra layer is something to defend in the interview. |
| SOLID | Single responsibility, Open-closed, Liskov substitution, Interface segregation, Dependency inversion | The five object-design principles this guide uses to locate responsibility boundaries. |
| SRP | Single Responsibility Principle | The first letter of SOLID: one reason to change per unit of code. |
| TL;DR | Too Long; Didn't Read | The opening summary — the one sentence you would lead an interview answer with. |

**This seed is a floor, not a ceiling.** Every topic adds its own terms. Collect them as you write each section — do not leave the Glossary to the end and reconstruct it from memory, because that is exactly how code-comment and table-cell terms get missed.

**Drop rows you did not use.** If a guide never mentions `I/O`, delete that row. A dead row is a Glossary that does not match its text, which breaks the whole point of the coverage rule.
