# Measurement workflow

The measurement pipeline has **five stages, always in this order**. Each stage consumes the previous
stage's output; no stage is optional and none can be reordered.

1. **Analyze the listing** — consume the pasted listing per the listing input contract and extract
   the four signal classes (`listing-analysis.md`).
2. **Estimate dev-time** — apply the estimation model to produce a dev-time band with confidence and
   any unknown/unbounded markers (`estimation-model.md`).
3. **Value the bid** — apply the bid valuation to produce the honest bid value range, the floor check,
   and any prize-vs-value note (`bid-valuation.md`).
4. **Surface pitfalls and pre-bid questions** — select the signal-keyed pitfalls whose signals match
   the listing, each with its de-risk question (`pitfalls-and-questions.md`).
5. **Assemble the report and draft bid** — build the four-question report and the ready-to-paste
   draft bid (`draft-bid.md`).

## Report output contract

The report answers exactly four questions plus a ready-to-paste draft bid. Named fields:

| Field | Question it answers | Producer stage | Content |
|---|---|---|---|
| **Dev-time estimate** | How much dev time? | 2 | Uncertainty band (low–high hours), confidence, unknown/unbounded markers |
| **Honest bid value** | What is an honest bid? | 3 | Value range or figure, the rate and floor used, contingency, any prize-vs-value note |
| **Pitfalls** | What are the pitfalls? | 4 | Signal-keyed pitfalls, each traceable to a listing feature |
| **Pre-bid questions** | What should I ask before bidding? | 4 | De-risk questions, each paired to a reported pitfall |
| **Draft bid** | Ready-to-paste bid | 5 | Client message anchored to the honest bid value, questions inline |

Every item in the report carries two fields:

- **`source:`** — the listing passage or phase input it derives from, or an explicit uncertainty
  marker (`unknown/unbounded`/`needs clarification`).
- **`confidence:`** — `high`, `medium`, `low`, or `[UNCERTAIN]`.

## Uncertainty rules

- The dev-time estimate is always a band; the bid value is a range whenever the band is wide or
  carries markers. No silent point numbers.
- A vague feature lowers the confidence or attaches a marker. A high-uncertainty report emits a range
  and a caveat — it never presents a clean figure that the listing cannot support.
- No low-ball guidance anywhere: the bid never dips below the floor and is never cut to chase a
  contest prize.

## Draft-bid assembly

Stage 5 assembles the report and the draft bid. The bid amount in the draft bid equals the report's
honest bid value (or the floor), **never lower**. The draft bid is marked ready-to-paste and carries
the uncertainty note whenever the bid value is a range.

## Application-layer boundary

The workflow **orchestrates** the domain stages (1–3) and the draft-bid template; it never re-derives
their formulas or tables. It contains no file paths, schemas, CLI steps, or write mechanics — the
report is an in-conversation document.
