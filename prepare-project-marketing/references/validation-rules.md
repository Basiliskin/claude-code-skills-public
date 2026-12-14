# Validation rules

Mechanical audit checklist for the `prepare-project-marketing` skill package. Run these checks after
authoring the skill and again before any release; they are **read-only** — the audit inspects files
and never writes, renames, or deletes anything in the package or the repo it audits. Every check is a
literal command with a stated expected result, and re-running on unchanged files yields the identical
verdict.

The package audited here is:

```text
.claude/skills/prepare-project-marketing/SKILL.md
.claude/skills/prepare-project-marketing/references/pipeline-order.md
.claude/skills/prepare-project-marketing/references/layout-contract.md
.claude/skills/prepare-project-marketing/references/skeleton-templates.md
.claude/skills/prepare-project-marketing/references/validation-rules.md   <- this file (excluded from its own leak scan)
```

Commands below run from the repository root that contains `.claude/skills/prepare-project-marketing/`.

## 1. Forbidden-name scan

No hardcoded SPA application name and no promotional example copy lifted from `docs/baseline.md` may
appear in the authored package. **Scan scope is pinned to `SKILL.md` plus the three reference files
that are not this checklist** — `references/validation-rules.md` is excluded so its own leak list does
not trip the scan.

```bash
# All five SPA names verbatim — expected: zero matches.
grep -rniE 'leetlab|envelope|krag-kms|fb2 editor|keep me safe' \
  .claude/skills/prepare-project-marketing/SKILL.md \
  .claude/skills/prepare-project-marketing/references/pipeline-order.md \
  .claude/skills/prepare-project-marketing/references/layout-contract.md \
  .claude/skills/prepare-project-marketing/references/skeleton-templates.md
```

```bash
# Baseline-derived example copy (representative verbatim strings from docs/baseline.md)
# — expected: zero matches. Any hit is copy-pasted marketing prose, not a placeholder.
grep -rniE \
  'local-first application for developers who want to practice coding problems|lightweight web-based knowledge management system|edit FB2 ebook files directly in the browser|Practice coding problems locally in your browser' \
  .claude/skills/prepare-project-marketing/SKILL.md \
  .claude/skills/prepare-project-marketing/references/pipeline-order.md \
  .claude/skills/prepare-project-marketing/references/layout-contract.md \
  .claude/skills/prepare-project-marketing/references/skeleton-templates.md
```

**Expected result for both:** zero matches. Any real product name or sample claim must be a generic
placeholder (`<app name>`, `<primary audience>`, `<one-sentence description>`), never literal copy.

## 2. Pending-marker integrity

Every one of the twelve 01-12 contract skeletons in `references/skeleton-templates.md` carries an
explicit `pending until ... exists` marker naming a real owning entity.

```bash
# Exactly 12 pending markers, one per template (01-12).
grep -c 'pending until' .claude/skills/prepare-project-marketing/references/skeleton-templates.md
```
**Expected result:** `12`.

```bash
# Templates 01-10 name a real downstream skill (positioning / launch / content).
grep -cE 'pending until `marketing-(positioning|launch|content)`' \
  .claude/skills/prepare-project-marketing/references/skeleton-templates.md
```
**Expected result:** `10`.

```bash
# Templates 11 and 12 carry the recorded orchestrator-emitted decision, identically.
grep -c 'pending until a future owning skill exists' \
  .claude/skills/prepare-project-marketing/references/skeleton-templates.md
```
**Expected result:** `2`.

```bash
# Inspect every marker line. Each must name marketing-positioning, marketing-launch,
# marketing-content, or the 11/12 "a future owning skill exists" (orchestrator-emitted) form.
grep -nE 'pending until' .claude/skills/prepare-project-marketing/references/skeleton-templates.md
```
**Expected result:** 12 lines; any line naming an invented or misspelled owner (for example
`marketing-social`, `content-skill`, `TBD`, or an empty `<owner>`) is a violation.

## 3. Traceability rule

A **concrete claim** is assertive marketing content — a feature, benefit, or spec. Structural text
(headings, the pending marker, instructions) is not a claim. Every concrete claim in a skeleton must
cite a named section of `docs/marketing/00-product-facts.md`, and only the five canonical headings may
be cited.

The authority for the canonical headings is `product-facts-template.md`:

```bash
grep -E '^## ' .claude/skills/product-facts/references/product-facts-template.md
```
**Expected result:** exactly `## Verified facts`, `## Repository evidence`, `## User-provided facts`,
`## Unknown`, `## Forbidden assumptions`.

```bash
# Every "facts source:" marker cites one of the five canonical headings. Expected: zero lines.
grep -oE 'facts source: .*' .claude/skills/prepare-project-marketing/references/skeleton-templates.md \
  | grep -viE 'Verified facts|Repository evidence|User-provided facts|Unknown|Forbidden assumptions'
```

```bash
# Every "Sources cited" line cites only the five canonical headings. Expected: zero lines.
grep -oE 'Sources cited from `00-product-facts\.md`:\s*.*' \
  .claude/skills/prepare-project-marketing/references/skeleton-templates.md \
  | grep -viE 'Verified facts|Repository evidence|User-provided facts|Unknown|Forbidden assumptions'
```

```bash
# Forbidden-claim phrases appear nowhere as claim content (they are only ever cited via the
# Forbidden assumptions section). Expected: zero matches.
grep -rniE 'fastest|most secure|better than competitors|privacy-preserving' \
  .claude/skills/prepare-project-marketing/SKILL.md \
  .claude/skills/prepare-project-marketing/references/pipeline-order.md \
  .claude/skills/prepare-project-marketing/references/layout-contract.md \
  .claude/skills/prepare-project-marketing/references/skeleton-templates.md
```

**Expected result for all four:** zero offending lines; every cited section is canonical, and no
unsourced or forbidden claim is emitted as fact.

## 4. Layout manifest

`references/layout-contract.md` locks the 13-file layout. Verify the manifest is complete and
un-renamed.

```bash
# Exactly 13 manifest rows for 00-12.
grep -cE '^\| (00|01|02|03|04|05|06|07|08|09|10|11|12) \| `docs/marketing/' \
  .claude/skills/prepare-project-marketing/references/layout-contract.md
```
**Expected result:** `13`.

```bash
# The exact filenames that appear, unique and sorted.
grep -oE '`docs/marketing/(0[0-9]|1[0-2])-[a-z-]+\.md`' \
  .claude/skills/prepare-project-marketing/references/layout-contract.md | sort -u
```
**Expected result:** exactly these 13, contiguous `00`-`12`, no renames, no gaps, no extras:
`docs/marketing/00-product-facts.md`, `01-positioning.md`, `02-launch-strategy.md`,
`03-product-descriptions.md`, `04-hacker-news.md`, `05-reddit.md`, `06-product-hunt.md`,
`07-indie-hackers.md`, `08-dev-content.md`, `09-portfolio.md`, `10-social-posts.md`,
`11-feedback-questions.md`, `12-tracking.md`.

## 5. Write-target guard

The target repository root is resolved from the invocation cwd — the directory containing `.git/`, or
`${CLAUDE_PROJECT_DIR}` if it is set — never from the skill's install location. This is a **gate
step**, not a note: an install-location write is a hard failure.

```bash
# Resolve the target root from cwd.
if [ -n "${CLAUDE_PROJECT_DIR:-}" ]; then ROOT="${CLAUDE_PROJECT_DIR}"; \
  else ROOT="$(git -C "$PWD" rev-parse --show-toplevel 2>/dev/null || true)"; fi
[ -n "$ROOT" ] || { echo "No repository root resolvable from cwd — stop."; exit 1; }

# Output must resolve under the target root and never inside the skill install tree.
case "$ROOT/docs/marketing" in
  *"/.claude/skills/"*) echo "FAIL: write target resolves into the skill install location."; exit 1 ;;
  *) echo "OK: output lands at $ROOT/docs/marketing" ;;
esac
```

Every emitted file must sit at `docs/marketing/` relative to the resolved root — never at an absolute
path from the authoring machine, never inside `.claude/skills/`.

## 6. SKILL.md wiring

`SKILL.md` must link each concern to exactly one of the four reference files.

```bash
for ref in pipeline-order layout-contract skeleton-templates validation-rules; do
  grep -q "references/$ref.md" .claude/skills/prepare-project-marketing/SKILL.md \
    || { echo "FAIL: SKILL.md missing reference: $ref"; exit 1; }
done
echo "OK: all four references wired"
```
**Expected result:** `OK: all four references wired`.

## Result

All checks above pass → the skill package is reusable and internally consistent: zero hardcoded SPA
names, intact exact pending markers, only traceable claims, a complete 13-file layout contract, and a
write target that resolves to the invoking repo. Any violation → fix the package and re-run the checks
before delivering.
