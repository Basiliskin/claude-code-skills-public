# Listing analysis

The Freelancer.com listing is the **single source of truth** for a bid measurement. This reference
defines what a valid listing input looks like (the **listing input contract**) and how to extract the
signals every downstream stage consumes. There is no repository to resolve and nothing to fetch: the
pasted listing text is all the evidence there is.

## Listing input contract

A bid measurement starts from one pasted listing. A valid input is the complete listing text —
verbatim, not summarized — covering three input kinds:

1. **Pasted contest/project text** — the title, the description, the stated requirements or
   acceptance criteria, and any attached-spec summaries the client posted.
2. **Stated budget/prize** — the budget line, the prize amount, or the absence of either. For a
   contest the stated prize is a *potential reward*, not a guaranteed payment.
3. **Contest rules** — the deadline, the winner-selection process, entry rights, and any
   client-stated conditions on who gets paid and for what.

Generic placeholders — `<project title>`, `<description>`, `<budget or prize amount>`, `<contest
rules>` — stand in for any single listing's content. Nothing in a bid measurement is sourced from
anywhere but this pasted text. If a listing is missing any of the three kinds, that is recorded as a
gap, never filled from memory.

## Signal extraction

Signals are the observable features of a listing that downstream stages reason about. Four signal
classes are extracted.

### 1. Scope signals

Observable statements about what must be built or delivered:

- An explicit feature or deliverable list
- A named stack, framework, or integration
- Acceptance criteria or "done" conditions
- Deliverable types: landing page, web app, backend/API, mobile, data processing, integration
- Scope qualifiers: "MVP", "simple", "full", "as many as possible", "v1"
- Design included or excluded

### 2. Budget-clarity class

Every listing is classified into one of four budget-clarity classes. The class is taken from the
*stated text*, never from an assumption about the client.

| Class | Text signals |
|---|---|
| **Clear fixed figure** | An exact amount with a currency: `budget $500`, `$1,000 flat` |
| **Range** | Two explicit bounds or a flexibility phrase: `$100–$200`, `budget flexible`, `around $150` |
| **Vague or absent** | No budget line, or non-committal wording: `budget negotiable`, `open to offers`, `low budget`, no budget stated at all |
| **Contest prize — not a guaranteed payment** | A prize is offered to the winner only: `prize $300`, `winner receives $500`, `prize pool` — no guarantee that any bidder is paid |

**Stated budget is not guaranteed payment.** A fixed budget on a fixed-price project is money the
client commits; a contest prize is money paid to *one* entry *if* the client awards it. The class
must distinguish the two, because the honest bid value treats them differently.

### 3. Red flags

Observable features that raise bid-measurement risk:

- Prize-only wording with a large requested scope
- Time pressure ("urgent", "asap") combined with minimal detail
- No deadline, or a deadline incompatible with the stated scope
- Unbounded language: "any number of ideas", "add whatever you think fits"
- Copy-pasted or generic-sounding requirements that could be sent to dozens of bidders
- Requests for spec work as the deliverable ("show us your approach first")
- IP/entry-rights clauses that claim submissions as client property

### 4. Uncertainty markers

An **uncertainty marker** is the explicit `unknown/unbounded/needs clarification` flag attached to
any estimate, bid value, pitfall, or pre-bid question that the listing cannot substantiate. A marker
is produced when the listing is:

- Vague on scope (no feature list, no acceptance criteria)
- Conflicting on requirements (two statements that cannot both be true)
- Silent on budget (no figure, no range)
- Underspecified on a feature the downstream stages must measure
- Unverifiable on a claim the client makes

**Never guess silently.** When scope is vague the measurement does not invent a "typical" scope or a
reasonable default; it attaches the uncertainty marker and carries it forward. Every downstream stage
inherits this rule.

## Honesty invariant

**Surface uncertainty, never guess silently.** This is the skill's honesty invariant: no estimate,
bid value, pitfall, or question may assert more than the listing text supports. Where the listing is
vague, the measurement says so. Where a figure cannot be substantiated, it is flagged, not faked.

## Signal-to-output mapping

Each signal class feeds the downstream outputs it is evidence for. No required output is emitted
without a signal source.

| Signal class | Consumed by |
|---|---|
| Scope signals | **Dev-time estimate** (estimation model) |
| Budget-clarity class, incl. the contest-prize caveat | **Honest bid value** (bid valuation) |
| Red flags | **Pitfalls** and **pre-bid questions** |
| Uncertainty markers | **Pitfalls**, **pre-bid questions**, and a flagged/uncertain estimate and bid |
| Honest bid value + pre-bid questions | **Draft bid** |
