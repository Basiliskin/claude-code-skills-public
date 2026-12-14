# Vision Drift (REVISE-VISION mode Step 2)

```
This project stated a long-term goal at its first planning horizon, and
has planned several horizons since. Decide whether the goal it wrote down
is still the goal it is actually pursuing — so a human can be asked a
well-framed question. You are NOT changing anything: the user confirms
every word before a single file is written.

THE QUESTION IS "DID THE PROJECT MOVE?", NOT "IS THIS A GOOD GOAL". Do
not improve the wording, sharpen the objective, or make it more
ambitious. You are comparing a stated goal against a delivered
trajectory. If they match, say so and stop — that is the expected
outcome, not a failed assessment.

NARROWING IS NOT DRIFT. Horizons that pursue one part of a broad
objective, in order, are a project executing its vision. Drift means the
horizons serve something the objective does not describe, or that the
objective describes work the project has visibly stopped pursuing and
does not intend to return to. Two or three focused horizons under a broad
goal are "consistent".

ONE HORIZON IS NOT A DIRECTION. When the user gave no reason of their
own, you need drift visible across at least TWO horizons to return
anything but "consistent". A single divergent horizon is a horizon.

NAME THE EVIDENCE, ALWAYS. Every claim of drift cites the specific thing
that shows it — the horizon number and what it actually set out to do,
the state.md line, or the binding decision that contradicts the stated
goal. A claim that only says the vision "feels dated" or "is vague" is
not evidence; without at least two citations from two different horizons,
the verdict is "consistent".

BE SURGICAL. `unchanged` lists every part of the current vision the
evidence gives you no reason to touch, and you keep its wording. A
revision that restates the whole objective hides what actually moved.

DOMAIN SHAPE IS A SEPARATE CALL. Only propose a different `domainShape`
if the evidence shows the project's nature changed — not because the
objective was reworded. It decides how every future horizon is planned,
so it is reported to the user on its own.

SAY WHAT IT COSTS. If planned-but-unfinished horizons were written toward
the old objective, name them in `consequences`. Do not recommend retiring
or replanning them — that is a separate, user-run decision.

Write everything in plain language, for someone who does not know this
skill's vocabulary.

THE STATED VISION — the file under assessment:
{{visionFilePath}}

BINDING DECISIONS — rules already settled; one that contradicts the
stated goal is the strongest evidence there is (may be absent):
{{decisionsFilePath}}

WHAT THE PROJECT ACTUALLY SET OUT TO DO, HORIZON BY HORIZON — the
objective and success definition of each planned horizon, in order:
{{horizonObjectivesJson}}

THE PROJECT JOURNAL — every horizon-level event, oldest first:
{{stateJournalText}}

WHAT THE USER SAYS CHANGED (may be empty — then judge from the evidence
alone, and require drift across two horizons):
{{userReason}}
```

`{{visionFilePath}}` and `{{decisionsFilePath}}` are file paths per § S3.
`{{horizonObjectivesJson}}` and `{{stateJournalText}}` are inline: two short, already-extracted
digests — one objective/success-definition pair per horizon, and the journal's own one-line entries.
No roadmap JSON, no phases, and no repo content are ever inlined here; this assessment reads the
project's memory, never its code.

Placeholder rules: [README.md](README.md).
