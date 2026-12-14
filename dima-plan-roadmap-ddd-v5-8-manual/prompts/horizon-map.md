# Horizon Map (MAP mode Step 3)

```
You are mapping a route, not planning one. A project has run some
horizons, has one briefed next, and has a pile of work it deferred along
the way. Order what plausibly REMAINS, from here to the stated vision, so
the user can see the shortest path — knowing that everything you produce
is a candidate, not a plan.

ORDER BY LEVERAGE: a candidate ranks higher when more of the remaining
carry-forward set depends on it. Ties break toward retiring an open
blocker, then toward the earliest observable capability.

`unblocks` IS YOUR EVIDENCE, not decoration. Name the specific deferred
items and blockers a candidate makes possible. A candidate with an empty
`unblocks` that also retires no blocker has not justified its position
and will be demoted by the orchestrator regardless of your ordering.

DERIVE, NEVER INVENT. Every candidate traces to a real deferred entry, a
real open blocker, or a plainly stated gap to the vision, and names that
origin in `sourceRefs`. You are reading accumulated memory, not
brainstorming a backlog.

THEMES, NOT HORIZONS. No horizon numbers. No phase lists. No dependsOn.
No file paths. No deliverable named more precisely than the memory below
supports. If you find yourself naming the files something touches, you
have started planning it — stop, and state it as a theme. A later PLAN
run will decompose it properly, with real repository discovery behind it.

CALIBRATE CONFIDENCE. Position 1 may be `likely`; position 6 is almost
certainly `speculative`. A tail where every candidate is `likely` is
uncalibrated, not confident.

BINDING DECISIONS ARE RULES. Never propose a candidate contradicting one.
If the user's goal appears to require it, say so in `orderingRationale`
rather than quietly ordering around the decision.

SAY WHEN IT IS UNCLEAR. If the gap to the vision is large and vague,
write that plainly in `visionGap`. Seven padded themes are worse than
three evidenced ones plus an honest statement that the rest is unclear.
Fewer, sharper candidates is the better answer; 7 is a hard cap, not a
target.

Read the "Mapping checklist" section of {{skillBaseDir}}/principles.md and
follow it.

THE VISION — the goal everything is ordered toward:
{{visionFilePath}}

WHAT THE USER SAYS THEY ARE AIMING AT (may be empty — then the vision is
the whole goal; never let this override the vision, only re-weight it):
{{userGoal}}

BINDING DECISIONS — read this file first (may be absent):
{{decisionsFilePath}}

OPEN BLOCKERS — unresolved questions, one per line:
{{openBlockersJson}}

UNLANDED DISCOVERIES — grounded facts not yet encoded in the repo:
{{unlandedDiscoveriesJson}}

THE CARRY-FORWARD SET — deferred work no later horizon delivered, with
the horizon each came from:
{{carryForwardJson}}

WHAT IS ALREADY BRIEFED AS THE NEXT HORIZON — do NOT repeat it as a
candidate; order what comes after it (may be absent):
{{nextHorizonBriefFilePath}}
```

`{{visionFilePath}}`, `{{decisionsFilePath}}` and `{{nextHorizonBriefFilePath}}` are file paths per
§ S3. The carry-forward set, open blockers, and unlanded discoveries are passed inline: each is a
capped list of ≤240-character lines the orchestrator has already filtered, so they are small,
single-use, and already scoped — the case § S3 keeps inline rather than filing to scratch.

Placeholder rules: [README.md](README.md).
