# Facts grounding

The content engine of the `marketing-materials` generator. Every rule here is applied at generation time
using only this document plus `docs/marketing/00-product-facts.md` in the target repository; nothing here
defers to another skill's file.

## Single source of truth and sole input

`docs/marketing/00-product-facts.md` is the **single source of truth** and the **only input** to the
generator. It is produced by the `product-facts` skill before this generator runs.

- The generator never re-analyzes the repository, never re-interviews the user, and never fills gaps
  from model memory or prior context.
- If the file is missing, or lacks one of the five canonical sections, stop and tell the user to run the
  `product-facts` skill first. Never proceed by improvising.

## The five canonical sections

Every citation below is restricted to exactly one of these five headings of `00-product-facts.md`:

- `Verified facts`
- `Repository evidence`
- `User-provided facts`
- `Unknown`
- `Forbidden assumptions`

## Traceability rule

Every concrete claim in every produced file cites **exactly one** named canonical section — never zero,
never more than one, never a sixth source.

- A claim with no source is **not** emitted as a claim. It becomes a pending marker (see below), is
  parked under **Unknown**, or is dropped.
- A claim that would need two sections is split into two claims, each citing exactly one.
- A citation to any non-canonical source (a README, the repository, an external URL, a prior marketing
  file) is invalid: re-anchor the claim to the canonical section that actually supports it, or drop it.

### Worked example — compliant

> This app stores data locally. — facts source: `Verified facts`

Cites exactly one canonical section. Compliant.

### Worked example — non-compliant

> This app is the best tool for its users. — (no source)

Two problems: it asserts an unsupported superlative, and it carries no citation. Not emitted as a
claim — it is dropped, or parked under **Forbidden assumptions** if it is one of the forbidden claims.

## Never-invent rule

Never invent a feature, a benefit, a benchmark, a user count, or a competitor claim. Unsupported gaps
are recorded as open under **Unknown**, never filled by guess.

## Forbidden claims

The four forbidden claims are: **fastest**, **most secure**, **better than competitors**,
**privacy-preserving**.

- None of the four is ever emitted as a fact without explicit evidence present in `00-product-facts.md`.
- None of the four ever appears as literal prose in an emitted file, except when it is documented as an
  un-evidenced claim inside a **Forbidden assumptions** section (cited from that canonical section).
- If a user asks for one of them, do not comply with evidence you do not have: park it under
  **Forbidden assumptions** and move on.

## Pending-marker resolution

The contract skeletons (see `skeleton-templates.md`) carry `pending until ... exists` markers that record
where the suite deferred content. The generator owns all 12 files and resolves every marker:

- Pending content is the **only** content legitimately allowed to lack a canonical-section citation.
- Real copy that replaces a pending marker must carry **exactly one** canonical-section citation.
- When no facts section supports the pending item: keep it pending, park it under **Unknown**, or drop
  it — never invent content to fill the marker.
- No produced file is emitted with a leftover `pending until ... exists` marker.

## Write target

All 12 produced files land at `<resolved target root>/docs/marketing/`, where the root is resolved from
the invocation cwd (`git rev-parse --show-toplevel`) or `${CLAUDE_PROJECT_DIR}` — never from this
skill's install location. `00-product-facts.md` itself is read, never rewritten.

## Conventions

- Placeholders stay generic: `<app name>`, `<primary audience>`, `<one-sentence description>`. Never
  substitute a hardcoded project name.
- Example claims in this file are illustrative and must never be copied into produced files.
