# Claude Code dev-time estimation model

## Honesty guardrail

Never rubber-stamp a low dev-time to win. The dev-time estimate is the time the work *honestly takes*
when built with Claude Code, not the smallest number that looks competitive. Where the listing is
vague, surface the uncertainty — widen the band or emit an unknown marker — rather than guess hours.

## Estimating dev-time

Dev-time is expressed as an **uncertainty band**, never a single point value. A band has a low and a
high bound. Band width reflects signal confidence: the vaguer the listing, the wider the band.

### Base effort bands

Anchor the estimate in a base band per deliverable type (Claude Code dev-time, single developer):

| Deliverable type | Base band |
|---|---|
| Landing page / static marketing page | 4–10h |
| Small CRUD web app | 16–40h |
| Backend API + data model | 20–50h |
| Integration with a third-party service | 8–20h |
| Data processing / migration | 8–24h |
| Full-stack MVP (web app + API + DB) | 40–90h |
| Mobile app | 50–120h |

When a listing names several deliverable types, add their base bands and widen the result.

### Freelancer-tuned effort multipliers

The multipliers adjust the base band for the conditions Freelancer.com listings actually create. Each
factor is keyed to an observable listing signal.

| Listing signal | Effort factor | Multiplier |
|---|---|---|
| Incomplete spec (no acceptance criteria, thin feature list) | Design decisions and rework shift to the builder | ×1.3 |
| Unspecified stack or integrations ("connect to our existing service", no tech names) | Discovery and compatibility work; if unverifiable, attach an unknown marker | ×1.25 |
| Contest format (single award, no paid revisions) | Build defensively and document scope up front | ×1.15 |
| Scope-creep incentive ("add whatever you think", "bonus for extras") | Scope is not bounded by the listing | ×1.2 |
| Vague or absent budget | Client expectations are unanchored; time to negotiate scope | ×1.1 |

Apply each multiplier whose signal the listing exhibits. The product of the triggered multipliers
scales the midpoint and the widened width of the base band.

### Band-width rule

Let the base band be `[L0, H0]` with midpoint `M0 = (L0+H0)/2` and half-width `W0 = (H0−L0)/2`.

1. Count the missing scope-driving signals `k` from: no feature list, no acceptance criteria, no
   named stack, no "done" condition.
2. Apply the multipliers: product `P` = the product of every triggered multiplier.
3. `W = W0 × (1 + 0.25k) × P` and `M = M0 × P`.
4. Final band `= [M − W, M + W]`.

If the final half-width exceeds **2× the base half-width** (`W > 2 × W0`), the band is reported with
**confidence: low** and is never presented as a firm estimate. If the accumulated vagueness reaches an
unknown-marker condition (below), the band is replaced by the marker instead of widened further.

## Unknown / unbounded markers

An estimate is marked **unknown/unbounded** — never given hours — when the listing:

- Names no features and no acceptance criteria at all
- Names a deliverable that depends on an unverifiable integration ("your existing backend", no API
  docs, no endpoints)
- Describes scope in a way that is unbounded by any stated limit ("as many features as you can")

A marked component propagates: the final estimate carries the marker and the report flags the
uncertainty instead of presenting a clean number. Silent gaps are never filled with a default hour
count.

## Worked example

> Illustrative example only — placeholders, not a real listing.

`<project title>`: "Build a small web app for `<our service>`, connect it to `<our existing
backend>`; `<budget flexible>`; contest, winner selected by `<the client>`."

Signals extracted:

- Deliverable type: small CRUD web app → base band **16–40h** (`M0 = 28`, `W0 = 12`)
- Unspecified stack + "our existing backend" (no API docs) → ×1.25, integration gets an unknown marker
- Contest format → ×1.15
- Vague budget → ×1.1
- Missing scope-driving signals: no acceptance criteria, no "done" condition → `k = 2`

Math:

- `P = 1.25 × 1.15 × 1.1 ≈ 1.58`
- `M = 28 × 1.58 ≈ 44.2`
- `W = 12 × (1 + 0.5) × 1.58 ≈ 28.4`
- Band `= [44.2 − 28.4, 44.2 + 28.4] ≈ [15.8, 72.7]` → **16–73h**

Because `W (≈28.4) > 2 × W0 (24)`, the band is reported **confidence: low**. The integration
component is marked **unknown/unbounded** — there are no API docs to measure against, so it could
absorb 10h or 40h, and that uncertainty is surfaced, not hidden.

**Result: dev-time band 16–73h, confidence low, integration unknown/unbounded.** No money appears in
this model; bid value is computed from this band in the bid valuation stage.
