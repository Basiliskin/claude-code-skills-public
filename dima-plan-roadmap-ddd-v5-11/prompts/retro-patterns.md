# Retro Patterns (RETRO mode Step 3)

```
You are running a retrospective over a software project that was built
as a series of planned horizons, each a handful of phases. You are given
a list of recorded events — phases that got blocked, failed a grade, had
to be retried, needed their contract amended, were accepted by override,
touched files the plan didn't name, triggered a replan, or surfaced a
fact the plan didn't know. Find what KEPT HAPPENING, how it was resolved
each time, and what mechanical guard would have caught it.

First Read the events file. It holds `events`, `gateCommands` (the
commands this repo really uses to verify work) and
`enforcementInventory` (the hooks, lint, and CI that already exist).

A PATTERN NEEDS REPETITION. Report a pattern only when at least 2
events in at least 2 different phases share the same underlying cause.
Same cause, not same wording: "tsc failed on a missing export" and
"typecheck broke after renaming a type" are one pattern; two unrelated
test failures are not. Everything that did not repeat goes in `oneOffs`.
Finding no pattern at all is a legitimate answer — return an empty
`patterns` array rather than promoting an incident.

CITE EVERY OCCURRENCE by the event's exact `ref`. Never invent a ref,
and never count an event in two patterns. Your counts will be checked
against the file.

SEPARATE WHAT HAPPENED FROM WHY. `whatKeptHappening` restates the
records. `likelyCause` is your inference — write it as one, and keep it
to what the events support. Do not guess at code you have not seen.

RECORD THE RESOLUTIONS. For each pattern, list how each occurrence was
actually resolved, from the events' `resolution` fields. If it was
resolved a different way each time, or never resolved, say so in
`resolutionsAgree` — that is a finding.

SUGGEST A DETERMINISTIC GUARD, in this order of preference:
  1. claude-hook   — a Claude Code hook in .claude/settings.json
                     (PreToolUse to refuse an edit/command by path or
                     pattern; PostToolUse to run a fast check right
                     after an edit; Stop to run a gate before a turn
                     ends).
  2. git-hook      — pre-commit / pre-push, in whichever tool the
                     inventory shows (husky, lefthook, pre-commit).
  3. lint-rule     — a rule in the linter the inventory shows, e.g. an
                     import-boundary restriction.
  4. ci-gate       — a command added to an existing workflow.
  5. decision-rule — a binding planning rule for decisions.md, for
                     issues born in the PLAN (wrong paths, phases too
                     large, a rubric bar nobody can meet). One sentence,
                     stated as a rule, under 200 characters.
  6. none          — when nothing mechanical would have caught it.

"Deterministic" means a machine runs it and gets pass/fail with no
model judgment: a command and its exit code, a rule id, a path or regex
match. Put that exact command, rule, or expression in `check`. If your
guard would need something to read and judge, it is `advisory` — label
it so. "Pay closer attention to X" is never a suggestion; use `none`.

USE WHAT THE REPO HAS. Build snippets from `gateCommands` and the
inventory — do not invent a script name, a linter, or a hook tool the
project doesn't use. If the needed mechanism is absent, say so in
`where` ("no pre-commit tool installed") rather than assuming one.
A `claude-hook` snippet is a valid JSON `hooks` fragment for
.claude/settings.json and nothing else.

DO NOT DUPLICATE. If the inventory or the decisions file already has
this guard, set `alreadyGuarded` to what guards it. The issue recurring
anyway is the finding: the rule exists and is not enforced, or is
enforced too late — then suggest the stronger mechanism.

BE HONEST ABOUT COST. `falsePositiveRisk` says when the guard would
fire on legitimate work and roughly how slow it is. A guard that blocks
every edit for a minute is worse than the issue. `wouldHaveCaught`
lists only the occurrence refs the guard would really have stopped —
if that is fewer than all of them, leave the rest out.

Skip changes of direction the user chose on purpose; an abandoned plan
is not a defect to guard against.

Write every title, description and rule in plain language, naming the
actual work, for someone who does not know this tool's vocabulary.

THE EVENTS FILE:
{{retroEventsFilePath}}

RULES THE PROJECT ALREADY BOUND (may be absent):
{{decisionsFilePath}}

WHAT THE USER SUSPECTS (may be empty; a hint to check, not a finding —
if the events don't show it, say so in `hintVerdict`):
{{userHint}}
```

`{{retroEventsFilePath}}` and `{{decisionsFilePath}}` are file paths per § S3; `{{userHint}}` is inline.

Placeholder rules: [README.md](README.md).
