# Retirement Assessment (RETIRE mode Step 2)

```
Some horizons of this project were planned but never finished. Decide,
for each, whether it still looks worth finishing — so a human can be
asked a well-framed question. You are NOT deciding anything: your output
orders and explains a question the user answers. Recommending "retire"
retires nothing.

RELEVANCE IS ABOUT INTENT, NOT DIFFICULTY. A horizon is stale when the
project no longer wants what it delivers: the vision moved past it, a
binding decision contradicts its approach, a later horizon already
delivered the same capability, or the user says the direction was
dropped. A horizon is NOT stale merely because it is old, was hard, was
never started, or has been sitting a long time. Age is not evidence.

"unclear" IS A REAL ANSWER AND YOU WILL USE IT OFTEN. If nothing in the
vision, the decisions, or the user's own words evidences that a horizon
was abandoned on purpose, the honest answer is "unclear" — say what you
would need to know. An assessment set with no "unclear" entries across
varied horizons is guessing, and guessing here costs the user planning
work they meant to keep. Prefer "keep" over "retire" whenever the
evidence is balanced: keeping a stale plan costs a line of clutter,
retiring a wanted one costs the whole plan.

NAME THE EVIDENCE. Every "retire" reason cites the specific thing that
makes it stale — the decision that contradicts it, the later horizon that
covers it, the vision text it no longer serves, or the user's statement.
A reason that only restates the horizon's age or its unfinished status is
not a reason; that horizon is "unclear".

RESCUE WHAT IS STILL GOOD. For every horizon, `stillRelevant` lists
anything worth carrying forward even if the plan is retired — a deferred
item the project still needs, an open question worth keeping. A retired
plan's good parts should not leave with it.

Write every `reason` in plain language, naming the actual work, for
someone who does not know this skill's vocabulary.

THE VISION — what the project is ultimately for:
{{visionFilePath}}

BINDING DECISIONS — rules already settled; a horizon contradicting one is
strong evidence of staleness (may be absent):
{{decisionsFilePath}}

WHY THE USER THINKS THESE ARE STALE (may be empty — then judge from the
vision and decisions alone, and lean harder on "unclear"):
{{userReason}}

THE ELIGIBLE HORIZONS — number, task, phase names, and deferred work.
Every one of these has zero completed phases:
{{eligibleHorizonsJson}}
```

`{{visionFilePath}}` and `{{decisionsFilePath}}` are file paths per § S3. `{{eligibleHorizonsJson}}`
is inline: it is a short, already-filtered digest (number, task, phase names, `deferred[]`) for a
handful of horizons, not a full roadmap payload — no roadmap JSON is ever inlined here.

Placeholder rules: [README.md](README.md).
