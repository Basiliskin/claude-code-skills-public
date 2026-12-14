# Plain language rules (Requirement 1)

The reader is a Senior Software Engineer. They are not new to software — they are new to *this topic*. So the job is to remove the cost of decoding your sentences, not to remove the hard content.

**Plain language means simpler sentences, not simpler content.** These things are never cut to make the prose easier:

- trade-offs and the reasoning behind them
- failure modes and what triggers them
- cost and complexity characteristics (latency, memory, big-O, coordination overhead)
- edge cases
- precise domain nouns — a *write-ahead log* is not "a kind of file"

Cutting any of those to shorten a sentence is a failure of this rule, not a success. If a guide reads easily because the hard parts were removed, it fails.

**Domain vocabulary is allowed and encouraged.** This is not a jargon ban. Terms are gated on Rule 2 (define on first use), not forbidden. Two examples of the boundary:

- **Banned filler** — "It's important to note that this can be somewhat problematic in certain scenarios." Says nothing. Delete it.
- **Kept terminology** — "The write barrier stalls the mutator thread." Dense, but every word is load-bearing and has no plain-English equivalent. Keep it and define *write barrier* and *mutator thread* on first use.

---

## The rules

### Rule 1 — Concrete over abstract

Every claim names a specific thing: a real function, a real failure, a real number, a real system. No claim may rest only on abstract nouns.

**Test:** underline the nouns in the sentence. If none of them is something you could point at in a running system, rewrite it.

Banned as the *only* content of a sentence: *robustness, scalability, flexibility, maintainability, best practices, considerations, aspects, leverage, utilize, facilitate, various, appropriate, properly.* These words may appear as a label for something concrete you then name — never as the point itself.

### Rule 2 — Define every term on first use

The first time an abbreviation, acronym, or non-obvious domain term appears anywhere in the guide, it is expanded inline, immediately, in the same sentence or in parentheses right after it.

**Test:** for each term, search backwards from its first occurrence. If no expansion appears at or before that point, the rule is broken.

- Format: `write-ahead log (WAL)` — full form first, abbreviation in parentheses.
- After that first expansion, use the short form everywhere. Do not re-expand. Repeated expansion is its own defect.
- This rule covers text inside code comments, table cells, and headings — not just prose.
- Every term expanded under this rule also gets a Glossary row. See [glossary.md](glossary.md) for how the two work together and which one carries the longer explanation.

### Rule 3 — Every rule states its consequence

No bare instruction. Every "do X" is followed by what happens if you do not — a specific failure, not a vague warning.

**Test:** the sentence contains a because/otherwise clause naming a concrete outcome. "Otherwise it may cause problems" fails. "Otherwise a crash between the two writes replays the charge" passes.

A rule with no stated consequence cannot be defended in an interview, which is the entire point of the guide.

### Rule 4 — One idea per sentence, 25 words maximum

Each sentence carries one idea. Hard cap of 25 words. If a sentence needs a semicolon or a third comma-clause to hold together, split it.

**Test:** count the words. Over 25, split. This is mechanical — no judgment involved.

Paragraphs cap at 4 sentences. Longer than that, break it or turn it into a list.

### Rule 5 — Active voice, named actor

The thing doing the work is the grammatical subject. No hidden actors.

**Test:** search for *is/are/was/were/be/been* followed by a past participle (`is handled`, `are stored`, `was invalidated`). Each hit must be rewritten to name who does it, unless the actor genuinely does not matter.

- Fails: "The key is stored before the effect is committed."
- Passes: "The handler stores the key before it commits the effect."

---

## Worked rewrite

**Before** — a realistic paragraph from a guide on idempotent APIs:

> It is generally considered a best practice that idempotency be implemented in a robust manner, and various considerations should be taken into account with regard to how the key and the associated side effect are persisted, since inconsistencies can potentially arise which may be problematic for the overall reliability of the system.

Violations: Rule 1 (*best practice, robust manner, various considerations, problematic, overall reliability* — nothing concrete), Rule 3 (no named consequence — "can potentially arise" is not a failure), Rule 4 (one 52-word sentence), Rule 5 (*be implemented, be taken, are persisted* — no actor anywhere).

**After** — Rules 1, 3, 4, and 5 applied:

> The handler must write the idempotency key and the side effect in one database transaction. If it writes them separately, a crash between the two writes leaves the effect applied with no key recorded. The next retry finds no key, re-runs the work, and charges the customer twice.

Rule 4: three sentences, longest is 24 words. Rule 5: *the handler* is the actor in all three. Rule 3: the consequence is named — a double charge. Rule 1: concrete nouns throughout — database transaction, crash, retry, customer.

**Nothing technical was lost.** The Before said only that inconsistencies are possible. The After says which inconsistency, what causes it, and what the user-visible damage is. The rewrite added depth; it did not trade depth for readability. That direction is the point.

---

## Self-check line

SKILL.md cites this exact wording. Copy it verbatim; do not paraphrase.

> **Plain language:** every claim names something concrete (Rule 1), every abbreviation and domain term is expanded at its first appearance anywhere in the guide including code comments and table cells (Rule 2), every rule states the specific failure that follows from breaking it (Rule 3), no sentence exceeds 25 words and no paragraph exceeds 4 sentences (Rule 4), and no passive construction hides who acts (Rule 5) — with every trade-off, failure mode, cost characteristic, and edge case still present, because plain language means simpler sentences and never simpler content.
