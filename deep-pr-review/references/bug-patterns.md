# Bug-Pattern Catalog

Bug types that pass lint, type checking and most tests, then break in production. Run every changed file against this list. Each entry: **what it is**, **how to detect it**, and a **made-up example** showing the failure.

---

## 1. Cross-tenant / cross-user data leak

**What:** a read path enforces fewer access conditions than its sibling paths, so one user (or tenant) can see another's data.

**Detect:**
- Compare every query method on a repository: if `list()` filters by `tenantId + ownerId + isShared` but `getById()` inherits a base method that filters only `tenantId + _id`, any user in the tenant can fetch any record by ID.
- Client cache keys that don't include the tenant and user (`['notes']` instead of `['notes', tenantId, userId]`) show the previous user's data after switching account.
- Module-level caches or memoized promises (`let cached = fetchSettings()`) that are never cleared on logout or account switch.

**Example:** `NotesRepository.list()` returns only notes the user owns or that are shared; `getById()` uses the base class and returns any note in the tenant. Opening `/notes/<someone-else's-id>` shows a private note.

## 2. Spreadsheet formula injection

**What:** a CSV/Excel export writes user-controlled text that a spreadsheet executes as a formula.

**Detect:** the CSV escaping function handles `,`, `"` and newlines but not cells starting with `=`, `+`, `-`, `@`, tab or carriage return. Fix by prefixing such cells with `'`.

**Example:** a contact named `=HYPERLINK("http://evil.example","Click")` becomes a live link in the exported file.

## 3. Permission gap in the UI

**What:** the UI shows an action to users who aren't allowed to perform it. The server rejects the call, but the user sees a broken button — or worse, the server check was also missed.

**Detect:**
- A new screen version renders bulk or destructive actions without the permission check the old version had.
- Creating or editing a shared/team-wide record has no role check.
- A "can modify" helper lets broad roles edit other people's personal records.

**Example:** the redesigned table shows "Delete all" to read-only users; the old table hid it behind `canDelete`.

## 4. PR description ≠ diff

**What:** the description or test plan claims something the diff doesn't do, or the diff does something the description doesn't mention.

**Detect:** list each claim; find the code for each. Check for unchecked test-plan boxes and for removed behavior not mentioned anywhere.

**Example:** description says "adds rate limiting to the export endpoint"; the diff adds the limiter class but never registers it on the route.

## 5. Behavior dropped in a refactor or migration

**What:** code moved to a new place, and a side effect didn't come with it.

**Detect:** for each moved module, list its side effects in the old version — model hooks (`pre('save')`), event emits, alerts, audit logs, cache invalidation — then grep the whole PR to prove each one is re-installed somewhere.

**Example:** a `pre('save')` hook that sent an alert on large refunds is removed from the model during a migration to a service class; nothing in the new service sends the alert.

## 6. Error-type / handled-ness regression

**What:** a typed error (e.g. `BadRequestError`, marked "handled" for logging and retries) is replaced by a plain `Error`. Outside the main HTTP middleware, the caller now sees a 500, error tracking pages someone, and retry logic retries a request that can never succeed.

**Detect:** grep the diff for `throw new Error(` in code that previously threw a typed error; check what non-HTTP callers (jobs, queues, scripts) do with it.

**Example:** a validation guard used by both an API route and a background job now throws `Error('invalid amount')`; the job retries it 10 times and alerts on-call.

## 7. Divergent duplicates

**What:** the same guard or rule is copied N times, and the copies already differ (different error types, different edge cases). The next fix will update one copy and miss the rest.

**Detect:** grep for the guard's distinctive condition or message; compare the copies.

**Example:** three services each check `if (account.isClosed)` — two throw `ForbiddenError`, one returns `null`.

## 8. Lying comment or docstring

**What:** a comment states something the code doesn't do.

**Detect:** read docstrings of changed functions against their bodies — especially "never throws", "pure", "idempotent", "does not mutate", "read-only".

**Example:** `/** Read-only preview, never writes. */` above a function that calls `syncBankAccounts()`, which writes to an external provider.

## 9. Design-system bypass

**What:** UI built by hand instead of with the project's design system.

**Detect:** raw `<button>`/`<input>` where a component exists (including "escape hatch" props like `asChild` that exist for this case); hard-coded colors (`#1a73e8`, `rgb(...)`) instead of tokens; ad-hoc class joining (`[a, b].filter(Boolean).join(' ')`) instead of the project's class helper.

**Example:** a new dialog defines its own `BUTTON_CLASSES` string and a hex color that doesn't match the theme in dark mode.

## 10. Missing i18n

**What:** hard-coded user-facing text on a screen that is translated.

**Detect:** string literals in JSX/templates on screens whose siblings use the translation function; translation keys that already exist but aren't used, so other languages fall back to English.

**Example:** a new empty-state message is hard-coded; Spanish users see English though `emptyState.title` exists in the Spanish file.

## 11. Keyboard inaccessibility (WCAG 2.1.1)

**What:** an interaction only works with a mouse.

**Detect:** drag handles or clickable `<div>`s with `aria-hidden`, no `tabIndex`, no `role`, no key handlers. Hold shared/design-system components to a higher bar — every consumer inherits the gap.

**Example:** list reordering works only by dragging; keyboard and screen-reader users can't reorder.

## 12. React re-render and cache bugs

**What:** performance or stale-data bugs from unstable references and inconsistent cache keys.

**Detect:**
- Inline callbacks or objects passed to `memo` components (`onChange={() => ...}`, `style={{...}}`) defeat memoization.
- The same data fetched under two different query keys → two cache entries; an optimistic update writes one and the other overwrites it.

**Example:** a row component is `memo`-wrapped but receives `columns={buildColumns()}` on every render; the 500-row table re-renders fully on each keystroke.

## 13. Partial bulk writes

**What:** a bulk database write stops partway and the code reports success or silently drops the rest.

**Detect:** bulk operations with ordered execution (e.g. MongoDB `bulkWrite` defaults to `ordered: true`) on data where partial completion leaves an inconsistent state; results whose failed or skipped IDs are ignored.

**Example:** reordering 50 items with an ordered `bulkWrite`; item 20 fails validation, items 21–50 never update, and the API returns 200 with no list of failures.

## 14. Build-tool traps

**What:** a small change that alters how the whole build treats a module.

**Detect:** know your build tool's rules. For example, in an Nx monorepo, one `await import('@scope/some-lib')` marks the library as lazy-loaded, and `@nx/enforce-module-boundaries` then rejects every static import of it across the repo.

**Example:** a PR adds one dynamic import to save bundle size; lint fails in 40 unrelated files.

## 15. Public-type pollution

**What:** internal-only fields or types leak into a public contract.

**Detect:** new fields on DTOs or API responses that only one internal caller needs; identity or auth types exported from middleware files instead of a types module.

**Example:** `UserProfileResponse` gains `internalRiskScore` so one admin screen can read it; every client now receives it.

## 16. Editing mirrored or generated code

**What:** a change to files that are copied from elsewhere (vendored libraries, subtree mirrors, generated clients) and will be overwritten on the next sync.

**Detect:** paths under `vendor/`, `upstream/`, `generated/`, or anything the repo's docs or pre-commit hooks mark as synced. The fix belongs in the source repo or generator.

**Example:** a bug is fixed in `libs/ui/upstream/Tooltip.tsx`; the next sync restores the bug.
