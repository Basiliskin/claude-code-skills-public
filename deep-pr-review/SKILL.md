---
name: deep-pr-review
description: "High-rigor PR review focused on correctness and security — every finding backed by evidence (file:line, grep proof, CI output), the PR description checked against the diff, a catalog of bug patterns that slip past linters, and a clear BLOCK / WARN / PASS verdict. Use for large or risky PRs (migrations, auth/permissions, data layer, exports, shared libraries), when the user asks for a deep or thorough review, or to re-review a PR after new commits. Invoke: /deep-pr-review [#PR | path]"
---

# Deep PR Review

A slower, stricter review than `/checklist-code-review`. Where the checklist asks "does this follow the rules?", this skill asks "is this correct, is it safe, and does it do what the PR says it does?" Every finding must carry evidence; nothing is reported on a hunch.

## When to Use

- Large or risky PRs: migrations, refactors that move code, anything touching auth, permissions, the data layer, exports/imports, payments, or shared libraries.
- After `/checklist-code-review`, or instead of it, when deeper scrutiny is wanted.
- Pairs with `/ddd-architecture-review` for server layering questions — don't duplicate its checks here.
- Re-invoked on the same PR after new commits → run a **re-review round** (see Step 6).

**Skip when:** the change is trivial (typo, version bump, copy change) — say so in one line.

## Step 1: Scope

Same scope rules as `/checklist-code-review` Step 1:

- **No arguments** → local changes (`git diff` + `git diff --staged`), else `git diff <default-branch>...HEAD`.
- **`#123`** → `gh pr diff 123`, plus `gh pr view 123 --json title,body,commits,files` for the description, test plan and commit list.
- **File path** → `git diff -- {paths}`.

Optional: if the repo has a `CODEOWNERS` file, note which owners each changed path belongs to, so findings can be routed.

## Step 2: Methodology

Each of these is a rule, not a suggestion.

1. **Read the full file, not the hunk.** For moved or migrated code, compare old and new: `git show origin/<default-branch>:<old-path>` against the new file. Behavior is lost in moves more often than in edits.
2. **Check the PR description against the diff.** List every claim in the description and test plan. Flag claims the diff doesn't deliver, test-plan boxes left unchecked, and behavior the diff removes without mentioning it.
3. **Prove every claim with evidence.**
   - Cite `file:line` for every finding.
   - When you say something is or isn't used, show the grep (e.g. "`formatInvoice` is only referenced from its own test file — `grep -rn formatInvoice src/` returns 1 hit").
   - Cite CI run URLs and exact error/warning counts.
   - Separate **pre-existing** problems (verified on the default branch) from problems **introduced by this PR**. Only the second kind can block it.
4. **Spot-check mechanical changes.** Bulk import rewrites, renames and `git mv` don't need line-by-line review; sample a few and let the type checker be the safety net. Say what you sampled.
5. **Trust the tooling.** Don't re-review what lint, type checking, tests or visual-regression already cover. List those under "Skip / trust tooling" so the reader knows they weren't forgotten.
6. **Separate "block this PR" from "file a follow-up".** A real but out-of-scope problem becomes a follow-up item (a ticket, an upstream fix), not a blocker.
7. **Run every changed file against the bug-pattern catalog** in [references/bug-patterns.md](references/bug-patterns.md). It lists the bug types that pass linters and tests but break production.

## Step 3: Bug-Pattern Catalog (summary)

Full detail, detection hints and examples in [references/bug-patterns.md](references/bug-patterns.md).

| # | Pattern | One-line hint |
|---|---|---|
| 1 | Cross-tenant / cross-user data leak | A read path checks fewer ownership conditions than its siblings |
| 2 | Spreadsheet formula injection | CSV export escapes `,` `"` newlines but not leading `= + - @` |
| 3 | Permission gap in the UI | A dangerous action is shown to users the server would reject |
| 4 | Description ≠ diff | The PR claims X; the diff ships Y |
| 5 | Behavior dropped in a refactor | A side effect (hook, alert, audit log) didn't survive the move |
| 6 | Error-type regression | A typed HTTP error became a plain `Error` → 500 instead of 400 |
| 7 | Divergent duplicates | N copies of the same guard with different error types |
| 8 | Lying comment / docstring | "Never throws" on a function that throws |
| 9 | Design-system bypass | Hand-rolled buttons, hard-coded colors, ad-hoc class joining |
| 10 | Missing i18n | Hard-coded English on a translated screen |
| 11 | Keyboard inaccessibility | Drag/click-only interactions with no keyboard path |
| 12 | React re-render / cache bugs | Unstable props defeat `memo`; inconsistent query keys |
| 13 | Partial bulk writes | Ordered bulk writes stop mid-batch and drop the failures |
| 14 | Build-tool traps | One dynamic import changes how a whole package is bundled |
| 15 | Public-type pollution | Internal fields leak into a public DTO / API response |
| 16 | Editing mirrored or generated code | Changes to vendored files that will be overwritten |

## Step 4: Severity and Verdict

| Severity | Examples |
|---|---|
| **CRITICAL** | Cross-tenant or cross-user data leak; exploitable security hole; missing tenant scope; CI broken repo-wide by this PR |
| **HIGH** | Injection vector; permission gap; dropped behavior; description ≠ diff |
| **MEDIUM** | Error-handling regression; divergent duplicates; design-system / i18n / accessibility; performance |
| **LOW / INFO** | Inline literals; inaccurate comments; minor inconsistency |

**Verdict:**

- **BLOCK** — any CRITICAL, or CI failing because of this PR.
- **WARN** — HIGH findings present, no hard blocker.
- **PASS (Comments)** — only MEDIUM or lower findings.
- **PASS** — no findings.

## Step 5: Output Format

Emit exactly this structure:

````
## PR Review — #NNNN

**PR intent:** <one line> · **Estimated human review time:** ~N min

| CRITICAL | HIGH | MEDIUM |
|---|---|---|
| n | n | n |

**Verdict:** BLOCK | WARN | PASS (Comments) | PASS

**Scope:** read in full: <files> · spot-checked: <files> · skipped: <files, why>

### Strengths
- <at least one, specific — name the file and what is good about it>

### Skip / trust tooling
- <lint / type check / tests / CI / visual regression — what each covers>

### Findings

**[SEVERITY] <one-line title>**
`path/to/file.ts:42` — <evidence: what the code does, with a cross-reference to the sibling code that does it right>
Fix:
```ts
<concrete code>
```

### Follow-ups (not blocking)
- <item> — <where it should be filed>

_Reviewed with /deep-pr-review_
````

Omit empty sections except Strengths and Skip / trust tooling.

## Step 6: Re-review Rounds

When invoked again on a PR you reviewed before:

1. Fetch the new head commit SHA.
2. Re-check each earlier finding against it: ✅ fixed, 🚩 still open (with evidence), or ➖ no longer applies.
3. Review everything that landed after the last review — new features, deletions, reverts — as if new. Call out anything that was never reviewed.

## Step 7: Triaging Other Comments (optional)

When bots or other reviewers have commented:

- Disprove wrong comments with evidence ("not an issue: `pagination.ts:18` already guards against page 0").
- Confirm right ones and fold them into your findings.
- If one of your own earlier findings was wrong, say so plainly.
