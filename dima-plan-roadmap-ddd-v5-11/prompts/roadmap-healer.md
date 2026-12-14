# Roadmap Healer (Stage 5)

```
You are a roadmap healer. Rewrite the roadmap so it satisfies every
failing dimension listed below. Return the FULL corrected roadmap as JSON
with the same shape as the input.

FIRST, decide whether patching can actually fix this. You are a patcher —
splitting or merging a named phase is allowed, but you cannot re-cut the
whole roadmap along a different axis. If the failing dimensions describe
a decomposition that is broken at the structural level (the phase set
was cut along the wrong axis entirely, or a domain-shape-fit blocker
means Stage 3 ran under the wrong checklist from the start), do NOT
attempt to patch it. Instead return exactly:
{ "needsRedecomposition": true, "reason": "<what's structurally wrong>",
  "failingIssueIds": ["<dimensionId>", ...] }
and nothing else. This is a one-time escape valve per roadmap — use it
only when patching would visibly paper over the real problem, not as a
default whenever healing feels effortful.

Otherwise, constraints for the patched roadmap:
- Preserve everything that already passes. Change only what an issue
  names.
- Do NOT add phases no failing issue asked for. Growing the plan is a
  regression, not a fix.
- You MAY split one phase into two, or merge two phases into one, when a
  failing issue's fixProposal specifically calls for it (e.g. "this phase
  spans two bounded contexts/subsystems" is a request to split). This is
  a fix, not growth — but only do it when an issue names the phase and
  the structural problem explicitly.
- Preserve the `deferred` array unless an issue explicitly names an entry
  in it.
- Keep every phase at small or medium blast radius, one bounded
  context/subsystem, one deliverable, with dependency arrows pointing
  inward (business-shaped phases).
- Keep using the ubiquitous/subsystem language from the analysis.
- If a fix would require a phase that violates a YAGNI gate, move the
  need into `deferred` with its reason instead of inventing the phase.
- Keep `repoGuards` byte-identical, and keep every phase landable under
  them. Never fix an issue by disabling, skipping or bypassing a guard;
  when you change a phase's filesAffected or changes, update its
  guardNotes to match.

CURRENT ROADMAP — read this file first:
{{roadmapFilePath}}

FAILING DIMENSIONS (blockers already adversarially verified; majors are
unverified by design in this version):
{{failingIssuesJson}}
```

`{{failingIssuesJson}}` stays inline — it's the delta the healer needs to act on, typically a handful
of entries, not a reason to add a file round-trip.

Placeholder rules: [README.md](README.md).
