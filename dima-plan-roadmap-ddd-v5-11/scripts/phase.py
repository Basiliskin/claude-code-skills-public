#!/usr/bin/env python3
"""Scoped roadmap read for EXECUTE and VERIFY: one phase's contract instead of the whole file.

    phase.py <roadmap.json> [--mode execute|verify] [--phase <id>] [--status]
    phase.py <roadmap.json> --check-ledger --phase <id>

Does conventions.md § S2 steps 1-3 and 6 mechanically (shape check, ledger parse, id and
revision reconciliation, status counts), then prints the selected phase's contract, its ledger
row, the repo guards and the discovery findings that touch its files. Reads only; writes nothing.

--check-ledger (v5.20) is run after every ledger write. It checks the ledger against the
ExecutionLedger / PhaseExecutionStatus / PhaseFailure shapes (schemas/execution.md) and that every
failure the row shows was recorded in `failures`. The row named by --phase (the one just written)
is checked strictly; every other row and the top level only warn, so ledgers written by older
versions are still read as they are. Prints `ledger ok (<n> warnings)` or the errors.

Exit codes: 0 ok, 2 roadmap is not a valid Roadmap, 3 ledger corrupt, 4 ledger and roadmap
disagree, 5 no phase to select, 6 ledger check failed.
"""
import argparse
import json
import os
import sys

PHASE_REQUIRED = ("id", "goal", "expectedResult", "rubric")
OPEN = ("not-started", "in-progress", "blocked", "awaiting-verification")


def fail(code, msg):
    print(f"STOP ({code}): {msg}")
    sys.exit(code)


def load_roadmap(path):
    try:
        with open(path) as f:
            roadmap = json.load(f)
    except (OSError, ValueError) as e:
        fail(2, f"cannot read {path} as JSON: {e}")
    problems = []
    if not isinstance(roadmap, dict):
        fail(2, "top level is not an object")
    if not isinstance(roadmap.get("task"), str):
        problems.append("task: missing or not a string")
    phases = roadmap.get("phases")
    if not isinstance(phases, list) or not phases:
        problems.append("phases: missing or empty")
        phases = []
    ids = []
    for i, p in enumerate(phases):
        if not isinstance(p, dict):
            problems.append(f"phases[{i}]: not an object")
            continue
        for key in PHASE_REQUIRED:
            if not p.get(key):
                problems.append(f"phases[{i}].{key}: missing")
        ids.append(p.get("id"))
    known = set(ids)
    for i, p in enumerate(phases):
        if isinstance(p, dict):
            for dep in p.get("dependsOn") or []:
                if dep not in known:
                    problems.append(f"phases[{i}].dependsOn: unknown phase id {dep!r}")
    if len(known) != len(ids):
        problems.append("phases: duplicate ids")
    if problems:
        fail(2, "not a valid Roadmap:\n  " + "\n  ".join(problems))
    return roadmap


def load_ledger(roadmap_path):
    base = roadmap_path[:-5] if roadmap_path.endswith(".json") else roadmap_path
    path = base + ".status.json"
    if not os.path.exists(path):
        return path, None
    try:
        with open(path) as f:
            return path, json.load(f)
    except ValueError as e:
        last_good = base + ".status.last_good.json"
        good = False
        if os.path.exists(last_good):
            try:
                with open(last_good) as f:
                    json.load(f)
                good = True
            except ValueError:
                pass
        fail(3, f"ledger {path} does not parse ({e}). last_good copy "
                + (f"parses: {last_good} — restore only on the user's confirmation."
                   if good else "is absent or also corrupt."))


TOP_KEYS = {"roadmapFile", "roadmapTask", "createdAt", "updatedAt", "roadmapRevision", "phases",
            "amendments"}
ROW_KEYS = {"phaseId", "status", "attempts", "baseRef", "baseDirty", "unplannedFiles", "gateRun",
            "gradeResult", "blockedReason", "compensationInvoked", "amendments", "override",
            "failures", "candidReview", "startedAt", "completedAt", "notes"}
STATUSES = {"not-started", "in-progress", "awaiting-verification", "done", "blocked", "superseded",
            "dropped"}
FAIL_KINDS = {"gate", "grade", "grader-unavailable", "replan-required", "amendment-budget",
              "rethink"}
RESOLVED_BY = {"gate-fix", "healer-fix", "manual-fix", "amendment", "replan", "override", "retry",
               "redo", "kept"}
FAIL_KEYS = {"at", "attempt", "by", "kind", "detail", "gate", "dimensionIds", "resolvedBy",
             "resolution"}


def check_row(row):
    """Problems with one PhaseExecutionStatus row, including unrecorded failures."""
    out = []
    extra = set(row) - ROW_KEYS
    if extra:
        out.append(f"unknown fields {sorted(extra)}")
    if not isinstance(row.get("phaseId"), str):
        out.append("phaseId missing (rows use `phaseId`, not `id`)")
    st = row.get("status")
    if st not in STATUSES:
        out.append(f"status {st!r} is not one of {sorted(STATUSES)}")
    att = row.get("attempts")
    if not isinstance(att, int) or att < 0:
        out.append("attempts missing or not a non-negative integer")
        att = 0
    if st == "blocked" and not row.get("blockedReason"):
        out.append("blocked without blockedReason")
    if st == "done" and not row.get("completedAt"):
        out.append("done without completedAt")
    fails = row.get("failures")
    if fails is not None and not isinstance(fails, list):
        out.append("failures is not an array")
        fails = []
    fails = [f for f in fails or [] if isinstance(f, dict)]
    for i, f in enumerate(fails):
        where = f"failures[{i}]"
        if set(f) - FAIL_KEYS:
            out.append(f"{where}: unknown fields {sorted(set(f) - FAIL_KEYS)}")
        for k in ("at", "detail"):
            if not isinstance(f.get(k), str) or not f.get(k):
                out.append(f"{where}.{k} missing")
        if f.get("kind") not in FAIL_KINDS:
            out.append(f"{where}.kind {f.get('kind')!r} is not one of {sorted(FAIL_KINDS)}")
        if f.get("by") not in ("execute", "verify", "replan"):
            out.append(f"{where}.by must be execute | verify | replan")
        if not isinstance(f.get("attempt"), int):
            out.append(f"{where}.attempt missing")
        if "resolvedBy" in f and f["resolvedBy"] not in RESOLVED_BY:
            out.append(f"{where}.resolvedBy {f['resolvedBy']!r} is not one of {sorted(RESOLVED_BY)}")
        for k in ("detail", "resolution"):
            if isinstance(f.get(k), str) and len(f[k]) > 240:
                out.append(f"{where}.{k} is over 240 characters")
    kinds = [f.get("kind") for f in fails]
    # Unrecorded failures: what the row's own state proves happened must be in `failures`.
    if att >= 2 and not fails:
        out.append(f"attempts is {att} but no failure is recorded — append the PhaseFailure for "
                   "each earlier attempt")
    if st == "blocked":
        reason = row.get("blockedReason") or ""
        want = ("replan-required" if reason.startswith("REPLAN_REQUIRED") else
                "grader-unavailable" if reason.startswith("GRADER_UNAVAILABLE") else
                "rethink" if reason.startswith("RETHINK") else None)
        open_ = [f for f in fails if "resolvedBy" not in f]
        if want and want not in kinds:
            out.append(f"blocked with {want} but no `{want}` failure is recorded")
        elif not open_:
            out.append("blocked but no open (unresolved) failure is recorded")
    gr = row.get("gradeResult")
    failing = []
    if isinstance(gr, dict):
        failing = [d.get("dimensionId") for d in gr.get("dimensionScores") or []
                   if isinstance(d, dict) and d.get("pass") is False]
        if (failing or gr.get("overallPass") is False) and "grade" not in kinds:
            out.append(f"gradeResult fails {failing or '(overallPass false)'} but no `grade` "
                       "failure is recorded")
    cr = row.get("candidReview")
    if isinstance(cr, dict):
        size_fail = any(isinstance(c, dict) and c.get("ok") is False
                        for c in cr.get("sizeChecks") or [])
        if (cr.get("verdict") == "rethink" or size_fail) and "rethink" not in kinds:
            out.append("candidReview is a Rethink (or a size check failed) but no `rethink` "
                       "failure is recorded")
    if row.get("override") and "grade" not in kinds:
        out.append("override present but the failing grade it overrides is not recorded")
    if st == "done":
        open_ = [i for i, f in enumerate(fails) if "resolvedBy" not in f]
        if open_:
            out.append(f"done but failures {open_} have no resolvedBy / resolution")
    return out


def check_ledger(roadmap, ledger_path, ledger, pid):
    if ledger is None:
        fail(6, f"no ledger at {ledger_path}")
    errors, warnings = [], []
    if not isinstance(ledger, dict):
        fail(6, "ledger top level is not an object")
    extra = set(ledger) - TOP_KEYS
    if extra:
        warnings.append(f"top level: fields outside the ExecutionLedger shape {sorted(extra)}")
    rows = ledger.get("phases")
    if not isinstance(rows, list):
        errors.append("`phases` must be an array of rows (legacy `phaseStatuses` / "
                      "`phaseStatus` / an object map are read but never written)")
        rows = ledger.get("phaseStatuses") or []
        rows = rows if isinstance(rows, list) else []
    for k in ("roadmapFile", "updatedAt"):
        if not isinstance(ledger.get(k), str):
            errors.append(f"top level: {k} missing")
    found = False
    for row in rows:
        if not isinstance(row, dict):
            warnings.append("a row is not an object")
            continue
        problems = check_row(row)
        if row_id(row) == pid:
            found = True
            errors += [f"{pid}: {p}" for p in problems]
        else:
            warnings += [f"{row_id(row)}: {p}" for p in problems]
    if not found:
        errors.append(f"no row with phaseId {pid!r}")
    for w in warnings:
        print(f"warning (older row — left as is): {w}")
    if errors:
        print("LEDGER CHECK FAILED — fix the ledger before continuing:")
        for e in errors:
            print(f"  {e}")
        sys.exit(6)
    print(f"ledger ok ({len(warnings)} warnings)")


def row_id(row):
    return row.get("phaseId") or row.get("id")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("roadmap")
    ap.add_argument("--mode", choices=("execute", "verify"), default="execute")
    ap.add_argument("--phase")
    ap.add_argument("--status", action="store_true")
    ap.add_argument("--check-ledger", action="store_true")
    args = ap.parse_args()

    roadmap = load_roadmap(args.roadmap)
    phases = roadmap["phases"]
    ledger_path, ledger = load_ledger(args.roadmap)
    if args.check_ledger:
        if not args.phase:
            fail(6, "--check-ledger needs --phase <the id whose row was just written>")
        check_ledger(roadmap, ledger_path, ledger, args.phase)
        return

    rows = {}
    if ledger is not None:
        ledger_rows = ledger.get("phases") or ledger.get("phaseStatuses") or []
        rows = {row_id(r): r for r in ledger_rows if isinstance(r, dict)}
        road_ids = [p["id"] for p in phases]
        led_ids = [row_id(r) for r in ledger_rows if isinstance(r, dict) and r.get('status') != 'dropped']
        if led_ids != road_ids:
            fail(4, "ledger phase ids do not match the roadmap 1:1.\n"
                    f"  roadmap: {road_ids}\n  ledger:  {led_ids}")
        if (ledger.get("roadmapRevision") or 0) < (roadmap.get("revision") or 0):
            fail(4, f"ledger roadmapRevision {ledger.get('roadmapRevision') or 0} is behind "
                    f"roadmap revision {roadmap.get('revision') or 0}")

    def status(pid):
        return (rows.get(pid) or {}).get("status", "not-started")

    counts = {}
    for p in phases:
        counts[status(p["id"])] = counts.get(status(p["id"]), 0) + 1
    print(f"ROADMAP: {roadmap['task']}")
    print(f"revision {roadmap.get('revision') or 0} · {len(phases)} phases · "
          + " · ".join(f"{k} {v}" for k, v in sorted(counts.items())))
    print("LEDGER: " + (ledger_path if ledger is not None
                        else f"none at {ledger_path} — create it per § S2 step 2"))
    print("\nPHASES")
    for p in phases:
        row = rows.get(p["id"]) or {}
        deps = ", ".join(p.get("dependsOn") or []) or "-"
        print(f"  {status(p['id']):22} {p['id']}  (attempts {row.get('attempts', 0)}; "
              f"dependsOn {deps})")
    if args.status:
        return

    by_id = {p["id"]: p for p in phases}
    if args.phase:
        if args.phase not in by_id:
            fail(5, f"no phase with id {args.phase!r}")
        phase = by_id[args.phase]
    else:
        want = ("awaiting-verification",) if args.mode == "verify" else OPEN
        phase = next((p for p in phases if status(p["id"]) in want), None)
        if phase is None:
            fail(5, "no awaiting-verification phase" if args.mode == "verify"
                 else "no open phase — every phase is done, dropped or superseded")

    pid = phase["id"]
    unmet = [d for d in phase.get("dependsOn") or [] if status(d) != "done"]
    print(f"\nSELECTED: {pid} — status {status(pid)}")
    if unmet:
        print(f"  dependsOn not done: {', '.join(unmet)}")

    def section(title, value):
        print(f"\n== {title} ==")
        print(json.dumps(value, indent=1, ensure_ascii=False))

    section("PHASE CONTRACT", phase)
    section("LEDGER ROW", rows.get(pid) or "none yet")
    amendments = [a for a in (ledger or {}).get("amendments") or []
                  if isinstance(a, dict) and a.get("phaseId") == pid]
    if amendments:
        section("LEDGER-LEVEL AMENDMENTS FOR THIS PHASE", amendments)
    used = sum(len(r.get("amendments") or []) for r in rows.values()) \
        + len((ledger or {}).get("amendments") or [])
    print(f"\namendments recorded in this horizon: {used} (budget, § S2: 2 per phase, 3 per horizon)")

    if "repoGuards" in roadmap:
        section("REPO GUARDS", roadmap["repoGuards"])
    else:
        print("\n== REPO GUARDS ==\nnot recorded in this roadmap")

    files = [f for f in phase.get("filesAffected") or [] if isinstance(f, str)]
    touching = [d for d in roadmap.get("discoveryFindings") or []
                if isinstance(d, dict) and d.get("filePath")
                and any(d["filePath"] in f or f in d["filePath"] for f in files)]
    if touching:
        section("DISCOVERY FINDINGS ON THIS PHASE'S FILES", touching)

    shown = {"task", "phases", "repoGuards", "revision"}
    rest = [f"{k} ({len(json.dumps(v)) // 1000}KB)" for k, v in roadmap.items() if k not in shown]
    print("\nNot printed: " + ", ".join(rest)
          + f". Pull one only when the phase needs it: jq '.<key>' {args.roadmap}")


if __name__ == "__main__":
    main()
