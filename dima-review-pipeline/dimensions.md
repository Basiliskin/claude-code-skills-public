# Review dimensions

The pipeline reviews a change across five dimensions. **D1 and D2 are delegated** to existing skills so there is a single source of truth; **D3–D5 are the new axes** this pipeline adds, defined here as checklists injected into their Stage-3 prompts.

## D1 — Correctness / Security (delegated)

Runs `dima-deep-review` verbatim: evidence-backed correctness & security review, scope-vs-description checks, trust-the-tooling discipline, and its 16-category signature bug catalog (cross-tenant/cross-user leak, CSV/formula injection, RBAC gaps, dropped behavior, error-handled-ness regression, DRY divergence, DS/i18n/a11y, Mongo data-layer traps, Nx build traps, DTO pollution, subtree-mirror awareness, …). Do not re-implement it here.

## D2 — Architecture (delegated)

Runs `dima-review-architecture` verbatim: DDD layering, business-logic-in-domain, repository query-intent naming, single deps-object constructors, ErrorToLogBase + structured `data`, factory pattern, FP-vs-OOP consistency, DbTenant scoping, no direct model calls, naming clarity. Do not re-implement it here.

---

## D3 — Blast Radius

How far the change reaches, and whether it is safe at that reach. Severity scales with fan-out (a one-line change to a widely-imported shared util is higher severity than the same line in a leaf file).

- **Shared-lib edits** — files in `libs/**` consumed by many apps/features. Flag when a change to a shared util/hook/type ripples to consumers that weren't considered.
- **Changed exported contracts** — a modified function signature, DTO, API response shape, or enum where not all callers were updated in the same diff.
- **DB schema / query changes** — added/removed/renamed fields, changed indexes, altered query filters that other features read the same collection with.
- **Feature-flag surface** — new gates, or removing a flag whose off-path still has live consumers.
- **Jobs / agenda** — changes to job payloads, concurrency, or schedules that other producers/consumers assume.
- **One-way subtree mirrors** — edits under `libs/design-system-v3/upstream/` (or any mirrored subtree) that can't be maintained locally and belong upstream.
- **Cross-squad ownership** — files owned by a different squad per `MODULE_OWNERS.yaml`; the change needs that squad's review.

## D4 — Regression

Behavior the change silently drops or alters. Prefer comparing against the prior version (`git show origin/master:<path>`) and proving the drop with a grep.

- **Logic removed in a refactor/migration** — a branch, guard, side-effect (e.g. a `@pre(save)` hook, an alarm/notification) that existed before and isn't re-homed.
- **Error-type / handled-ness regression** — throwing a plain `Error` where a typed `BadRequestHttpError` (or similar) previously set `isHandled` / HTTP status; swallowed or downgraded errors.
- **Default-value / enum / status-map shifts** — a changed default, a reordered/removed enum member, or an altered status map that downstream logic keys off.
- **Changed query filters** — dropping a soft-delete / versioning / `latest` / dbTenant predicate so a query now returns different rows than before.
- **Altered public contract without caller updates** — return shape, nullability, or thrown-error contract changed but callers still assume the old one.
- **Test-plan / description drift** — the diff drops behavior the PR description still claims, or leaves a test-plan box unchecked.

## D5 — Stability / unstable code

Code likely to be flaky, non-deterministic, or fragile under load.

- **Non-determinism in testable paths** — `Date.now()`, `new Date()`, `Math.random()`, timezone-dependent logic that will make tests or output flaky.
- **Races / unawaited promises** — missing `await`, fire-and-forget writes, concurrent mutation of shared state, ordering assumptions between parallel operations.
- **`bulkWrite` / batch aborts** — default `ordered: true` aborting mid-batch and silently skipping the rest; unhandled partial-failure.
- **Unbounded work** — loops or queries with no limit/pagination, N+1 patterns, recursion without a base guard.
- **Swallowed errors** — empty `catch`, `.catch(() => {})`, promises whose rejection is never handled.
- **Missing DbTenant scope** — treated here as an instability/correctness vector as well as a security one.
- **Resource leaks** — unclosed handles, subscriptions/listeners never torn down, connections not released.
- **Flaky-test smells** — arbitrary `sleep`/timeout waits, order-dependent tests, shared mutable fixtures.
