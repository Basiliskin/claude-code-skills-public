# Language conventions for the worked example

> Forked from the `interactive-guide` (v1) skill. Edits here do not propagate to v1, and v1's edits
> do not arrive here — the two copies can diverge.

Keep the example idiomatic. A senior interviewer notices non-native code instantly. Use the
conventions below so the implementation looks like it was written by someone fluent.

## TypeScript
- `strict` assumed. No `any`; prefer `unknown` + narrowing.
- Model absence with unions (`T | null`) and errors with discriminated result types or thrown
  domain errors — pick one and be consistent.
- Interfaces/ports for dependency inversion; inject via constructor.
- `async/await`, never raw `.then` chains in examples.
- Name domain types as nouns (`OrderId`, `Money`); use branded types for IDs when it clarifies.

## Go
- Errors are values: return `(T, error)`, wrap with `fmt.Errorf("...: %w", err)`.
- Accept interfaces, return structs. Define the interface where it's *consumed*, not where
  implemented.
- `context.Context` is the first parameter for anything I/O-bound.
- No premature goroutines — show concurrency only when the topic is about concurrency.
- Keep zero values useful; avoid unnecessary pointers.

## Rust
- Model fallibility with `Result<T, E>` and a real error enum (or `thiserror`); avoid `unwrap()` in
  example code except to mark an invariant.
- Use the type system to make illegal states unrepresentable — that's the headline Rust argument.
- Traits for ports; ownership/borrowing shown deliberately, not accidentally.
- `Option<T>` for absence; iterators over manual loops where it reads cleaner.

## Python
- Type hints everywhere (`from __future__ import annotations`); target modern syntax.
- `@dataclass` (or Pydantic if validation is the point) for domain models.
- `Protocol` for structural ports/dependency inversion.
- Raise specific domain exceptions; don't return sentinel values.
- `async def` only when the topic involves concurrency/IO; otherwise keep it synchronous.

## Across all languages
- Mirror the section-3 pseudo-code structure so the reader maps concept → code 1:1.
- Comment only decision-bearing lines (the *why*), never the obvious (`# increment i`).
- Small enough to read in one screen. If it doesn't fit, the example is doing too much (KISS).
- Show the seam where the domain logic meets infrastructure — that's where DDD/SOLID get defended.
