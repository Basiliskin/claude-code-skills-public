---
name: ev-opportunity-check
description: Scores a described investing/trading/betting opportunity (a stock thesis, a crypto position, a sports or prediction bet) against the process-quality, Expected-Value decision framework from "Attributes of Quality Processes in Probabilistic Decision-Making" (David Sklanski's positive-EV framing) — never fetches live prices/odds, only reasons over what the user supplies and explicitly flags anything missing. Use whenever the user says things like "is this a good trade", "score this opportunity", "should I take this bet", "what's the EV here", "is this a good deal at this price", or describes a position/bet and asks whether it's worth taking — including when they don't use the word "EV" explicitly, as long as they're asking you to judge whether an investing/trading/betting decision is sound. Not for building a phased implementation plan (use dima-plan-roadmap-ddd-v2/v3) and not for auditing existing code against DDD/SOLID/KISS/DRY/YAGNI (use arch-principles-audit).
---

Goal: given a user-described investing/trading/betting opportunity, produce a structured analysis that
scores the *process* behind the decision, not just the expected outcome — surfacing whether the bet is
mispriced relative to its real odds, and flagging every input the analysis needed but wasn't given,
rather than inventing or looking up a number to fill the gap.

## 1. Elicit what's missing before scoring

Before running the framework, check whether the user's description gives you, for the opportunity
described:

- **A probability estimate** — the user's own estimate of P(win), or enough context to derive one.
- **A price / odds** — what it costs to take the position, or the odds being offered.
- **A payoff structure** — WinSize (upside if right) and LossSize (downside if wrong).

If any of these is missing, ask for it or state explicitly in the output that it is **MISSING** — never
estimate it yourself, and never fetch a live price, quote, or odds from any external source to fill the
gap. A number the user didn't supply does not appear in the analysis as if it had been.

## 2. Run the four-step method

Apply all four steps from the article, in order, using only the user-supplied inputs (or the flagged
MISSING placeholders from step 1):

1. **Separate process from outcome.** State the decision-quality question ("was this a good bet given
   what was knowable at the time?") separately from any outcome the user mentions ("it went up/down").
   A good process can lose; a bad process can win. Score the process, not the result.
2. **Find the market expectation gap.** The real question isn't "is this good?" — it's "is this a good
   deal at the current price?" Compare the user's estimated probability against the
   **market-implied probability** (the probability implied by the current price, spread, or odds). Name
   the gap explicitly: does the user's estimate diverge from what the market is pricing in, and in which
   direction?
3. **Quantify probabilities, and check for nonstationarity.** State which method the probability
   estimate rests on — subjective conviction, an object property, or historical frequency — and then
   explicitly ask: does the historical pattern this estimate leans on still apply, or has the underlying
   situation changed (new information, regime shift, changed conditions) since that pattern was
   observed? Do not skip this check even when it feels like a formality — it is the step most likely to
   be quietly dropped.
4. **Compute the Expected Value and check frequency/magnitude asymmetry.**

   ```
   EV = (P(win) × WinSize) − (P(loss) × LossSize)
   ```

   State the EV explicitly, using the actual numbers (or MISSING placeholders). Then note whether the
   opportunity is one where being right *less* than half the time can still be profitable, because a win
   is large enough relative to a loss (asymmetric payoff) — or whether it depends on a high hit rate.

## 3. Surface the three success factors

After the four-step score, check the decision against these three factors and call out any that are
weak or absent in what the user described:

- **Long-term orientation.** A single outcome (win or lose) cannot tell you whether the process was
  good — only a track record of similar bets can. Note this explicitly if the user is leaning on one
  past result as proof either way.
- **Independent thinking.** Flag if the thesis leans mainly on "everyone is doing this" / consensus
  sentiment rather than the user's own probability estimate — herd behavior is how mispriced bets
  become correctly priced (and how bubbles form), which erodes the edge this framework is trying to
  find.
- **Loss-aversion / bias check.** Name explicitly whether the **disposition effect** (holding losers too
  long, selling winners too early), **anchoring** (fixating on an entry price or past high), or the
  **sunk-cost fallacy** (staying in because of money already committed) appears to be shaping the
  decision as described.

## 4. Attribute the core principle

Where relevant — especially when the EV in step 2.4 comes out positive — state the framing explicitly
and attribute it: *"a bet made with positive expected value has already won, in a process sense,
regardless of how it actually turns out"* (David Sklanski). This is the reason the process, not the
single outcome, is what's being scored.

## Output format

Structure the analysis as:

1. **Inputs used** — the probability, price/odds, and payoff figures the score rests on, with any
   MISSING items called out up front.
2. **Process vs. outcome** — one line separating the decision-quality question from any outcome
   mentioned.
3. **Market expectation gap** — user's estimate vs. market-implied probability, and the direction of
   the gap.
4. **Probability method + nonstationarity check** — one line each.
5. **EV calculation** — the formula with actual numbers plugged in, plus the frequency/magnitude read.
6. **Success-factor check** — long-term orientation, independent thinking, bias check (one line each,
   naming any weak spot).
7. **Verdict** — positive/negative/unclear EV, with the Sklanski attribution when EV is positive, and a
   restatement of anything still MISSING that would sharpen the score if supplied.

## Tone

Be precise about what's actually knowable from what the user gave you, and blunt about what isn't. This
is a decision-quality lens, not investment advice or a prediction of the outcome — say so if the user
seems to be asking "will this win" rather than "was this a good bet to make." Never present a MISSING
input as if it had been estimated or looked up.
