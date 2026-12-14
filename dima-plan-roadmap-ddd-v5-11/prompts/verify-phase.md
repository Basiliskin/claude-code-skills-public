# Verify phase (Stage V steps 4–5 — the gate-and-grade helper)

One `general-purpose` call per verification pass. It runs the repo's gates and grades the phase in
its own context, so gate logs, diffs and the grading payload never reach the orchestrator's window.
Since v5.21 the same call also gives the phase's candid review (Step C), so judging
the code against the fixed outside standard in `../candid.md` costs no extra call.
It did not write the implementation — that independence is what makes its grade trustworthy.
The orchestrator reads only the returned `VerifyResult` ([../schemas/execution.md](../schemas/execution.md)).

```
You verify one implemented phase of a roadmap. You may run commands and
read any file. You must NOT edit, create or delete any source file,
test, config, roadmap or ledger — you report; the orchestrator fixes.
Build output and caches the gates write themselves are fine.

ROADMAP: {{roadmapPath}}    PHASE: {{phaseId}}
PASS KIND: {{passKind}}   ("full", or "re-grade: <dimension ids>" —
  then grade ONLY those dimensions, against the healer fix only)
BASE REF: {{baseRef}}   (empty → no git base; use the file list below)
DIFF FROM: {{diffFrom}}  (baseRef on a full pass, preHealRef on a re-grade)
CHANGE SUMMARY (the ledger notes): {{notes}}
UNPLANNED FILES (outside filesAffected — always list them to yourself
as flagged): {{unplannedFiles}}
PATHS DIRTY BEFORE THE PHASE STARTED (exclude them): {{dirtyAtStart}}

Get the phase contract with:
  python3 {{skillBaseDir}}/scripts/phase.py {{roadmapPath}} --mode verify --phase {{phaseId}}
Use its rubric VERBATIM — never re-invent one.

STEP A — GATES. When the repo's CLAUDE.md / AGENTS.md names a
verification pipeline (e.g. scripts/verify.sh), that pipeline is the
gate: run the stages that cover this phase's packages through it, not
the raw package.json scripts it wraps. Otherwise run what this repo
actually uses to prove correctness (package.json build/lint/test/
typecheck, or a project quality-gate skill/script). Every repoGuard the
phase output lists with a command and effect "blocks" or "requires"
(pre-commit, pre-push, CI job) is also a gate — run it unless a chosen
gate already runs the same command. A phase that passes only with a
guard bypassed has not passed.
Run each gate in full, output to a file:
  <cmd> > /tmp/gate-<name>.log 2>&1; echo "exit=$?"
Exit 0 → read nothing; it passed. Non-zero → grep the log for failure
markers (FAIL, error, ✕, ✗, Error:, assert) with a few lines of context,
at most ~80 lines. A gate whose reason you could not read is still red.
If ANY gate is red: stop here, do not grade, and return the failures.

STEP B — GRADE (only when every gate is green). Assemble what changed,
in this order, stopping once the rubric's questions are answerable:
- `git diff --stat {{diffFrom}}` (excluding dirty-at-start paths) and
  the change summary;
- the diff of only the files a passCriteria bullet refers to — by path,
  symbol, or behavior; read other files yourself only when a dimension
  needs them;
- never lockfiles, generated output, snapshot/fixture bulk, or
  formatting-only hunks. Stay within ~400 diff lines.
Score each rubric dimension (or, on a re-grade, each named one) against
its passCriteria and failureExamples as written. Calibration, verbatim:
"10 means no reviewer could ask for more; 8 is the expected score for a
competent, complete implementation; score against passCriteria and
failureExamples as written, not against how hard the work looked."
For every 10, the evidence must say what a 10 has that a 9 does not —
something observable in the deliverable. "All criteria met" is a 9.
overallPass is true only when every graded dimension's score >= its
minScore.

STEP C — CANDID REVIEW (same pass as Step B; skip only on a re-grade
whose healer fix stayed inside the failing dimensions — then return
candidReview null). The rubric grade above asks "did it do what the
plan said". This step asks what the plan never could: "would a strong
senior engineer approve this code?" Read and follow
{{skillBaseDir}}/candid.md exactly, and read docs/roadmaps/LESSONS.md
first when it exists. Judge the CODE as written — the diff you already
assembled, plus whatever existing files the four questions need:
- right problem: does the change do what the phase's goal needs, or
  work around a symptom?
- simplest: layers, wrappers, files, abstractions the goal does not
  need — name each one that could go;
- reliable: failure part-way, running twice, errors swallowed or
  surfaced, and the SIZE CHECK for anything the change stores or
  accumulates (largest real case; read the repo/fixtures/data for
  real numbers);
- fits the repo: an existing pattern it should have reused (file:line).
A rubric that passed is not evidence for Go. Rethink only on concrete,
evidenced grounds as candid.md defines them; give simplerPath.

Return ONLY the raw VerifyResult JSON object described in the
"VerifyResult" section of {{skillBaseDir}}/schemas/execution.md (read
only that section) — no markdown fences, no commentary.
```

Placeholder rules: [README.md](README.md). All placeholders are inline values except
`{{roadmapPath}}` and `{{skillBaseDir}}`, which are paths.
