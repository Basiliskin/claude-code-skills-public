# Pitfalls and pre-bid questions

This catalog maps **observable listing signals** to pitfalls a freelancer should know before bidding
and the **de-risk question** to ask the client about each one. Every entry names the exact listing
feature that triggers it; `[omission]` in the Signal field marks an entry keyed to a feature the
listing *lacks*. Where a claim about Freelancer.com market norms cannot be verified from the listing
itself, the entry is tagged **`[UNCERTAIN]`** and phrased as a risk to probe, not a stated fact about
the client.

Rules for use:

- Select only entries whose signal actually matches the listing under measurement.
- Never assert a client behavior, award outcome, or scope fact the listing does not support.
- Every selected pitfall must be reported together with its de-risk question; questions are never
  emitted without their pitfall, and pitfalls never without their question.
- Entries are generic by signal type and grounded in Freelancer.com contest norms (award
  discretion, prize-only payment, bidder competition), not in any single listing.

## Category A — Vague or underspecified scope

**1. No feature list, no acceptance criteria** `[omission]`
- **Signal:** `[omission]` — the listing states a project but names no features and no acceptance
  criteria for "done".
- **Pitfall:** The delivered scope is whatever the bidder proposes, so a later "you didn't build X"
  disagreement is likely. Dev-time and bid are unmeasurable until scope is nailed down.
- **De-risk question:** "Can you share the full feature list and what counts as 'done' before I
  commit to a figure?"

**2. "Simple" / "quick" words with a large implied scope**
- **Signal:** The listing says `simple`, `quick`, or `easy` while describing a substantial deliverable.
- **Pitfall:** The client's idea of "simple" rarely matches reality; the low-effort framing sets an
  expectation the honest estimate will exceed.
- **De-risk question:** "What does 'simple' include and exclude? Can you point me to an example you
  consider simple?"

**3. Conflicting requirements**
- **Signal:** Two statements in the listing that cannot both be true (e.g., "mobile-first" and
  "desktop-only admin").
- **Pitfall:** At least one requirement is wrong; building to both is waste and rework.
- **De-risk question:** "Two requirements seem to conflict — `<X>` and `<Y>`. Which is the current
  source of truth?"

## Category B — Contest award and payment norms

**4. Prize-only contest** `[UNCERTAIN]`
- **Signal:** `prize $X`, `winner receives $X`, `prize pool` — money attached to the winner only.
- **Pitfall:** The prize is paid to one entry *if* the client awards it; other bidders' spec work is
  unpaid. Even the winner's payment is not guaranteed until award. `[UNCERTAIN]`: per Freelancer.com
  contest rules the client may not be obligated to award if no entry meets the stated requirements.
- **De-risk question:** "Is the prize guaranteed if we meet the stated requirements, and is there a
  set award date?"

**5. No stated award decision**
- **Signal:** Contest format with no award date or selection process — `winner selected by the client`
  with no timeline.
- **Pitfall:** The contest may run indefinitely or be awarded to no one; time spent on spec work has
  no committed return.
- **De-risk question:** "When will the winner be selected, and when is payment released?"

**6. Spec-work request**
- **Signal:** The listing asks bidders to submit an approach, sample, or partial work first (`send us
  your approach`, `show us a prototype`).
- **Pitfall:** The contest is effectively commissioning free work; the winning entry may be the one
  that already did the work.
- **De-risk question:** "Is the approach you're asking for part of the paid deliverable, or a free
  pre-qualification?"

## Category C — Scope creep and unbounded work

**7. Unbounded feature language**
- **Signal:** `add whatever you think`, `as many features as you can`, `bonus for extras`, `open to
  ideas`.
- **Pitfall:** Scope is unbounded by the listing; the quoted price is a floor the client will push
  past at no additional cost.
- **De-risk question:** "Can we agree on a fixed feature set for the quoted price, with anything
  beyond it quoted separately?"

**8. Urgency with a large scope**
- **Signal:** `urgent`, `asap`, or a tight deadline combined with a substantial deliverable.
- **Pitfall:** Rushed work on a fixed bid invites scope creep and blame for delays; the honest
  estimate may not fit the deadline.
- **De-risk question:** "What is the hard deadline, and which features are the must-have core if the
  deadline can't fit the full list?"

## Category D — Client and process risk

**9. Many bidders already entered** `[UNCERTAIN]`
- **Signal:** The listing shows a high bidder or entry count, or states `already X bids`.
- **Pitfall:** With many entries the client often selects on price alone, so an honest bid can lose to
  a low-ball. `[UNCERTAIN]`: bidder-count effects vary by contest and are not verifiable from the
  listing.
- **De-risk question:** "How will you choose among entries — lowest price, fastest turnaround, or the
  strongest fit?"

**10. Copy-paste / generic requirements**
- **Signal:** Requirements read as boilerplate that could be sent to dozens of bidders unchanged.
- **Pitfall:** The client may be price-quote harvesting or may not have reviewed the project since
  posting; the "requirements" may not reflect reality.
- **De-risk question:** "Is the project as described current? What has changed since the listing was
  posted?"

**11. Entry-rights / IP clause** `[UNCERTAIN]`
- **Signal:** Contest terms claim submissions as client property, or grant the client rights to all
  entries.
- **Pitfall:** By entering, the bidder may transfer rights to their approach or spec without payment
  unless the entry wins. `[UNCERTAIN]`: the exact rights depend on the contest terms, which the
  listing may not fully state.
- **De-risk question:** "Can you clarify the entry-rights clause? We'd like to retain rights to
  non-winning submissions."

**12. No stated budget or prize** `[omission]`
- **Signal:** `[omission]` — the listing states no budget line and no prize amount.
- **Pitfall:** With no budget anchor, the client's price expectation is unknown; a bid is either too
  high (ignored) or a silent guess (dishonest).
- **De-risk question:** "Do you have a budget range you're comfortable with, so I can scope the bid to
  what the work honestly costs?"
