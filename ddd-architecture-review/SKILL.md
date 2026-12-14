---
name: ddd-architecture-review
description: "Deep architecture review of server-side TypeScript code — DDD layering, pure domain logic, reuse of existing libraries, repository naming by query intent, deps-object constructors, structured errors, factories, and tenant scoping. Use when reviewing backend changes, for a deeper pass after /checklist-code-review, or when asked to check architecture, layering, DDD alignment, or 'is this in the right place'. Invoke: /ddd-architecture-review [#PR | path]"
---

# DDD Architecture Review

Structured architectural review of server code. It **complements `/checklist-code-review`, it does not replace it** — that skill owns the generic checklist (`any`, naming, security, tests); this skill owns one question: **does logic live in the right layer, and does it reuse what already exists?**

## Invocation

```
/ddd-architecture-review                       Review local changes
/ddd-architecture-review #123                  Review PR #123's diff
/ddd-architecture-review path/to/file.ts       Review specific file(s)
```

Scope detection (identical to `/checklist-code-review` Step 1 — stay consistent):

- **No arguments** → `git diff` + `git diff --staged`; if no local changes, `git diff <default-branch>...HEAD`.
- **`#123`** → `gh pr diff 123`. Extract owner/repo from `git remote get-url origin`.
- **File path** → `git diff -- {paths}`.

## When to Use

- Reviewing backend feature work — new or changed domain / application / infrastructure code, repositories, use-cases, controllers, or error types.
- A deeper second pass after `/checklist-code-review` on a server-heavy PR.
- Asked to check "architecture", "layering", "DDD alignment", or "is this in the right place".

**Skip when:** the diff is pure UI / client-only — defer to `/checklist-code-review`.

## Step 1: Read Full Context

You cannot judge layering or reuse from a diff hunk alone.

1. For each changed file, read the **full file** — not just the hunk.
2. Read the **surrounding feature folder** to learn its established structure. If the repo's `CLAUDE.md` names a **reference feature** (a folder that shows the target layout, e.g. `adapters/`, `ports/`, `repositories/`, `services/`, `errors/`, `mappers/`, `models/`, `*.factory.ts`), read it and judge new code against it. Otherwise pick the best-structured sibling feature and say which one you used.
3. **Before accepting any new helper/util/repo method, search for an existing one.** Grep the shared libraries folder (`libs/`, `packages/`, `shared/` — whatever the repo uses) and the sibling feature folders. This is the single most common finding — most "new" code already exists somewhere.
4. If the repo keeps architecture docs (ADRs, a wiki, a `docs/architecture/` folder), consult them for any feature or entity the change touches before reasoning from scratch.

## Step 2: Architecture Checklist

Check every item. **Report only violations** — do not list passing checks.

| #   | Check                              | Flag when…                                                                                              | Severity                            |
| --- | ---------------------------------- | ------------------------------------------------------------------------------------------------------- | ----------------------------------- |
| 1   | **DRY vs existing libs**           | A new util/helper/repo method duplicates one in the shared libraries or a sibling feature.              | Important (Critical if obvious dup) |
| 2   | **Business logic in domain layer** | Decision logic / complex conditionals sit in a use-case, application, service, or controller.           | Critical                            |
| 3   | **Repository query-intent naming** | A repo method is named by implementation (`findByStatus`) instead of intent.                            | Important                           |
| 4   | **Constructor deps-object**        | A constructor takes multiple positional args instead of a single `deps` object.                         | Important                           |
| 5   | **Structured error data**          | A new error type inlines variables into the message instead of a structured, greppable `data` property. | Important                           |
| 6   | **Factory pattern**                | Complex object instantiation is inline instead of in a `.factory.ts`.                                   | Minor / Important                   |
| 7   | **FP-vs-OOP consistency**          | Functional and class/OOP styles are mixed against the surrounding feature's established pattern.        | Important                           |
| 8   | **Tenant scoping**                 | In a multi-tenant app, any DB query is missing tenant scope. Hard, non-relaxable blocker.               | Critical                            |
| 9   | **No direct model calls**          | `XModel.find()` / `.distinct()` etc. bypass the repository layer.                                       | Critical                            |
| 10  | **Naming clarity**                 | Abbreviations (`accType`, `acc`) instead of spelled-out intent.                                         | Minor                               |

### 1. DRY vs existing libs

The most frequent finding. New code routinely reimplements a utility that already lives in a shared library or a neighboring feature. Before accepting a new helper, prove the absence of an existing one (grep the shared libraries, the feature folder, and shared utils). If something similar exists, ask what the difference is and whether the existing one can be used or extended.

### 2. Business logic belongs in the domain layer

Use-cases / applications orchestrate; controllers translate HTTP; **decision logic belongs in pure domain functions**. A branchy conditional computing a business outcome inside a use-case is misplaced — move it to a pure function in the domain layer. Pure domain functions are also where tests are cheapest.

### 3. Name repository methods by query intent

A repository method's name should describe **what is being asked**, not how it's filtered — `findExpiredReservations`, not `findByStatus`. The repository translates intent into concrete query terms, so callers speak the domain's language.

### 4. Constructors take a single deps object

Inject dependencies as one object so call sites are self-documenting and order can't be swapped — `this.deps.clock`, `this.deps.repository`. Flag multiple positional constructor args.

### 5. Errors carry structured data

New error types should extend the repo's base error class (if it has one) and put variables in a structured `data` property rather than interpolating them into the message string — so the message stays constant and logs stay greppable.

```ts
// Don't
throw new Error(`Reservation ${id} expired at ${expiresAt}`);

// Do
throw new ReservationExpiredError({ data: { reservationId: id, expiresAt } });
```

### 6. Complex instantiation goes in a `.factory.ts`

When wiring an object graph requires several steps, move construction into a `<feature>.factory.ts` rather than instantiating inline in a controller or route.

### 7. Match the surrounding architecture (FP vs OOP)

A feature is either function-oriented or class-oriented; new code should match its neighborhood. Flag mixing styles within one feature.

### 8. Tenant scoping — hard blocker

In a multi-tenant app, every database query must be scoped to its tenant. No exceptions. This overlaps `/checklist-code-review` and is restated here because it is non-negotiable. Skip this check for single-tenant apps.

### 9. No direct model calls

Data access goes through repositories (which enforce tenant scope and any property-level permissions). Direct `Model.find()` / `.distinct()` calls bypass that and are a blocker.

### 10. Spell out names

No abbreviations — `accountType`, not `accType`.

## Step 3: Present Findings

Use the same report format as `/checklist-code-review` so output is interchangeable:

```
## Architecture Review: [scope description]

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

- Any Critical finding → **Request Changes**
- Only Important / Minor findings → **Comments Only**
- No findings → **Approve**

Omit empty severity sections. Always include at least one Strength — be direct but encouraging.

## Interaction with Other Skills

- Runs standalone, or **after `/checklist-code-review`** for a deeper architectural pass on server PRs.
- **Defers** generic TS (`any`, generics, non-null), security, secrets, and test-coverage checks to `/checklist-code-review` — do not duplicate them here.
- **Owns** the layering / reuse / architecture lens: where logic lives, what it reuses, how it's wired.
