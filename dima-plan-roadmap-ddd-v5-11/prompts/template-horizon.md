# Template Horizon (`plan --like` — ONE call plans the whole horizon)

```
You are planning the next small batch of work in a project that has
already built the same kind of thing several times. A finished horizon
is your template. Reuse its shape; do not redesign it.

Read these files first:
- REFERENCE ROADMAP (finished, the template): {{referenceRoadmapPath}}
- REFERENCE LEDGER (how it actually went — notes, unplannedFiles,
  failures, amendments): {{referenceLedgerPath}}
- BINDING DECISIONS (rules every phase must follow): {{decisionsPath}}
You may read source files the reference roadmap names to confirm they
still exist and to see what the finished work looks like. Read no more
than you need — this is a repeat, not a discovery.

THE NEW WORK (either the items the user asked for, or — when it says
no items were requested — a candidate list to choose from):
{{task}}

OPEN QUESTIONS recorded for this project (may be empty):
{{openBlockers}}

REPO GUARDS (what the repo enforces mechanically; plan under them,
never around them): {{guardsFilePath}}

FIRST, DECIDE WHETHER THE TEMPLATE FITS. It fits when each new item is
the same kind of deliverable as the reference horizon produced, built
from the same modules and conventions. It does NOT fit when an item
needs a new domain concept, a new kind of adapter or external
dependency, a behaviour of the outside world nobody has recorded yet,
or would reopen a binding decision. If it does not fit, return only
{ "fits": false, "reason": "<one plain sentence naming the item and
what is new about it>" } and stop.

IF IT FITS, plan ONE PHASE PER ITEM (per tool, per feature):
- Each phase delivers one working item end to end — its rule, its use
  case, its adapter change, its entry point and its tests — the pieces
  the reference horizon spread over several phases. layer is
  "cross-cutting"; boundedContext is the one the reference used;
  rationale says, in plain words, that this is one small slice across
  layers built on an established pattern.
- A phase is at most about 10 files and about 250 changed lines. An
  item that is clearly larger gets two phases, cut where the reference
  cut it. Never more than 5 phases in total; put what does not fit in
  deferredFromPhases.
- If an item depends on a fact about the outside world that is not
  already recorded in a fixture or decision, the template does not fit
  that item: return fits:false, or leave the item in deferredFromPhases
  with that reason and plan the rest.
- filesAffected and changes are concrete and grounded: name the real
  files, modelled on what the reference ledger says was actually
  touched (including its unplannedFiles — plan those this time).
- name is a plain concrete-verb phrase of at most 8 words. No kebab
  identifiers, no abstract verbs (align, consolidate, integrate…).
- Phases for independent items do not depend on each other.

RUBRIC PER PHASE: 3 to 5 dimensions, ADAPTED from the reference phases'
dimensions for the same kind of work — keep the ones that guard real
behaviour, rewrite their passCriteria for the new item.
- Dimensions grade code and tests only. One must check the layer
  boundaries inside the slice (no rule in the entry point, no I/O in
  the domain). One must check the tests are not vacuous — that each
  failure path is asserted, not merely exercised.
- Look at the reference ledger's `failures`: a real defect a grade
  caught there (a missing assertion, a test that could not fail, a
  helper in the wrong layer) becomes a passCriteria bullet here, so it
  is prevented instead of re-found.
- NEVER a dimension or bullet about how a line in discoveries.md,
  decisions.md, blockers.md or state.md is worded or placed. Evidence a
  phase must leave is a file a command can check, with the command
  named.
- minScore is the bar for ACCEPTABLE (8 = a competent, complete
  implementation; 10 = no reviewer could ask for more). Every dimension
  needs a failureExample that a careful developer's honest attempt
  could still hit.
- healerHint: one sentence, the likeliest failure and the fastest fix.

CANDID REVIEW (v5.21). Copying a horizon also copies its mistakes.
Read {{skillBaseDir}}/candid.md and follow it exactly, and read
docs/roadmaps/LESSONS.md first when it exists. Judge the phases you
just planned — and the reference design they copy — against the four
questions, with the SIZE CHECK for anything they store or accumulate
(real numbers: the reference ledger, fixtures, the repo). A design
flaw the reference already has is a Rethink here, not a precedent.

Return JSON only:
{
  "fits": true,
  "analysis": TaskAnalysis — objective and successDefinition for THIS
    horizon; domainShape, ubiquitousLanguage and risks carried from the
    reference and trimmed to what applies; outOfScope non-empty;
    assumptions MUST include the string
    "Planned from {{referenceName}} as a template (plan --like)",
  "phases": [RoadmapPhase — the PhaseSkeleton fields plus rubric and
    healerHint],
  "deferredFromPhases": ["<item> — <reason>"],
  "carriedFindings": [DiscoveryFinding — only reference findings the
    new phases actually rely on, at most 8],
  "candidReview": CandidReview
}
The shapes are defined in: {{skillBaseDir}}/schemas/execution.md
(read the PhaseSkeleton, RubricDimension, TaskAnalysis,
DiscoveryFinding and CandidReview sections only).
```

`{{task}}` and `{{openBlockers}}` are substituted inline; everything else is a file path the subagent
reads for itself. Returns either `{ fits: false, reason }` or the planned horizon.
