# Validation rules

Mechanical audit checklist for the `freelancer-project-measurement` skill package. Run these checks
after authoring the skill and again before any release; they are **read-only** — the audit inspects
files and never writes, renames, or deletes anything in the package or the repo it audits. Every
check is a literal command with a stated expected result, and re-running on unchanged files yields
the identical verdict.

The package audited here is:

```text
.claude/skills/freelancer-project-measurement/SKILL.md
.claude/skills/freelancer-project-measurement/references/listing-analysis.md
.claude/skills/freelancer-project-measurement/references/estimation-model.md
.claude/skills/freelancer-project-measurement/references/bid-valuation.md
.claude/skills/freelancer-project-measurement/references/pitfalls-and-questions.md
.claude/skills/freelancer-project-measurement/references/measurement-workflow.md
.claude/skills/freelancer-project-measurement/references/draft-bid.md
.claude/skills/freelancer-project-measurement/references/validation-rules.md   <- this file (excluded from its own leak scan)
```

Commands below run from the repository root that contains
`.claude/skills/freelancer-project-measurement/`.

## 1. Forbidden-name scan

No hardcoded baseline SPA application name may appear in the authored package. **Scan scope is pinned
to `SKILL.md` and `references/*.md` with `validation-rules.md` excluded**, so the audit's own leak
list does not trip the scan. Exactly five per-name greps, one per baseline SPA name.

```bash
PKG=.claude/skills/freelancer-project-measurement
SCOPE=($PKG/SKILL.md $PKG/references/*.md)
```

```bash
# 1a. LeetLab. Expected: zero matches.
grep -niE 'leetlab' "${SCOPE[@]}" | grep -v 'validation-rules.md'
```

```bash
# 1b. Envelope. Expected: zero matches.
grep -niE 'envelope' "${SCOPE[@]}" | grep -v 'validation-rules.md'
```

```bash
# 1c. Krag-KMS. Expected: zero matches.
grep -niE 'krag-kms' "${SCOPE[@]}" | grep -v 'validation-rules.md'
```

```bash
# 1d. FB2 Editor. Expected: zero matches.
grep -niE 'fb2 editor' "${SCOPE[@]}" | grep -v 'validation-rules.md'
```

```bash
# 1e. Keep Me Safe. Expected: zero matches.
grep -niE 'keep me safe' "${SCOPE[@]}" | grep -v 'validation-rules.md'
```

```bash
# Baseline-derived example copy (representative verbatim strings from docs/baseline.md).
# Expected: zero matches. Any hit is copy-pasted promotional prose, not a placeholder.
grep -niE \
  'local-first application for developers who want to practice coding problems|lightweight web-based knowledge management system|edit FB2 ebook files directly in the browser|Practice coding problems locally in your browser' \
  "${SCOPE[@]}" | grep -v 'validation-rules.md'
```

**Expected result for all of the above:** zero matches. Any real product name or sample claim must be
a generic placeholder, never literal copy.

## 2. Real-listing leak scan

No validation listing may leak into the package as a hardcoded example claim. Each grep below targets
a distinctive, false-positive-resistant verbatim string from one validation listing — the provided
'Develop Fast Minimalist Conversion' listing plus the four documented fallback listings. **Expected
result for every grep: zero matches** across the authored package (same scope as section 1,
`validation-rules.md` excluded).

```bash
# Provided listing — 'Develop Fast Minimalist Conversion' (pest-control call-site brief).
grep -niE 'drives visitors to press one thing' "${SCOPE[@]}" | grep -v 'validation-rules.md'
```

```bash
# Fallback listing F1 (fixed-price landing page, clear budget).
grep -niE 'one email-capture form' "${SCOPE[@]}" | grep -v 'validation-rules.md'
```

```bash
# Fallback listing F2 (mobile-app contest, prize, many bidders).
grep -niE 'sync with wearable devices' "${SCOPE[@]}" | grep -v 'validation-rules.md'
```

```bash
# Fallback listing F3 (backend, absent budget, unspecified integration).
grep -niE 'We want someone long-term' "${SCOPE[@]}" | grep -v 'validation-rules.md'
```

```bash
# Fallback listing F4 (full-stack MVP, range budget, urgent).
grep -niE 'listings, search, apply flow, admin panel' "${SCOPE[@]}" | grep -v 'validation-rules.md'
```

## 3. Package layout and structure coverage

The package must have the house shape: `SKILL.md` with a two-field frontmatter and the seven
reference files under `references/`.

```bash
# SKILL.md frontmatter opens and closes (exactly two --- lines) with name + description.
grep -c '^---$' .claude/skills/freelancer-project-measurement/SKILL.md
```
**Expected result:** `2`.

```bash
# Exactly one name field, matching the kebab-case skill name.
grep -c '^name: freelancer-project-measurement$' .claude/skills/freelancer-project-measurement/SKILL.md
```
**Expected result:** `1`.

```bash
# Exactly one description field.
grep -cE '^description: ' .claude/skills/freelancer-project-measurement/SKILL.md
```
**Expected result:** `1`.

```bash
# All seven references present. Expected: one line per file, all seven named.
for f in listing-analysis estimation-model bid-valuation pitfalls-and-questions \
         measurement-workflow draft-bid validation-rules; do
  test -f ".claude/skills/freelancer-project-measurement/references/$f.md" \
    || { echo "FAIL: missing references/$f.md"; exit 1; }
done
echo "OK: all seven references present"
```
**Expected result:** `OK: all seven references present`.

## 4. Honesty and uncertainty audit (mechanical)

The honesty guardrail and uncertainty surfacing must be encoded as rules, and every required output
must trace to a named signal-consumer in the mapping table.

```bash
# Honesty invariant stated verbatim in listing-analysis. Expected: ≥1.
grep -c 'Surface uncertainty, never guess silently' \
  .claude/skills/freelancer-project-measurement/references/listing-analysis.md
```

```bash
# Uncertainty-marker concept defined in listing-analysis. Expected: ≥1.
grep -ci 'uncertainty marker' \
  .claude/skills/freelancer-project-measurement/references/listing-analysis.md
```

```bash
# The signal-to-output mapping table exists. Expected: 1.
grep -c 'Consumed by' \
  .claude/skills/freelancer-project-measurement/references/listing-analysis.md
```

```bash
# Estimation model forbids silent point estimates. Expected: 1.
grep -c 'never a single point value' \
  .claude/skills/freelancer-project-measurement/references/estimation-model.md
```

```bash
# Estimation model defines unknown/unbounded markers. Expected: ≥1.
grep -c 'unknown/unbounded' \
  .claude/skills/freelancer-project-measurement/references/estimation-model.md
```

```bash
# Bid valuation refuses undercutting. Expected: 1.
grep -c 'Never undercut' \
  .claude/skills/freelancer-project-measurement/references/bid-valuation.md
```

```bash
# Bid valuation defines the floor parameter. Expected: ≥1.
grep -c 'minimum acceptable bid floor' \
  .claude/skills/freelancer-project-measurement/references/bid-valuation.md
```

```bash
# The report contract names all five outputs in measurement-workflow. Expected: ≥1 each.
for field in 'Dev-time estimate' 'Honest bid value' 'Pitfalls' 'Pre-bid questions' 'Draft bid'; do
  grep -q "$field" \
    .claude/skills/freelancer-project-measurement/references/measurement-workflow.md \
    || { echo "FAIL: report contract missing $field"; exit 1; }
done
echo "OK: all five report outputs present"
```
**Expected result:** `OK: all five report outputs present`.

```bash
# Traceability: the mapping table routes every signal class to a consuming output.
# Each of the five consumers must be named in the mapping table rows. Expected: ≥1 each.
for consumer in 'Dev-time estimate' 'Honest bid value' 'Pitfalls' 'pre-bid questions' 'Draft bid'; do
  grep -q "$consumer" \
    .claude/skills/freelancer-project-measurement/references/listing-analysis.md \
    || { echo "FAIL: no signal feeds $consumer"; exit 1; }
done
echo "OK: every output has a signal source"
```
**Expected result:** `OK: every output has a signal source`.

## 5. Write-target guard

The skill writes nothing to disk — output is an in-conversation report and a paste-ready draft bid.
The guard asserts the package stays read-only at runtime: no absolute install paths, no repository
root resolution, and no write directive into the skill's own tree.

```bash
# No absolute authoring-machine paths. Expected: zero matches.
grep -rnE '/Users/|/home/' .claude/skills/freelancer-project-measurement/SKILL.md \
  .claude/skills/freelancer-project-measurement/references/listing-analysis.md \
  .claude/skills/freelancer-project-measurement/references/estimation-model.md \
  .claude/skills/freelancer-project-measurement/references/bid-valuation.md \
  .claude/skills/freelancer-project-measurement/references/pitfalls-and-questions.md \
  .claude/skills/freelancer-project-measurement/references/measurement-workflow.md \
  .claude/skills/freelancer-project-measurement/references/draft-bid.md
```

```bash
# No repo-root resolution step (the no-repo-root deviation). Expected: zero matches.
grep -rniE 'git rev-parse|CLAUDE_PROJECT_DIR' \
  .claude/skills/freelancer-project-measurement/SKILL.md \
  .claude/skills/freelancer-project-measurement/references/*.md | grep -v 'validation-rules.md'
```

**Expected result for both:** zero matches.

## 6. SKILL.md wiring and self-containment

`SKILL.md` must wire each concern to the reference file that owns it, and the package must be
self-contained at runtime.

```bash
# Every reference file is named by filename in SKILL.md.
for ref in listing-analysis estimation-model bid-valuation pitfalls-and-questions \
           measurement-workflow draft-bid validation-rules; do
  grep -q "references/$ref.md" .claude/skills/freelancer-project-measurement/SKILL.md \
    || { echo "FAIL: SKILL.md missing reference: $ref"; exit 1; }
done
echo "OK: all seven references wired"
```
**Expected result:** `OK: all seven references wired`.

```bash
# SKILL.md never instructs reading another skill's reference file at runtime. Expected: zero matches.
grep -niE 'read ?`?(product-facts|prepare-project-marketing|marketing-materials)' \
  .claude/skills/freelancer-project-measurement/SKILL.md
```

**Expected result:** zero matches.

## Result

All checks above pass → the skill package is reusable and internally consistent: zero hardcoded
baseline names, zero leaked validation-listing copy, intact honesty/uncertainty rules, a report
contract naming all five outputs with a signal source for each, no repo-root or write-target
dependency, and a fully wired SKILL.md. Any violation → fix the package and re-run the checks before
delivering.
