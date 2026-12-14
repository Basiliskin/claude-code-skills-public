# Review-quality rubric

This is the contract for the Stage 5 quality gate — it scores **the review report itself**, not the code. Do not paraphrase when rendering it into the critic prompt. An issue FAILS when `pass === false` or `score < minScore`.

## evidence-backed (minScore 8)

- **Label:** Every finding is backed by concrete evidence
- **Rule:** Each finding cites a `file:line` or a grep result that proves the claim; no finding rests on speculation.
- **Pass criteria:**
  - Every finding's `evidence` names a specific file:line or grep proof.
  - No finding uses hedging like "might", "could possibly" without proof.
- **Failure examples:**
  - A finding whose evidence is a general statement with no location.
  - A CRITICAL with no reproducing path or citation.

## no-false-positives (minScore 8)

- **Label:** No refuted or unsubstantiated findings survive
- **Rule:** Every finding in the report passed adversarial verification (CONFIRMED or PLAUSIBLE); nothing REFUTED remains.
- **Pass criteria:**
  - No finding contradicts the actual code as cited.
  - Findings the verifier could not substantiate were dropped, not kept.
- **Failure examples:**
  - A finding that the codebase already handles the way it claims is missing.
  - A "bug" that a cited caller already guards against.

## severity-calibrated (minScore 7)

- **Label:** Severities match real risk
- **Rule:** CRITICAL is reserved for cross-tenant/cross-user leak, security/injection, DbTenant-scope violation, or repo-wide CI breakage; lower risks are not inflated.
- **Pass criteria:**
  - Every CRITICAL maps to one of the reserved categories.
  - Style/nit-level findings are LOW, not HIGH.
- **Failure examples:**
  - A naming nit marked HIGH.
  - A tenant-scope leak marked MEDIUM.

## dimension-coverage (minScore 7)

- **Label:** All five review dimensions were addressed
- **Rule:** Correctness/security, architecture, blast radius, regression, and stability were each attempted; a dimension with no findings is stated as clean, not silently skipped.
- **Pass criteria:**
  - The report accounts for all five dimensions.
  - Blast-radius, regression, and stability are explicitly addressed, not omitted.
- **Failure examples:**
  - No blast-radius analysis despite a shared-lib change.
  - Regression axis not mentioned on a refactor PR.

## scope-vs-description (minScore 7)

- **Label:** The change was checked against its stated scope
- **Rule:** PR claims and test-plan boxes were compared against the actual diff; mismatches are surfaced.
- **Pass criteria:**
  - Each claim is confirmed shipped or flagged as not shipped.
  - Unchecked or undelivered test-plan items are noted.
- **Failure examples:**
  - The report never mentions the PR description.
  - A claimed behavior missing from the diff goes unflagged.

## actionable-fixes (minScore 6)

- **Label:** Every finding has a concrete fix
- **Rule:** Each finding proposes a specific change an author can act on, not a vague direction.
- **Pass criteria:**
  - Each finding's `fix` names the change to make.
  - No fix is "improve this" or "consider refactoring" without specifics.
- **Failure examples:**
  - A finding with an empty or hand-wavy fix.
  - "Rethink the design" with no concrete step.
