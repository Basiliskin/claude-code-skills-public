# Prompts — index

Split in v5.12: one file per prompt under `prompts/`, so a mode loads only the templates it actually
calls. **Read a prompt file at the moment you make that Agent call, not up front** — a PLAN run that
skips Stage 2 or makes no verify/patch call never pays for those templates. Placeholder rules
(inline vs. file-path substitution) are in [prompts/README.md](prompts/README.md); read it once per run
before the first call.

| Prompt | File |
|---|---|
| **Memory Brief** (PLAN Step -1; launcher only — the helper reads it, you don't) | [prompts/memory-brief.md](prompts/memory-brief.md) |
| **Verify Phase** (Stage V; launcher only) | [prompts/verify-phase.md](prompts/verify-phase.md) |
| **Analyze Task** | [prompts/analyze-task.md](prompts/analyze-task.md) |
| **Discovery** | [prompts/discovery.md](prompts/discovery.md) |
| **Gather Resources** | [prompts/gather-resources.md](prompts/gather-resources.md) |
| **Decompose Phases** | [prompts/decompose-phases.md](prompts/decompose-phases.md) |
| **Invent Rubrics** | [prompts/invent-rubrics.md](prompts/invent-rubrics.md) |
| **Candid Plan Review** | [prompts/candid-plan.md](prompts/candid-plan.md) |
| **Prepare Next Horizon** | [prompts/prepare-next-horizon.md](prompts/prepare-next-horizon.md) |
| **Roadmap Critic** | [prompts/roadmap-critic.md](prompts/roadmap-critic.md) |
| **Verify Blockers** | [prompts/verify-blockers.md](prompts/verify-blockers.md) |
| **Patch Phases** | [prompts/patch-phases.md](prompts/patch-phases.md) |
| **Roadmap Healer** | [prompts/roadmap-healer.md](prompts/roadmap-healer.md) |
| **Roadmap Reality Check** | [prompts/roadmap-reality-check.md](prompts/roadmap-reality-check.md) |
| **Replan Delta** | [prompts/replan-delta.md](prompts/replan-delta.md) |
| **Horizon Map** | [prompts/horizon-map.md](prompts/horizon-map.md) |
| **Retirement Assessment** | [prompts/retirement-assessment.md](prompts/retirement-assessment.md) |
| **Vision Drift** | [prompts/vision-drift.md](prompts/vision-drift.md) |
| **Template Horizon** (`plan --like`) | [prompts/template-horizon.md](prompts/template-horizon.md) |
| **Retro Patterns** | [prompts/retro-patterns.md](prompts/retro-patterns.md) |
