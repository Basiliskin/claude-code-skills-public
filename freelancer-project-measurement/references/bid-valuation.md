# Honest bid value model

## The honest bid formula

The honest bid value is what the work actually costs the freelancer, at a target rate, with a
contingency for the risk a Freelancer.com listing carries:

```text
honest bid value = dev-time hours × target hourly rate + contingency
```

- **dev-time hours** — the uncertainty band from the estimation stage. The band produces a bid
  *range*: low bound times rate, high bound times rate.
- **target hourly rate** — the freelancer's hourly rate. Documented default: **$60/hour USD**.
  Unit: USD/h. User-overridable: when the freelancer states a rate, that rate replaces the default for
  the whole measurement.
- **minimum acceptable bid floor** — the lowest bid the freelancer will accept. Documented default:
  **$500 USD**. Unit: USD. The floor is the hard lower bound on any bid value.
- **contingency** — the risk margin. Base **20%** of time-at-rate, plus **+5%** per missing
  scope-driving signal that widened the estimate band, plus **+10%** if the band carries an
  unknown/unbounded component, capped at **50%** total.

## Valuation procedure

1. Take the dev-time band `[L, H]` from the estimation stage, with its confidence and any
   unknown/unbounded markers.
2. Compute the contingency range: `low = 20%`, and
   `high = min(20% + 5%×k + 10%×markers, 50%)`, where `k` is the count of missing scope-driving
   signals and `markers` is 1 if the band carries an unknown/unbounded component, else 0.
3. Compute the bid range: `low bid = L × rate × (1 + low)` and `high bid = H × rate × (1 + high)`.
4. Apply the floor: if `low bid` is below the minimum acceptable bid floor, the bid value is the
   **floor** — never below it, for any reason.
5. If the band carried an unknown/unbounded marker, the bid value is a **range with a flagged
   assumption**, never a silent single number.

## Honesty guardrail

Never undercut to match a low contest budget or prize. The honest bid value covers time at rate plus
contingency; emitting a figure below the floor as a tactic — or "rounding down to look
competitive" — is forbidden. When the stated prize or budget is below the honest value, the report
**says so**: that is a finding about the listing, not a reason to lower the bid.

## Worked example

> Uses the same illustrative listing as the estimation stage (placeholders, not a real listing):
> dev-time band **16–73h**, confidence low, integration unknown/unbounded.

- Rate = $60/h (default), floor = $500 (default).
- Missing scope-driving signals `k = 2`; unknown/unbounded component present.
- `low = 20%`; `high = min(20% + 10% + 10%, 50%) = 40%`.
- `low bid = 16 × 60 × 1.20 = $1,152`.
- `high bid = 73 × 60 × 1.40 = $6,132`.
- Both bounds exceed the $500 floor, so the floor does not override.

**Result: honest bid range $1,152–$6,132**, with an explicit note that the integration is unbounded
and the top of the range depends on clarifying it. This is a range, not a number — the listing is too
vague for a silent point bid. If the contest prize were $300, the report would flag that the prize is
below the honest value rather than drop the bid toward it.

## Draft-bid feed

The draft bid quotes the **honest bid value or the floor, never lower**. When the valuation emits a
range, the draft bid states the range and frames the final figure as depending on the pre-bid
clarifications (see `draft-bid.md`). The phrasing for a range estimate is defined there; the number
anchored is always this stage's value.
