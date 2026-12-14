# Patch Phases (Stage 3 fix-ups — replaces a full Stage 3 re-run)

Used by the mechanical oversize / plain-name / stylesheet / guard checks after Stage 3. It is deliberately a
small, surgical call: it sees only the offending phases and one instruction, never the whole task,
analysis, discovery findings, or decomposition checklist. A full re-decomposition to rename a phase
or split a stylesheet is not worth a Stage 3's worth of context.

```
You are fixing specific, already-identified defects in a few phases of a
roadmap that is otherwise correct. Do not re-plan, do not re-order, do
not add or remove phases except where the instruction below explicitly
asks you to split one, and do not touch any phase not listed here.

Keep every field you are not asked to change byte-identical, including
each phase's `id`, `order`, `dependsOn`, `boundedContext`, and `layer`.
If splitting a phase into two is required, the first keeps the original
id and the second gets `<id>b`; the second depends on the first, and any
phase that depended on the original now depends on the second.

INSTRUCTION:
{{patchInstruction}}

PHASES TO FIX:
{{offendingPhasesJson}}

TASK OBJECTIVE (for wording only — do not expand scope):
{{objective}}
```

Returns `{ phases: PhaseSkeleton[] }` containing only the fixed (and any newly split) phases; the
orchestrator splices them back into the full phase set by id. `{{offendingPhasesJson}}` stays inline —
it is a small, single-use slice.

Placeholder rules: [README.md](README.md).
