---
name: roadmap-verify
description: Run the repo gates and the rubric grade for a phase left awaiting verification (dima-plan-roadmap-ddd-v5-11 verify mode) on Sonnet at medium effort. Args: a roadmap JSON path, then optional --phase <id> | --retry <id> | --all | --status.
argument-hint: "[roadmap.json] [--phase id | --retry id | --all | --status]"
model: sonnet
effort: medium
disable-model-invocation: true
---
# roadmap-verify — v5-11 VERIFY mode, model and effort pinned

Run **VERIFY mode** with these args: `verify $ARGUMENTS`

The procedure lives in the `dima-plan-roadmap-ddd-v5-11` skill folder: `~/.claude/skills/dima-plan-roadmap-ddd-v5-11/`
(called `<base>` below). **Do not read `<base>/SKILL.md`** beyond the two gate sections named at the end — this wrapper replaces its mode
dispatch, and the list below is everything this mode needs. Paths inside those files that start
with `../` are relative to `<base>/modes/`. Where they say `/dima-plan-roadmap-ddd-v5-11 <mode>`,
that command still works; this wrapper is the same procedure with the model and effort pinned.

The model and effort set by this wrapper apply only to the turn that invokes it. Start it in a fresh
session (`/clear` first) that is already on Sonnet, so a follow-up message does not switch models.

Read, in this order, and nothing else from the skill folder:

1. `<base>/modes/verify.md` — follow it; its Stage V points at `<base>/modes/stage-v.md`. The gates
   and the grade run in a helper whose instructions are `<base>/prompts/verify-phase.md` — pass that
   path; don't read it.
2. `<base>/conventions.md` — only **§ S1 "Scoped read"**, **§ S2**, **§ Honesty**.
3. `<base>/schemas/execution.md`.
4. `<base>/principles/execution.md` — the "Verification checklist".

Also read, from `<base>/SKILL.md`, only the sections **"North-star gate"** (when the repo has
`docs/north-star.md`) and **"Alignment gate"** — nothing else from that file.

One phase per invocation unless the args contain a literal `--all`.
