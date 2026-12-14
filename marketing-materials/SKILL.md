---
name: marketing-materials
description: Generate the complete 12-file promotional package (01-positioning.md through 12-tracking.md) for an SPA, grounded strictly in docs/marketing/00-product-facts.md as the single source of truth. Reads product facts (produced by the product-facts skill), then produces positioning, launch strategy, product descriptions, platform-specific packages (Hacker News, Reddit, Product Hunt, Indie Hackers), technical content plan, portfolio, social posts, feedback questions, and tracking — each file honoring its contract-skeleton structure, with every concrete claim traced to a named canonical section and never-invented copy. Use when the user asks to generate promotional or marketing materials, prepare launch content, or run the marketing-materials generator — invoked from inside the target repository. Not for analyzing the repository or writing 00-product-facts.md itself (product-facts owns that), not for orchestrating the full pipeline end to end (prepare-project-marketing owns that), and not a license to invent claims — anything without a traced source becomes a pending marker or is dropped.
---

# Marketing Materials

Produce the 12 promotional files under `docs/marketing/` in the target repository, grounded strictly in
`docs/marketing/00-product-facts.md` — the single source of truth. No promotional material may claim more
than that document supports.

The generator has five stages, always in this order:

1. **Read the source of truth** — read `docs/marketing/00-product-facts.md`; stop-and-tell if it is
   missing or malformed.
2. **Ground every claim** — apply `references/facts-grounding.md`: every concrete claim cites exactly
   one canonical section; never invent.
3. **Resolve the output structures** — apply `references/skeleton-templates.md`: the 12 files, their
   section headings, and their `facts source:` markers.
4. **Write the 12 promotional files** — emit each file under the write target.
5. **Validate** — run `references/validation-rules.md` and fix every violation before delivering.

## Resolve the target repository root

The skill runs inside the target SPA repo. Resolve its root from the current working directory — the
directory containing `.git/`, or `${CLAUDE_PROJECT_DIR}` if it is set — never from where this skill is
installed. All output is written relative to that root. If no repository root can be resolved, stop and
tell the user.

## Write target

Write all output under `docs/marketing/` relative to the resolved repository root (create
`docs/marketing/` if needed). Exactly these 12 files are produced:

`01-positioning.md` · `02-launch-strategy.md` · `03-product-descriptions.md` · `04-hacker-news.md` ·
`05-reddit.md` · `06-product-hunt.md` · `07-indie-hackers.md` · `08-dev-content.md` ·
`09-portfolio.md` · `10-social-posts.md` · `11-feedback-questions.md` · `12-tracking.md`

`00-product-facts.md` is read as the single source of truth and is never rewritten. All output is
additive and bounded to the target's `docs/marketing/`; never write into this skill's install location,
and never mutate source code, package/config manifests, or the skill's own tree.

## Stage 1 — Read the source of truth

Follow `references/facts-grounding.md`. Read `docs/marketing/00-product-facts.md`. If it is missing, or
lacks one of the five canonical sections, stop and tell the user to run the `product-facts` skill first.
Never re-analyze the repository, never re-interview the user, and never fill gaps from memory.

## Stage 2 — Ground every claim

Follow `references/facts-grounding.md`: the traceability rule, the never-invent rule, and the
forbidden-claim handling. Every concrete claim in every emitted file cites exactly one canonical
section; anything untraceable becomes a pending marker, is parked under **Unknown**, or is dropped.

## Stage 3 — Resolve the output structures

Follow `references/skeleton-templates.md`: the 12 files, their section headings, and their
`facts source:` markers. Apply the ownership override recorded there — this skill owns all 12 files —
and resolve every pending marker into real authored copy, each replaced claim carrying exactly one
canonical-section citation.

## Stage 4 — Write the 12 promotional files

Produce all 12 files under the write target, each matching its skeleton structure and grounding rules.
No file is emitted with a leftover pending marker.

## Stage 5 — Validate

Run `references/validation-rules.md`: the mechanical checks first, then the judgment checks. Fix every
violation before delivering.

## The single-skill deviation

`docs/skils-guidelines.md` recommends a marketing skill suite (separate positioning, launch, content,
and review skills). This skill is an accepted deviation: a single `marketing-materials` generator
replaces the separate positioning, launch, and content skills and owns all 12 files — including
`11-feedback-questions.md` and `12-tracking.md`, which the orchestrator's spec leaves ownerless. The
ownership override in `references/skeleton-templates.md` records this in full.

## Non-negotiables

- Never invent a claim. Unsupported gaps stay as pending markers, are parked under **Unknown**, or are
  dropped.
- Every concrete claim is traceable to exactly one canonical section of `00-product-facts.md`.
- The four forbidden claims — fastest, most secure, better than competitors, privacy-preserving — are
  never emitted without explicit evidence and never written as literal prose.
- No project-specific details are hardcoded — every run generates for its own repo.
- The skill is self-contained at runtime: it never reads `prepare-project-marketing`'s or
  `product-facts`' reference files; the structures and rules it needs are bundled under its own
  `references/`.
