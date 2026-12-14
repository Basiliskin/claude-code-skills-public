# COMPRESS mode

Loaded from `SKILL.md`. Uses the shared convention from [../conventions.md](../conventions.md) — **§ S1** (project resolution + the five compaction
passes). Runs **no pipeline stage and makes no Agent call** — deterministic file rewriting.

Shrinks a project's cross-horizon memory files toward a size target in one mechanical pass. The
per-run compaction in § S1 keeps memory from growing *within* the PLAN loop, but a project that ran
many horizons under an earlier skill version, or that a user simply finds too bloated to work with,
has no way to force a cleanup without waiting for the next PLAN run. COMPRESS is that lever.

**Nothing is ever lost.** Every line COMPRESS removes from a live file is written to
`docs/roadmaps/<project-slug>/archive/` first. No planning or execution stage ever reads `archive/` (only RETRO does, read-only); it exists so a cut is
reversible and auditable.

## Input

Skill args: `compress`, then a project slug or any path under `docs/roadmaps/<project-slug>/`, then an
optional target flag:

- `--by <pct>` — shrink the combined live size of `state.md` + `discoveries.md` + `blockers.md` by at
  least `<pct>` percent (e.g. `--by 60`). **Default when no flag is given: `--by 50`.**
- `--to <pct>` — shrink that combined live size to at most `<pct>` percent of its current size.
- The two are mutually exclusive; if both appear, stop and ask which was meant.

Resolve the project directory per **§ S1**. If `docs/roadmaps/<project-slug>/vision.md` does not
exist, stop — there is no project memory to compress. In a follow-up conversation the slug may be
omitted; use the project whose memory was most recently read, and say which one you resolved before
doing anything.

## What COMPRESS does and does not touch

| File | Treatment |
|---|---|
| `vision.md` | **Never touched.** Static and short by design. |
| `vision.rev<n>.md` | **Never touched, never archived, never counted** toward the live-memory size the target is measured against. No mode reads them, so they cost nothing to leave; they are the audit trail of what the project used to be for. |
| `decisions.md` | **Truncate over-cap entries and dedupe only** — never archived out of the live file, never digested. Binding decisions must stay where every PLAN run reads them in full. This is the compression floor: if the target can't be met without archiving decisions, COMPRESS stops here and reports the shortfall. |
| `state.md` | Full compaction, then per-horizon digest and archival of old horizons (below). |
| `discoveries.md` | Full compaction, then `[landed]` archival and per-horizon digest (below). |
| `blockers.md` | Full compaction; resolved entries older than the retained horizons are archived. |
| `next-horizon-brief.md` | **Never touched** — it already describes only the next horizon and is overwritten each PLAN run. |
| `horizons/`, `archive/` | Not memory; not touched except that COMPRESS writes cut lines into `archive/`. |

## The passes, applied in order until the target is met

Run these in sequence, re-measuring the combined live size after each; **stop as soon as the target
is met.**

1. **Standard compaction** — the five passes from § S1 exactly (truncate reserving room for the
   pointer; mark `[landed]` mechanically off `state.md`; dedupe; archive anything past 400 lines;
   report). For most projects this alone meets a `--by 50` target.
2. **Archive landed discoveries.** Move every `[landed]` entry out of `discoveries.md` into
   `archive/discoveries-landed.md`, leaving one pointer line per source horizon
   (`- horizon <N> discoveries landed — see archive/discoveries-landed.md and horizon-<NN> roadmap.md`).
3. **Digest old horizons in `state.md`.** For every horizon older than the last 4, collapse its
   `planned` / `completed` / `replanned` / `superseded` lines into **one** digest line
   (`- <completed date> | horizon <N> | done | <p> phases, <a> amendments, <o> overrides — see horizon-<NN> roadmap.md`),
   moving the original lines to `archive/state-through-horizon-<NN>.md`.
4. **Tighten the retention window.** If still short, repeat passes 2–3 with the window narrowed to
   the last 3 horizons, then the last 2. Never narrower than 2 — the two most recent horizons stay in
   full detail because the next PLAN run needs them.
5. **Archive resolved blockers.** Move every `— resolved` blocker whose horizon is outside the
   retention window into `archive/blockers-resolved.md`.

If all five passes run and the target is still not met, that means the remaining live content is
recent, un-landed, or a binding decision — report the achieved percentage, say which target was
missed and why, and stop. Do not archive recent horizons or decisions to hit a number.

## Output

One report:

- a per-file before/after table: bytes and line count for `state.md`, `discoveries.md`,
  `blockers.md`, `decisions.md`;
- combined live size before → after, and the percentage achieved against the requested target
  (met / missed-and-why);
- which passes ran and what each moved (`<n> lines → archive/<file>`);
- the `archive/` files written or appended.

COMPRESS never edits a roadmap JSON, a `.md` twin, or a ledger, and never changes what any memory
entry *says* beyond truncating it with a pointer — it only moves whole entries to `archive/` and
digests old horizons. A subsequent PLAN run's Step -1 reads the compressed files with no special
handling; the digest and pointer lines are ordinary one-line entries.
