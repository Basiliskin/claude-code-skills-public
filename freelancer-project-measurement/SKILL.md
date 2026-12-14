---
name: freelancer-project-measurement
description: Given a pasted Freelancer.com project or contest listing, produce an honest project measurement that answers four questions — (1) how much development time the project takes when built with Claude Code, (2) what an honest bid value is, (3) what pitfalls the project contains, and (4) what to ask the client before bidding — plus a ready-to-paste draft bid, all tuned to Freelancer.com dynamics (contest format, vague budgets, many bidders) and honest by default: vague listings surface uncertainty instead of guessing, and the bid never rubber-stamps a low figure. Use when the user pastes or references a Freelancer.com project or contest listing and wants a measured dev-time estimate, an honest bid value, pitfalls, pre-bid questions, or a draft bid to paste. Not for non-development listings (design-only, copy-only contests), not for submitting or negotiating bids on the user's behalf, not for post-award delivery planning, and not for estimating Upwork, Fiverr, or generic projects.
---

# Freelancer Project Measurement

Given a pasted Freelancer.com project or contest listing — the **single source of truth** — produce
an honest project measurement: how much development time the project takes when built with Claude
Code, what an honest bid value is, what pitfalls the project contains, and what to ask the client
before bidding — plus a ready-to-paste draft bid. No estimate, bid, pitfall, or question may assert
more than the pasted listing supports.

The measurement pipeline has five stages, always in this order:

1. **Analyze the listing** — consume the pasted listing and extract its signals
   (`references/listing-analysis.md`).
2. **Estimate dev-time** — a scope-effort uncertainty band, never a silent point estimate
   (`references/estimation-model.md`).
3. **Value the bid** — the honest bid value from rate, time, and contingency
   (`references/bid-valuation.md`).
4. **Surface pitfalls and pre-bid questions** — the signal-keyed catalog
   (`references/pitfalls-and-questions.md`).
5. **Assemble the report and draft bid** — the four-question report and the paste-ready bid, per the
   pipeline contract (`references/measurement-workflow.md`) and the bid template
   (`references/draft-bid.md`).

## Input

The skill consumes the **pasted listing text** — pasted contest/project text, stated budget/prize,
and contest rules — pasted into the conversation by the user. The pasted text is the single source of
truth: nothing is fetched, no repository is resolved, and gaps are recorded as uncertainty, never
filled from memory. If the user has not pasted the listing, ask them to paste the full listing text
before measuring.

## Output

The report is delivered **in the conversation** — an in-conversation document, not a file written to
a repository. It answers the four questions plus a draft bid:

- **Dev-time estimate** — an uncertainty band (low–high hours) with confidence; distinct from any
  dollar value.
- **Honest bid value** — the value from time at rate plus contingency, or the floor, never lower.
- **Pitfalls** — the signal-keyed pitfalls the listing actually supports.
- **Pre-bid questions** — the de-risk questions to ask the client.
- **Draft bid** — a ready-to-paste client message anchored to the honest bid value.

## Stage 1 — Analyze the listing

Follow `references/listing-analysis.md`: the listing input contract, the four signal classes, and the
honesty invariant. Every downstream output derives from a signal this stage extracts.

## Stage 2 — Estimate dev-time

Follow `references/estimation-model.md`: base effort bands, Freelancer-tuned multipliers, the
band-width rule, and the unknown/unbounded markers. Emit a band, never a single hour figure.

## Stage 3 — Value the bid

Follow `references/bid-valuation.md`: the honest bid formula, the rate and floor parameters, and the
refusal to undercut. The bid value is computed from the dev-time band, never the other way round.

## Stage 4 — Surface pitfalls and pre-bid questions

Follow `references/pitfalls-and-questions.md`: select the entries whose signals match the listing;
each pitfall carries its de-risk question. Nothing is asserted the listing does not support, and
unverifiable market claims are tagged `[UNCERTAIN]`.

## Stage 5 — Assemble the report and draft bid

Follow `references/measurement-workflow.md` for the output contract and `references/draft-bid.md` for
the paste zone. Every report item carries a source and a confidence. The draft bid quotes the honest
bid value (or the floor), never lower. Run `references/validation-rules.md` before delivering.

## Deviations from the house convention

- **No repository root.** This skill is listing-driven: it consumes pasted text as its input, does
  not resolve a target repository root, and never reads from or writes into a repository.
- **In-conversation output.** The report and draft bid are delivered in the conversation, not written
  under a `docs/` write target. The draft bid is copy-paste text for Freelancer.com.
- **Listing-driven, not repo-driven.** `docs/skils-guidelines.md` describes a repo-analysis skill
  suite; this skill consumes a marketplace listing instead. The measurement domain is additive — no
  existing skill covers estimation or bidding.

## Non-negotiables

- The pasted listing is the single source of truth; nothing is invented, fetched, or filled from
  memory.
- Never guess silently: vague listings surface uncertainty markers instead of plausible defaults.
- Never rubber-stamp a low bid: the honest bid value covers time at rate plus contingency and never
  drops below the floor to win.
- The dev-time estimate is an uncertainty band, distinct from the bid value — never conflated.
- The skill is self-contained at runtime: it reads only its own references/, never another skill's.
