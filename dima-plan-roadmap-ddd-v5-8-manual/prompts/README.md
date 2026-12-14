# Prompt placeholder rules

Placeholders use `{{name}}`; substitute with the actual value. Two kinds of placeholder exist:

- **Inline** — small, single-use values (task text, a single phase, a single issue, a short array).
  Substitute the actual value, pretty-printed (2-space indent) for JSON.
- **File-path** — anything named `...FilePath` below, plus `{{skillBaseDir}}`. Substitute the scratch
  file path from [schemas/planning.md](../schemas/planning.md)'s "Scratch file naming" section (for stage outputs) or the
  skill's own base directory (for `{{skillBaseDir}}`, used to point at `principles.md`/`rubric.md`
  directly). The prompt text around each one already tells the subagent to `Read` it. Do not also paste
  the JSON/checklist text inline — that duplication is exactly what v4 removes. The rendered content
  itself (what's in `principles.md`, `rubric.md`, and each stage's own output shape) is unchanged from
  v3; only where it lives when a later stage needs it changed.
