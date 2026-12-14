# Pipeline order

Operational contract for the `prepare-project-marketing` orchestrator: the fixed stage sequence, the
delegation map to `product-facts`, the per-stage owning-skill groups, and the graceful-degradation
rule. This document is the behavioral source for **what the pipeline does and in which order**; the
output file layout lives in `layout-contract.md` and the emitted skeleton shapes live in
`skeleton-templates.md`.

## The seven stages, always in this order

The pipeline never reorders, merges, or drops a stage, and no stage is optional.

1. **Analyze project**
2. **Find missing information**
3. **Create product facts**
4. **Invoke positioning workflow**
5. **Create launch materials**
6. **Create content plan**
7. **Review everything**

## Delegation map — stages 1-3 go to product-facts

Stages 1-3 are not implemented by this skill. They delegate verbatim to the existing `product-facts`
skill:

- **Stages 1-3** are executed by `product-facts`, which analyzes the repository, asks the user only
  for non-derivable information, and writes `docs/marketing/00-product-facts.md` **itself**.
- The orchestrator **must not** write, modify, or re-derive `00-product-facts.md`, and must not
  re-specify how to analyze the repo or ask the user. Delegation is verbatim; there is exactly one
  source-of-truth producer.
- `00-product-facts.md` is the **single source of truth**. Every downstream skeleton emitted by this
  skill must cite it and stay consistent with it.

## Per-stage owning-skill groups — stages 4-7

Each downstream stage emits the contract skeletons of its owning group. A group's downstream skill
does not exist yet, so the stage emits that group's skeletons as **contracts**, not content.

| Stage | Owning skill group | Skeletons emitted |
|---|---|---|
| 4 — Invoke positioning workflow | `marketing-positioning` | `01-positioning.md` |
| 5 — Create launch materials | `marketing-launch` | `02-launch-strategy.md`, `04-hacker-news.md`, `05-reddit.md`, `06-product-hunt.md`, `07-indie-hackers.md` |
| 6 — Create content plan | `marketing-content` | `03-product-descriptions.md`, `08-dev-content.md`, `09-portfolio.md`, `10-social-posts.md` |
| 7 — Review everything | (no group) | `11-feedback-questions.md`, `12-tracking.md` — then the degradation-aware review |

**Recorded decision on 11/12:** the spec assigns no owner to `11-feedback-questions.md` and
`12-tracking.md`. This orchestrator emits them under the recorded decision **orchestrator-emitted** —
no downstream skill owns them; their real content is deferred until a future owning skill exists. This
decision is recorded identically in `skeleton-templates.md` and must stay consistent across the
package.

## Graceful degradation rule

Two explicit rules, always applied together:

1. **A stage whose owning downstream skill does not exist emits that group's contract skeleton marked
   `pending until <owning skill> exists` — it never aborts the pipeline and never improvises content.**
2. **A stage whose owning downstream skill does not exist must never invent content to fill the
   skeleton.** No fabricated claims, no placeholders that read like facts. A missing owning skill is
   exactly what the pending marker is for.

A pending-marked skeleton is **a contract, not finished output**. A future owning skill can complete
it without discarding prior work. The pipeline always leaves the target repo in this rollback-safe
state.

## Traceability contract

- Any concrete content in an emitted file must cite the named section of `docs/marketing/00-product-facts.md`
  it derives from.
- A claim with no traceable source is **never** emitted as a claim — it is dropped, recorded as open,
  or left for the owning skill.
- The contract skeletons emitted under this pipeline contain structure and traceability markers, not
  invented factual statements.

## Deterministic repeatability

- Stage order is the fixed sequence 1-7 above; there is no conditional reordering.
- Every stage names fixed output paths (see `layout-contract.md`); two runs from the same repo write
  the same files to the same places.
- No stage produces duplicate output — no skeleton is emitted twice, and `00-product-facts.md` is
  written only by `product-facts`.
- Wording in this contract is directive: stages **emit**, **write**, and **delegate**; nothing is
  "optional", "may", or "wherever".

## Review grounding (stage 7)

The stage-7 review is grounded in the promotion-guide behavioral rules, applied as principles:

- **One app per cycle.** The pipeline targets a single application per run; stage 7 reviews that one
  cycle and does not spread across multiple products.
- **Anti-spam and anti-fake-engagement.** Review checks that emitted material solicits genuine
  feedback rather than votes or upvotes, and never reproduces spammy or artificial-engagement
  wording.

These rules are encoded as principles here; they are not an excuse to copy promotional example copy.
The emitted skeletons stay traceable and pending-marked.
