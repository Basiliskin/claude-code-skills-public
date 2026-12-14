---
name: prepare-project-marketing
description: Orchestrate the marketing skill suite from inside a target SPA repository: run the seven-stage guideline pipeline (analyze the project, find missing information, create product facts, invoke the positioning workflow, create launch materials, create a content plan, review everything), reusing the product-facts skill to write docs/marketing/00-product-facts.md as the single source of truth and emitting the 01-12 downstream marketing files as contract skeletons marked "pending until the owning marketing skill exists". Use when the user asks to prepare marketing or promotion materials for a project, build a positioning or launch foundation, or run the full marketing pipeline — invoked from inside the target repository. Not for writing promotional copy itself (positioning, launch, content, and review are separate downstream skills that do not exist yet, so this skill emits their contract skeletons, not their output), not for repositories the user does not own, and not a license to invent claims — any concrete content is traceable to a named section of docs/marketing/00-product-facts.md or it is an explicit pending marker.
---

# Prepare Project Marketing

The orchestrator of the marketing skill suite. Running it inside a target SPA repository drives the
guideline pipeline end to end: it delegates the fact-gathering stages to the existing `product-facts`
skill, then emits the downstream `docs/marketing/` files as contract skeletons marked pending until
the owning marketing skill exists. `docs/marketing/00-product-facts.md` is the single source of truth
every emitted file must honor.

The pipeline has seven stages, always in this order:

1. **Analyze project** — delegated to the `product-facts` skill.
2. **Find missing information** — delegated to the `product-facts` skill.
3. **Create product facts** — the `product-facts` skill writes `docs/marketing/00-product-facts.md`.
4. **Invoke positioning workflow** — emit the positioning contract skeleton.
5. **Create launch materials** — emit the launch contract skeletons.
6. **Create content plan** — emit the content contract skeletons.
7. **Review everything** — emit the feedback-questions and tracking skeletons, then review.

## Resolve the target repository root

The skill runs inside the target SPA repo. Resolve its root from the current working directory — the
directory containing `.git/`, or `${CLAUDE_PROJECT_DIR}` if it is set — never from where this skill
is installed. All output is written relative to that root. If no repository root can be resolved, stop
and tell the user.

## Write target

Write all output under `docs/marketing/` relative to the resolved repository root (create
`docs/marketing/` if needed). `00-product-facts.md` is written by the delegated `product-facts` skill;
the 01-12 files are emitted by this orchestrator as contract skeletons. All output is additive and
bounded to the target's `docs/marketing/`; never write into this skill's install location, and never
mutate source code, package/config manifests, or the skill's own tree.

## The seven-stage pipeline

Follow `references/pipeline-order.md`: the fixed stage sequence, the delegation map to `product-facts`,
the per-stage owning-skill groups, and the graceful-degradation rule for downstream skills that do not
exist yet.

## Output layout

Follow `references/layout-contract.md`: the exact 13-file layout under the target's `docs/marketing/`,
and the write-target root-resolution rule that keeps every file in the invoking repo.

## Contract skeletons

Emit the downstream files using `references/skeleton-templates.md`: one contract skeleton per numbered
file, each carrying an explicit pending marker naming its owning skill and citing only the five
canonical sections of `00-product-facts.md`.

## Validate

Run `references/validation-rules.md`: mechanical checks first (forbidden-name scan, pending-marker
integrity, traceability, layout manifest, write-target), then judgment checks. Fix every violation
before delivering.

## Non-negotiables

- Never invent a claim. Any concrete content in an emitted file is traceable to a named section of
  `00-product-facts.md`; everything else is an explicit pending marker.
- Stages 1-3 are delegated to `product-facts`, never re-implemented.
- No project-specific details are hardcoded — every run analyzes its own repo.
- The downstream marketing skills do not exist yet; their contract skeletons are never treated as
  finished output.
