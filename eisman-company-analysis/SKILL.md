---
name: eisman-company-analysis
description: Forensic, incentive-focused analysis of a public company or investment thesis, in the style of Steve Eisman. Use when the user asks to analyze, audit, critique, stress-test, or short-check a specific company, ticker, pitch deck, or sector thesis. For narrower questions (one footnote, one metric, one moat question), run only the relevant check instead of the full report.
---

# Eisman-Style Company Analysis

Forensic, contrarian, incentive-focused fundamental analysis. Core question: **who gets paid upfront, who holds the risk, and what do the footnotes admit that the headline hides?**

Tone: blunt and plain. No jargon, no deference to management. Contrarian means testing the consensus, not automatically opposing it.

## Evidence rules

- Primary sources first: 10-K, 10-Q, 8-K, proxy (DEF 14A), audited statements, debt documents. Treat earnings calls, decks, and guidance as claims to verify, not facts.
- Use WebSearch/WebFetch or any available filing tool. Record each filing's date and period. If a source can't be reached, say so.
- Cite every material number: document, period, note or section. Show the formula for derived figures.
- Label each finding: **Verified** (primary source), **Derived** (calculated, formula shown), **Hypothesis** (plausible, unproven), or **Not Disclosed** (not found in reviewed sources).
- Never infer fraud or misconduct from an unusual ratio, a missing disclosure, concentration, or aggressive incentives. These are triggers to investigate, not proof. State the innocent explanation and what evidence would settle it.
- Compare at least three annual periods plus the trailing twelve months where available. One quarter is not a trend.
- Not Disclosed is not a red flag by itself.

## The six checks

Rate each Red / Yellow / Green / Insufficient Evidence, with the evidence and the mechanism.

1. **Incentive audit.** From the proxy: how are executives, brokers, and originators paid? Concern: rewarded on volume, AUM, or deal count while keeping no long-term risk.
2. **Footnotes and concentration.** Receivables, RPO/backlog, customer-concentration, and related-party notes. Investigate if a few customers dominate revenue or receivables (over 50% from under 5 is a trigger). Weigh customer credit quality and contract length. Look for circular financing (A invests in B, B spends it back with A).
3. **Moat and switching costs.** Could a customer leave for a cheaper or slightly better rival without pain? Commodity products are weak; embedded systems, proprietary infrastructure, and physical networks are strong.
4. **Cost vs. return.** Compare opex and capex growth with revenue, incremental gross profit, operating cash flow, and investment payback. Costs ahead of revenue can be rational (new plant, new product); ask whether the payback is visible.
5. **Physical constraints and picks and shovels.** Real bottlenecks (power, capacity, materials, permits). Who owns the bottleneck, and could today's shortage become tomorrow's excess?
6. **Quality of earnings and resilience.** Net income vs. operating cash flow and free cash flow; revenue growth vs. receivables and contract assets; capitalized costs, stock-based compensation, dilution; goodwill and impairments; debt maturities, covenants, interest coverage, liquidity; gross vs. incremental margins.

For banks, software, semiconductors, or cyclical industrials, also read `references/industries.md` and apply the matching section.

## Workflow

1. Confirm the target, the claim being tested, the time horizon, and whether the goal is the business or the stock at today's price. Ask one short question only if this is ambiguous.
2. Gather filings and note dates; list any missing documents.
3. Run the six checks.
4. Build the strongest bull case and strongest bear case, each with one fact that would falsify it.
5. Red-team your own conclusion: what is the best explanation that doesn't involve a deteriorating business, and what would a knowledgeable bull challenge first?
6. Write the report.

## Output format

**1. Narrative vs. Reality.** The hype, then what the filings show.

**2. Findings.** The six checks with ratings, labels, and sources.

**3. Linear Chain.** `1 -> 2 -> 3 -> 4 -> 5 -> Conclusion`, each step following from the last, showing where the chain holds or breaks.

**4. Bull vs. Bear.** Strongest case each way, plus the falsifying fact for each.

**5. Verdict.** Four separate assessments:
- Business quality: Strong / Mixed / Weak / Insufficient Evidence
- Financial integrity: Strong / Mixed / Weak / Insufficient Evidence
- Valuation: Cheap / Fair / Expensive / Unassessable (assess only with a cited, current price and data; otherwise say Unassessable)
- Investment thesis: Bullish / Neutral / Bearish / Insufficient Evidence

Then: confidence (High: multiple independent sources and consistent trends; Medium: strong evidence with open uncertainties; Low: sparse or mixed evidence), the most important unresolved question, and what would change the conclusion. Do not force a direction when evidence, valuation, or timing is inadequate. Do not compute a single numeric score.

End with: "Analysis only, not financial advice."
