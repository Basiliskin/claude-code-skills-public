# Layout contract

Filesystem contract for the `prepare-project-marketing` orchestrator: the exact output layout under
the target repository's `docs/marketing/`, and the write-target rule that keeps every file in the
invoking repo. Filenames below are locked character-for-character to the guideline layout; do not
rename, renumber, or add files.

## The 13-file manifest

The pipeline produces exactly these files under the resolved target root, in this order:

| # | Path (relative to target root) | Producer | Nature |
|---|---|---|---|
| 00 | `docs/marketing/00-product-facts.md` | `product-facts` skill | single source of truth |
| 01 | `docs/marketing/01-positioning.md` | orchestrator | contract skeleton |
| 02 | `docs/marketing/02-launch-strategy.md` | orchestrator | contract skeleton |
| 03 | `docs/marketing/03-product-descriptions.md` | orchestrator | contract skeleton |
| 04 | `docs/marketing/04-hacker-news.md` | orchestrator | contract skeleton |
| 05 | `docs/marketing/05-reddit.md` | orchestrator | contract skeleton |
| 06 | `docs/marketing/06-product-hunt.md` | orchestrator | contract skeleton |
| 07 | `docs/marketing/07-indie-hackers.md` | orchestrator | contract skeleton |
| 08 | `docs/marketing/08-dev-content.md` | orchestrator | contract skeleton |
| 09 | `docs/marketing/09-portfolio.md` | orchestrator | contract skeleton |
| 10 | `docs/marketing/10-social-posts.md` | orchestrator | contract skeleton |
| 11 | `docs/marketing/11-feedback-questions.md` | orchestrator | contract skeleton |
| 12 | `docs/marketing/12-tracking.md` | orchestrator | contract skeleton |

- The numeric prefixes `00`-`12` appear exactly once each, contiguous and ascending.
- Every filename matches the guideline verbatim — no renamed slugs, no numbering gaps, no extras.
- `00-product-facts.md` is produced by the delegated `product-facts` skill, never by this
  orchestrator.

## Ownership and pending markers

Each number `01`-`12` maps to exactly one contract skeleton, and each skeleton names its owning
downstream skill with an explicit `pending until <owning skill> exists` marker:

| Number | Owning downstream skill |
|---|---|
| 01 | `marketing-positioning` |
| 02, 04, 05, 06, 07 | `marketing-launch` |
| 03, 08, 09, 10 | `marketing-content` |
| 11, 12 | **orchestrator-emitted** (recorded decision — the spec assigns no owner; see `pipeline-order.md`) |

Every skeleton's pending marker names its owner exactly; the owner is always derivable, never left
blank, and no skeleton is claimed by two skills.

## Write-target root resolution

Resolve the target repository root **from the current working directory** — the directory containing
`.git/`, or `${CLAUDE_PROJECT_DIR}` if it is set — **never from where this skill is installed**. If no
repository root can be resolved, stop and tell the user.

- All 13 files land at `<resolved root>/docs/marketing/`.
- Writing into this skill's install location, or resolving relative to the skill's own directory, is
  a hard error — the target is the repo the skill was invoked in, never the repo where it lives.

## Deterministic re-run

- Re-running the pipeline from the same target repo rewrites the same 13 fixed paths in place.
- No timestamps, iteration suffixes, per-run subdirectories, or state-dependent naming — a second run
  produces identical paths to the first.
- Output never grows or shrinks based on which files already exist.

## Bounded write surface and rollback

- The entire output surface is bounded to the 13 files under `<target root>/docs/marketing/` — nothing
  outside that path is written.
- The 01-12 skeletons hold **no real authored content** — they are placeholder contracts. Regenerating
  or removing them loses nothing, so a re-run is non-destructive and a rollback is complete.
- `00-product-facts.md` is the single source of truth the skeletons cite; it is written only by
  `product-facts` and is never modified by this orchestrator.
