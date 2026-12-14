# Validation rules

Mechanical audit checklist for the `marketing-materials` skill package. Run these checks after
authoring the skill and again before any release; they are **read-only** — the audit inspects files and
never writes, renames, or deletes anything in the package or the repo it audits. Every check is a
literal command with a stated expected result, and re-running on unchanged files yields the identical
verdict.

The package audited here is:

```text
.claude/skills/marketing-materials/SKILL.md
.claude/skills/marketing-materials/references/facts-grounding.md
.claude/skills/marketing-materials/references/skeleton-templates.md
.claude/skills/marketing-materials/references/validation-rules.md   <- this file (excluded from its own leak scan)
```

Commands below run from the repository root that contains `.claude/skills/marketing-materials/`.

## 1. Forbidden-name scan

No hardcoded SPA application name and no promotional example copy lifted from `docs/baseline.md` may
appear in the authored package. **Scan scope is pinned to `SKILL.md`, `references/facts-grounding.md`,
and `references/skeleton-templates.md`** — `references/validation-rules.md` is excluded so its own leak
list does not trip the scan.

```bash
# All five SPA names verbatim — expected: zero matches.
grep -rniE 'leetlab|envelope|krag-kms|fb2 editor|keep me safe' \
  .claude/skills/marketing-materials/SKILL.md \
  .claude/skills/marketing-materials/references/facts-grounding.md \
  .claude/skills/marketing-materials/references/skeleton-templates.md
```

```bash
# Baseline-derived example copy (representative verbatim strings from docs/baseline.md)
# — expected: zero matches. Any hit is copy-pasted marketing prose, not a placeholder.
grep -rniE \
  'local-first application for developers who want to practice coding problems|lightweight web-based knowledge management system|edit FB2 ebook files directly in the browser|Practice coding problems locally in your browser' \
  .claude/skills/marketing-materials/SKILL.md \
  .claude/skills/marketing-materials/references/facts-grounding.md \
  .claude/skills/marketing-materials/references/skeleton-templates.md
```

**Expected result for both:** zero matches. Any real product name or sample claim must be a generic
placeholder (`<app name>`, `<primary audience>`, `<one-sentence description>`), never literal copy.

## 2. Twelve-structure coverage

`references/skeleton-templates.md` must carry exactly the 12 output structures for files 01-12, un-renamed,
and `SKILL.md` must enumerate the 12 write targets.

```bash
# Exactly 12 output-structure headers, one per numbered file (01-12).
grep -cE '^### `docs/marketing/(0[0-9]|1[0-2])-[a-z-]+\.md`' \
  .claude/skills/marketing-materials/references/skeleton-templates.md
```
**Expected result:** `12`.

```bash
# The exact filenames that appear, unique and sorted.
grep -oE '`docs/marketing/(0[0-9]|1[0-2])-[a-z-]+\.md`' \
  .claude/skills/marketing-materials/references/skeleton-templates.md | sort -u
```
**Expected result:** exactly 12, contiguous `01`-`12`, no renames, no gaps, no extras:
`01-positioning.md`, `02-launch-strategy.md`, `03-product-descriptions.md`, `04-hacker-news.md`,
`05-reddit.md`, `06-product-hunt.md`, `07-indie-hackers.md`, `08-dev-content.md`, `09-portfolio.md`,
`10-social-posts.md`, `11-feedback-questions.md`, `12-tracking.md`.

```bash
# SKILL.md enumerates the same 12 write targets (01-12; `00-product-facts.md` is excluded from the count).
grep -oE '`(0[1-9]|1[0-2])-[a-z-]+\.md`' .claude/skills/marketing-materials/SKILL.md | sort -u | wc -l
```
**Expected result:** `12`.

## 3. Pending-marker and ownership-override integrity

`references/skeleton-templates.md` must carry exactly one `pending until ... exists` marker per template
and record the ownership override against both superseded sources.

```bash
# Exactly 12 pending-until markers, one per template (01-12).
grep -c 'pending until' .claude/skills/marketing-materials/references/skeleton-templates.md
```
**Expected result:** `12`.

```bash
# The ownership override names both superseded sources. Expected: 1 each.
grep -c 'layout-contract' .claude/skills/marketing-materials/references/skeleton-templates.md
grep -c 'pipeline-order' .claude/skills/marketing-materials/references/skeleton-templates.md
```
**Expected result:** `1` and `1`.

```bash
# The override lists 11-feedback-questions and 12-tracking as owned here (presence, not count —
# each filename legitimately appears in the override intro and again in the ownership bullet).
for f in '`11-feedback-questions.md`' '`12-tracking.md`'; do
  grep -q "$f" .claude/skills/marketing-materials/references/skeleton-templates.md \
    || { echo "FAIL: ownership override missing $f"; exit 1; }
done
echo "OK: override lists 11-feedback-questions and 12-tracking as owned"
```
**Expected result:** `OK: override lists 11-feedback-questions and 12-tracking as owned`.

## 4. Traceability to the canonical sections

A **concrete claim** is assertive marketing content — a feature, benefit, or spec. Structural text
(headings, markers, instructions) is not a claim. Every concrete claim in a skeleton must cite a named
section of `00-product-facts.md`, and only the five canonical headings may be cited.

The authority for the canonical headings is `product-facts-template.md` (the source-of-truth producer):

```bash
grep -E '^## ' .claude/skills/product-facts/references/product-facts-template.md
```
**Expected result:** exactly `## Verified facts`, `## Repository evidence`, `## User-provided facts`,
`## Unknown`, `## Forbidden assumptions`.

```bash
# Every "facts source:" marker cites one of the five canonical headings. Expected: zero lines.
grep -oE 'facts source: .*' .claude/skills/marketing-materials/references/skeleton-templates.md \
  | grep -viE 'Verified facts|Repository evidence|User-provided facts|Unknown|Forbidden assumptions'
```

```bash
# Every "Sources cited" line cites only the five canonical headings. Expected: zero lines.
grep -oE 'Sources cited from `00-product-facts\.md`:\s*.*' \
  .claude/skills/marketing-materials/references/skeleton-templates.md \
  | grep -viE 'Verified facts|Repository evidence|User-provided facts|Unknown|Forbidden assumptions'
```

**Expected result for both:** zero offending lines; every cited section is canonical.

## 5. Forbidden-claim handling

The four forbidden claims — `fastest`, `most secure`, `better than competitors`, `privacy-preserving` —
must never appear in an output structure, and must appear in the teaching document only as the ban
they encode.

```bash
# The output-shape doc must be free of the four phrases. Expected: 0.
grep -cE 'fastest|most secure|better than competitors|privacy-preserving' \
  .claude/skills/marketing-materials/references/skeleton-templates.md
```
**Expected result:** `0`.

```bash
# The teaching doc must enumerate all four verbatim — one occurrence of each phrase.
grep -oE 'fastest|most secure|better than competitors|privacy-preserving' \
  .claude/skills/marketing-materials/references/facts-grounding.md | wc -l
```
**Expected result:** `4` (one occurrence of each of the four phrases).

```bash
# SKILL.md mentions each phrase exactly once, in the Non-negotiables enumeration (never as template
# or example copy). The -n shows the single line; the occurrence count must be 4.
grep -nE 'fastest|most secure|better than competitors|privacy-preserving' \
  .claude/skills/marketing-materials/SKILL.md
grep -oE 'fastest|most secure|better than competitors|privacy-preserving' \
  .claude/skills/marketing-materials/SKILL.md | wc -l
```
**Expected result:** the `-n` match is a single line inside the Non-negotiables paragraph, and the
occurrence count is `4` (one occurrence of each phrase, never as template or example copy).

## 6. Write-target guard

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

## 7. SKILL.md wiring and self-containment

`SKILL.md` must link each concern to the reference file that owns it, and the package must be
self-contained at runtime.

```bash
for ref in facts-grounding skeleton-templates validation-rules; do
  grep -q "references/$ref.md" .claude/skills/marketing-materials/SKILL.md \
    || { echo "FAIL: SKILL.md missing reference: $ref"; exit 1; }
done
echo "OK: all three references wired"
```
**Expected result:** `OK: all three references wired`.

```bash
# No absolute install paths anywhere in the authored files. Expected: zero matches.
grep -rnE '/Users/|/home/' .claude/skills/marketing-materials/SKILL.md \
  .claude/skills/marketing-materials/references/facts-grounding.md \
  .claude/skills/marketing-materials/references/skeleton-templates.md
```

```bash
# SKILL.md never instructs reading another skill's reference file at runtime (naming the skills is
# fine; reading their files is not). Expected: zero matches.
grep -niE 'read ?`?(prepare-project-marketing|product-facts)' .claude/skills/marketing-materials/SKILL.md
```

**Expected result for both:** zero matches.

## 8. Produced-output runtime check (run in the target repo after generation)

The package-level checks above audit the skill itself. When the skill has run in a target repository,
also verify its produced files there:

```bash
# No produced promotional file may carry a leftover pending marker. Expected: 0.
grep -rniE 'pending until' "$ROOT/docs/marketing/"*.md
```
**Expected result:** zero matches (only `00-product-facts.md` may exist un-produced; the 01-12 files
must all be authored content).

## Result

All checks above pass → the skill package is reusable and internally consistent: zero hardcoded SPA
names, intact exact pending markers with a documented ownership override, only traceable claims, a
complete 12-structure layout, and a write target that resolves to the invoking repo. Any violation →
fix the package and re-run the checks before delivering.
