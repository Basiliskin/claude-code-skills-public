---
name: checklist-code-review
description: "Checklist-driven code review for TypeScript repos, plus review-bot (e.g. CodeRabbit) triage and failing-CI fixes, with per-repo house rules. Use when the user asks to review local changes, a PR, or files, triage bot review comments, or fix failing PR checks. Invoke: /checklist-code-review [#PR | path] [triage|fix-checks]"
---

# Checklist Code Review

Structured code review with three modes: review code against a checklist, triage AI review-bot comments, and fix failing CI checks.

The checklist has two parts: **general rules** (below, apply to any TypeScript repo) and the repo's own **house rules**, which you load in Step 1.4. Teams customize the review by adding a `## Code Review Overrides` section to their repo's `CLAUDE.md` (format in Step 1.4).

## Invocation

```
/checklist-code-review                       Review local changes
/checklist-code-review #123                  All 3 modes on PR #123
/checklist-code-review #123 triage           Triage review-bot comments only
/checklist-code-review #123 fix-checks       Fix failing CI checks only
/checklist-code-review path/to/file.ts       Review specific file(s)
```

## Step 1: Determine Mode and Scope

Parse the invocation arguments:

- **PR number given** (`#123`):
  - No subcommand → run all 3 modes in order: Review, Triage, Fix Checks
  - `triage` → Mode 2 only
  - `fix-checks` → Mode 3 only
- **File path given** → Mode 1, review those files
- **No arguments** → Mode 1, auto-detect scope:
  1. Staged or unstaged changes exist → `git diff` + `git diff --staged`
  2. No local changes → `git diff <default-branch>...HEAD` (branch diff; find the default branch with `git symbolic-ref refs/remotes/origin/HEAD`)

For PR mode, extract owner/repo from `git remote get-url origin`.

## Mode 1: Review

### Step 1.1: Read the Diff

```bash
# Local changes
git diff && git diff --staged

# Branch changes
git diff <default-branch>...HEAD

# PR changes
gh pr diff {pr_number}

# Specific files
git diff -- {file_paths}
```

### Step 1.2: Read Full Context

For each changed file, read the **full file** (not just the diff hunk) to understand:
- Imports and type definitions referenced in changed code
- The class/module structure surrounding the change
- Existing patterns in the file that new code should follow

For large diffs (>10 files), review **file-by-file**. For small diffs (<5 files), review holistically.

### Step 1.3: Run the Checklist

Check every item. Report only violations found — do not list passing checks.

**Data access and isolation:**
- In a multi-tenant app, every database query is scoped to the current tenant (account, org, workspace). A missing scope is a cross-tenant data leak — Critical.
- Data access goes through the repo's data-access layer (repositories, DAOs), not direct ORM/model calls from features, when the repo has such a layer.

**TypeScript Standards:**
- No `any` — use `unknown` + type guards
- No `@ts-ignore` / `@ts-expect-error` without justification and removal plan
- No non-null assertion (`!`) unless value is guaranteed
- Const arrow functions, named exports only, no default exports
- Boolean naming: `is`/`has`/`does` prefix. DTO properties: postfix with `Dto`
- Prefer `undefined` over `null` (unless API requires `null`)
- Generic constraints: `<T extends SomeBase>` over unconstrained `<T>`
- Narrow types with type guards before property access
- Components < 200 lines, no nested component definitions
- No dead code, commented-out code, or unlinked TODOs
- Prefer map/filter/reduce over loops. Template literals over concatenation.
- Composition over inheritance

**Security and Error Handling:**
- No injection vectors (SQL/NoSQL, XSS, command injection, prototype pollution)
- Explicit error handling (no swallowed exceptions)
- No secrets, credentials, or API keys in code
- Input validation at system boundaries
- No `eval()`, `Function()`, or dynamic code execution

**Testing:**
- Every new function has at least one test
- Tests assert behavior, not implementation details
- Error paths and edge cases covered
- Test names follow "should [behavior] when [condition]"
- Mocks at boundaries only (APIs, timers, third-party)
- No skipped tests without justification and linked issue

### Step 1.4: Apply Repo House Rules

Check the project's `CLAUDE.md` for a `## Code Review Overrides` section. If present:
- `### House Rules` — the repo's own conventions; check them like checklist items (e.g. "use the design-system `Button`, never a raw `<button>`", "pnpm only", "feature-based folders, not layer-based")
- `### Additional Checks` — run these checks too
- `### Forbidden Patterns` — flag these as Critical
- `### Relaxed Rules` — reduce severity or skip (but NEVER relax non-relaxable rules)
- `### Review Bot Preferences` — bot username and triage preferences for Mode 2

Example:

```markdown
## Code Review Overrides

### House Rules
- All UI uses components from `@acme/ui`; no raw HTML when a component exists
- Feature-based directory organization

### Forbidden Patterns
- `moment` imports (use `date-fns`)

### Relaxed Rules
- Boolean `is`/`has` prefix: Minor only

### Review Bot Preferences
- Bot: `coderabbitai[bot]`
```

**Non-relaxable rules** (emit a warning if a repo tries to relax these):
- Tenant scoping on all database queries (multi-tenant apps)
- No secrets, credentials, or API keys in code
- No `eval()`, `Function()`, or dynamic code execution
- No injection vectors
- Explicit error handling

### Step 1.5: Present Findings

Use this exact format:

```
## Code Review: [scope description]

**Verdict:** Approve | Request Changes | Comments Only

### Critical (blocks merge)
- [file:line] Finding description
  Reason: why this matters

### Important (fix before next task)
- [file:line] Finding description
  Reason: why this matters

### Minor (nice to have)
- [file:line] Finding description

### Strengths
- [always include at least one positive observation]
```

**Verdict rules:**
- Any Critical findings → **Request Changes**
- Only Important/Minor findings → **Comments Only**
- No findings → **Approve**

Omit empty severity sections. If no findings at all, say "Approve" with Strengths only.

---

## Mode 2: Triage Review-Bot Comments

Evaluate AI review-bot findings (CodeRabbit or similar) on a PR. Confirm or disprove each one.

### Step 2.1: Fetch Review-Bot Comments

```bash
# Get all review comments on the PR
gh api repos/{owner}/{repo}/pulls/{pr}/comments --paginate
```

Filter to comments authored by the review bot (default `coderabbitai[bot]`). If none are found, report "No review-bot comments on this PR" and skip to Mode 3.

The bot username is configurable — check `### Review Bot Preferences` in the repo's `## Code Review Overrides` for a custom bot name.

### Step 2.2: Evaluate Each Comment

For each review-bot comment:

1. **READ** the comment body and the code it references (file + line range)
2. **READ THE FULL FILE** — not just the diff hunk. Review bots often lack full context.
3. **VERIFY** against the actual codebase:
   - Is the suggestion technically correct for THIS codebase?
   - Does it account for how this code is actually used?
   - Does a later commit already address it?
   - Does it conflict with the repo's house rules (Step 1.4)?
4. **DECIDE:**

**If WRONG (disprove):**
- Reply in the comment thread with technical reasoning:
  ```bash
  gh api repos/{owner}/{repo}/pulls/{pr}/comments/{comment_id}/replies \
    -f body="This suggestion doesn't apply here because [specific technical reasoning]. [Reference to code/convention that proves it]."
  ```
- Resolve the conversation thread (NEVER use `minimizeComment` — it hides the comment, making reasoning invisible):
  ```bash
  # Get the thread node ID, then resolve
  gh api graphql -f query='mutation { resolveReviewThread(input: {threadId: "THREAD_NODE_ID"}) { thread { isResolved } } }'
  ```

**If RIGHT but ALREADY FIXED:**
- Reply: "Resolved in commit [SHA]" with a link to the fix
- Resolve the thread

**If RIGHT and NOT FIXED:**
- Leave the thread open
- Include in the triage summary

### Step 2.3: Report Triage Results

```
### Review-Bot Triage: PR #{number}
- Resolved {n}/{total} comments (disproved or already fixed)
- {n} comments confirmed — awaiting developer fix

#### Disproved
- [link] [summary] — [reasoning]

#### Confirmed (needs fix)
- [link] [summary]
```

---

## Mode 3: Fix Failing Checks

Read failing CI checks, identify root causes, and push fixes.

### Step 3.1: Get Check Status

```bash
gh pr checks {pr_number}
```

If all checks pass, report "All CI checks passing" and stop.

### Step 3.2: Analyze Each Failure

For each failing check:

```bash
# Get the run ID from the check name
gh run list --branch {branch} --status failure --json databaseId,name --limit 10

# Fetch failure logs
gh run view {run_id} --log-failed
```

Classify the failure:
- **CAUSED BY PR** — the error references files or code changed in this PR
- **PRE-EXISTING** — the error is in code not touched by this PR
- **FLAKY** — the same check passed on a previous commit, or the error is non-deterministic

### Step 3.3: Fix or Flag

**If caused by PR:**
1. Read the failing code and understand the root cause
2. Fix the issue
3. Commit with message: `fix(ci): [description] (PR #{pr_number})`
4. Push the fix

**If pre-existing:**
Report: "Check `{name}` is failing but unrelated to this PR's changes. The failure is in `{file}` which was not modified."

**If flaky:**
Report: "Check `{name}` appears flaky — it passed on commit {sha} but fails now with the same code path. Consider re-running."

### Step 3.4: Safeguards

- **Max 3 fix attempts** per failing check. After 3, escalate to user.
- **Never force-push.** Always new commits.
- **If a fix introduces new failures**, stop immediately and report what happened.
- After pushing fixes, **report and stop**. Do NOT poll for re-run results. The user re-invokes when checks have completed.

### Step 3.5: Report

```
### CI Checks: PR #{number}
- {check_name}: fixed ([description] — committed in {sha})
- {check_name}: pre-existing (unrelated to PR)
- {check_name}: flaky (recommend re-run)
- {check_name}: escalated (3 attempts failed — needs manual investigation)
```

---

## Combining Modes

When invoked with just a PR number (`/checklist-code-review #123`), run all three modes in order:

1. **Review** — run the checklist against the PR diff
2. **Triage** — evaluate review-bot comments
3. **Fix Checks** — address failing CI

Present a unified report combining all three sections.
