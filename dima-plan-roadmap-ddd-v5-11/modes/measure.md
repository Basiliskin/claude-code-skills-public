# MEASURE mode

Loaded from `SKILL.md`. Uses no shared conventions, makes no Agent call, and writes nothing unless
asked. It answers one question: **what is this skill costing on this project, and what are its
quality checks catching for that money?**

## Input

Skill args: `measure`, then optionally a repo directory (default: the current working directory),
`--since <YYYY-MM-DD>`, `--prices <family>=<in>/<out>,…`, and `--save`.

## Procedure

1. Run the script — it does all the reading and arithmetic; do not open transcripts or ledgers
   yourself:

   `python3 <skill base dir>/scripts/measure.py <repo dir> [--since …] [--prices …]`

   It reads this machine's Claude Code session transcripts for that repo and every roadmap ledger
   under `docs/roadmaps/*/horizons/`, and prints two tables: cost by skill version and mode, and
   cost and quality by horizon.
2. Show the two tables as printed. Then add **at most six lines** of reading, each tied to a number
   in the tables:
   - which mode carries the most total cost, and what drives it (turns, context per turn, subagent
     share, output);
   - cost per finished phase, and how it moves across horizons and between skill versions or
     between ordinary and `--like` planning when both appear;
   - the first-pass rate and what the failures were (`failed grades` vs `red gates`), and whether
     overrides are accumulating;
   - one concrete next step when a number points at one: a mode running on a stronger model than it
     needs, context per turn above ~120k in EXECUTE (sessions not cleared between phases, or memory
     files grown — suggest COMPRESS), a plan cost that a `plan --like` run would have avoided,
     repeated failures of one kind (suggest RETRO).
3. With `--save`, write the tables and the reading to `docs/roadmaps/<project-slug>/MEASURE.md`
   (overwrite), dated. Otherwise write nothing.

## Honesty

- Dollar figures use the prices printed at the top of the output. Unless `--prices` was passed they
  are **assumptions**: say so once, and treat ratios between rows as the reliable part.
- Cost is only what this machine's transcripts recorded. Sessions run elsewhere, or deleted, are
  missing; a horizon with ledger rows but no cost is not free.
- Horizon attribution for planning sessions is inferred from the roadmap file names a session
  mentions. Say "attributed" rather than "spent" when quoting a per-horizon planning cost.
- A cheaper run is not a better run. Never report a cost drop without the first-pass rate and
  failure counts beside it, and say plainly when there are too few runs (under ~5) to compare.
- The script cannot see defects that no check caught. A high first-pass rate after a rubric was
  loosened is not evidence of better work.
