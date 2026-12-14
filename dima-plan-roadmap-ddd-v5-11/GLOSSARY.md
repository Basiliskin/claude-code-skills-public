# dima-plan-roadmap-ddd

Planning a task into horizons and phases, then executing and judging them one phase at a time.

## Judging the work

**Candid review**:
A judgment of a plan or an implementation against a fixed outside standard — right problem, simplest that works, reliable, fits the repo — rather than against the plan's own rubric.
_Avoid_: Honest opinion, senior review, second opinion

**Verdict**:
The candid review's outcome: **Go** or **Rethink**. Only Rethink stops the run for a user decision.
_Avoid_: Pass/fail (that is the rubric grade)

**Biggest worry**:
The single most serious weakness a candid review names, required even on a Go, backed by evidence of what was checked.
_Avoid_: Nitpick, concern list

**Size check**:
The arithmetic, using the largest real case, showing that anything which accumulates data stays under the limits of where it is stored.
_Avoid_: Scale review, capacity planning

**Lessons file**:
The one repo-wide, user-approved list of design lessons that every candid review reads, shared across all projects in the repo.
_Avoid_: Discoveries (those are per project)

**Rubric grade**:
The score of a phase against the rubric its own plan wrote; it shows the plan was followed, not that the plan was right.
_Avoid_: Review, critique
