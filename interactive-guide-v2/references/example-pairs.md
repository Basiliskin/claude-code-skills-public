# Do / Don't example pairs (Requirement 4)

Every case in the guide ships **both** a Do variant and a Don't variant. No sampling, no "where useful", no cap.

## What counts as a case

A **case** is any unit in the guide that asserts a design decision. Five kinds:

1. Every capability bullet in section 2 (Capabilities & when to use it)
2. Every principle claim in section 4 (SOLID / KISS / DRY / DDD)
3. The worked implementation in section 5, and every distinct decision inside it
4. Every row of the Do/Don't table in section 6
5. Every gotcha or failure mode in section 8

**Inclusion test:** the unit asserts a decision a reader could get wrong — choosing differently would change correctness, safety, cost, or maintainability.

**Exclusion test:** the unit is purely descriptive with no decision attached. A definition, a restated fact, a pointer to another section. Excluded units get no pair.

That exclusion is a definitional boundary, not a discretion budget. "This case is minor" and "the guide is getting long" are not exclusion grounds.

### Coverage rule

**pairs == cases.** Count the included cases in each eligible section, count the pairs in that section, assert equality. There is no per-section maximum, no per-guide maximum, and no line cap on a variant. A Deep dive guide carrying 20 or more pairs is the expected outcome, not a defect.

Sections 1, 3, and 7 (TL;DR, Mental model, Defend-it drills) carry no cases of their own. Section 3 is language-agnostic pseudo-code — the shape, before any concrete decision. Section 7 is interview simulation, where the model answer already argues both sides in prose.

## Reconciling with the section 6 table

The table and the pairs are two views of the same decisions. They must not duplicate each other.

| | Carries | Length |
|---|---|---|
| **Section 6 table row** | The rule and the one-line *why*, in prose | One line, one row |
| **Code pair** | The executable illustration of that same decision | As long as the decision needs |

- The table stays at **5–8 rows** — the highest-signal decisions only. That bound is unchanged from v1.
- Every table row also becomes a pair, because table rows are case kind 4. The row does **not** restate the code; it cross-references the pair (`see pair #3`).
- The prose "why" is written **once**, in the table row. The pair's consequence line names the concrete failure instead, which is a different sentence doing a different job.
- Pairs live in their own subsection under section 6, after the table. Pairs sourced from other sections stay with their section.

## Reconciling with the KISS quality-bar item

The quality bar asks: *"Did you cover KISS by being simple — no section that exists only to look thorough?"*

**Pair coverage is exempt from that item.** A pair is never padding, because the inclusion test binds every pair to a real decision. If a pair exists, a case exists; if a case exists, the pair is required.

In v2 the KISS item is scoped to **prose and section count**, not pair count. You may not invoke KISS to skip a pair. If a guide feels long because it has 20 pairs, the fix is a narrower topic — not fewer pairs.

## Pair template

Fixed part order. The **Don't comes first**: on a phone the grid collapses to one column, and the reader should meet the mistake before the fix.

```markdown
#### Case: <the decision, stated as a noun phrase>

❌ **Don't** — <the wrong choice in five words>

```<language>
<code>   // <what this line costs>
```

✅ **Do** — <the right choice in five words>

```<language>
<code>   // <why this line is the decision>
```

**Consequence:** <one sentence naming the concrete failure the Don't produces>
```

Rules on the template:

- **Minimal diff.** Both variants show the same scenario with the same identifiers, differing only on the decision under discussion. If the reader cannot see what changed at a glance, the pair has failed — that comparison is the whole mechanism.
- Keep each variant to what the decision needs and nothing more. Setup code, imports, and unrelated branches are noise; elide them with `…`.
- The ✅ / ❌ markers are required and go in the label, never conveyed by position alone.
- The pair renders in the user's chosen language following [language-conventions.md](language-conventions.md). The template shape is language-agnostic; the code is not.
- For HTML output, mark the pair up per [mobile-responsive.md](mobile-responsive.md) — `.pair` grid, each variant in a `<figure>`, each `<pre>` inside a `.scroll-x` wrapper.

## Inline comment discipline

A **decision-bearing line** is one where a different choice would change correctness, safety, cost, or maintainability. Only those lines get comments.

**The removal test:** delete the comment. If no real trade-off disappeared, the comment should not have been there.

- **Never narrate syntax.** `// loop over the items`, `// return the result`, `// import the module` — all forbidden. The reader is a senior engineer; they can read a `for`.
- **Never comment boilerplate.** Imports, closing braces, type declarations that carry no decision.
- **The Don't variant's comments must name the failure the line causes,** not label it. `// wrong` and `// bad practice` are forbidden. `// crash here leaves the charge applied with no key` is right.
- Comments follow the plain-language rules. Any abbreviation used in a comment is expanded on first use and gets a Glossary row — code comments are in scope for both.

Good next to rejected:

```ts
store.put(key, result);        // ✅ same txn as the effect — a crash can't split them
store.put(key, result);        // ❌ rejected: "store the key in the map"
```

The first names the invariant and what breaks without it. The second restates the code in English.

## Worked exemplar

One complete pair, obeying every rule above.

---

#### Case: where the idempotency key is committed relative to the side effect

❌ **Don't** — write the effect, then the key

```ts
async function handle(req: ChargeRequest): Promise<Receipt> {
  const prior = await store.get(req.idempotencyKey);
  if (prior) return prior.receipt;

  const receipt = await payments.charge(req.amount);  // effect commits here
  await store.put(req.idempotencyKey, receipt);       // a crash before this line
                                                      // loses the key, keeps the charge
  return receipt;
}
```

✅ **Do** — commit both in one transaction

```ts
async function handle(req: ChargeRequest): Promise<Receipt> {
  const prior = await store.get(req.idempotencyKey);
  if (prior) return prior.receipt;

  return db.transaction(async (tx) => {               // one atomic unit: both or neither
    const receipt = await payments.charge(req.amount, { idempotencyKey: req.idempotencyKey });
    await store.put(req.idempotencyKey, receipt, tx); // same tx as the charge record
    return receipt;
  });                                                 // provider key makes the retry safe
}                                                     // even if this tx itself is retried
```

**Consequence:** a crash between the two writes leaves the charge applied with no key recorded, so the next retry finds nothing, re-runs the charge, and bills the customer twice — the exact bug idempotency exists to prevent.

---

Why this exemplar passes its own spec: same function, same identifiers, same scenario in both variants, differing only on transaction boundary and provider-key propagation (minimal diff). Four comments total, each on a line where the decision lives; no import, no closing brace, no `return` is annotated (comment discipline). The Don't comments name the failure rather than labelling it. The consequence names a double charge, not "problems" (plain-language Rule 3). `TS` is not used as an abbreviation in the prose, so no new Glossary row is owed here.
