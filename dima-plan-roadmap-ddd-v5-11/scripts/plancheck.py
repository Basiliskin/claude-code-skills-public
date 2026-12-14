#!/usr/bin/env python3
"""Mechanical PLAN checks against the real repo (v5.20). Reads only; writes only --out.

    plancheck.py candidates <phases.json> [--repo DIR] [--out FILE]
    plancheck.py limits     <phases.json> <limits.json> [--repo DIR]
    plancheck.py citations  <citations.json> [--repo DIR]

<phases.json> is the scratch phase set ({"phases": [PhaseSkeleton]} or a bare array, or a Roadmap).

candidates — for every phase, pull the code names its goal / changes / expectedResult mention
  (backticked names, CamelCase and camelCase words), find the tracked files that use each one with
  `git grep -lwF`, and list the files that are not already in the phase's filesAffected. Names used
  in no file are new and skipped; names used in more than --max-hits files are too common to judge
  and are reported, not expanded. Output (JSON, to --out or stdout):
  { "<phaseId>": { "candidates": [{"path", "via": [names]}], "tooCommon": [names], "new": [names] } }
  and one summary line on stderr. The Stage 4 helper adds each real candidate to filesAffected or
  rules it out.

limits — <limits.json> is the MemoryBrief `limits` array:
  [{"kind": "folder-files", "max": 12, "scope": "*/src/*", "exclude": ["CLAUDE.md", "MAP.md"],
    "source": ".claude/hooks/check-folder-file-count.sh"},
   {"kind": "file-lines", "max": 600, "scope": "*.ts", "source": "..."}]
  `scope` is an fnmatch glob on the repo-relative path ("" = everything). Walking the phases in
  order (a file a phase creates counts for every later phase), it flags a phase that adds a file to
  a folder whose count would exceed `max`, and a phase that grows an existing file already at 85% or
  more of its line limit. Exit 1 when anything is flagged, 0 when clean.

citations — <citations.json> is [{"phaseId", "dimensionId", "file", "line", "literal"}], one per
  rubric statement about how existing code behaves. Checks the file exists and the literal
  (whitespace-normalized) appears within two lines of `line`. Exit 1 when any citation fails.

Exit codes: 0 ok / clean, 1 findings, 2 bad input.
"""
import argparse
import fnmatch
import json
import os
import re
import subprocess
import sys

ANNOT = re.compile(r"\s+(\(.*\)|—.*|--.*)$")
BACKTICK = re.compile(r"`([^`\s]{3,80})`")
CAMEL = re.compile(r"\b(?:[A-Z][a-z0-9]+(?:[A-Z][a-z0-9]*)+|[a-z][a-z0-9]+(?:[A-Z][a-z0-9]*)+)\b")
IDENT = re.compile(r"^[A-Za-z_$][\w$]*$")
SKIP_NAMES = {"JavaScript", "TypeScript", "GitHub", "OpenAI", "MongoDB", "NestJS", "PostgreSQL",
              "README", "iOS", "macOS", "JSON", "YAML", "LiveRun", "TODO", "camelCase", "CamelCase"}
SKIP_DIRS = ("docs/", "node_modules/", "dist/", "build/", ".git/")
KEEP_JSON = ("package.json",)
LOCKS = ("package-lock.json", "pnpm-lock.yaml", "yarn.lock")


def die(msg):
    print(f"STOP (2): {msg}", file=sys.stderr)
    sys.exit(2)


def load_phases(path):
    try:
        d = json.load(open(path))
    except (OSError, ValueError) as e:
        die(f"cannot read {path}: {e}")
    phases = d.get("phases") if isinstance(d, dict) else d
    if not isinstance(phases, list):
        die(f"{path} has no phases array")
    return [p for p in phases if isinstance(p, dict)]


NOT_GROWN = ("unchanged", "reuse", "read-only", "read only", "no change", "reference only")


def clean_path(entry):
    """'a/b.ts (new)' -> ('a/b.ts', True); the path is the first token, the rest is annotation."""
    if not isinstance(entry, str) or not entry.strip():
        return None, False
    is_new = "(new" in entry.lower()
    p = entry.strip().split()[0].strip("`,;").rstrip("/")
    return p, is_new


def not_grown(entry):
    return any(w in entry.lower() for w in NOT_GROWN)


def listed(path, affected):
    return any(path == a or path.startswith(a + "/") for a in affected if a)


def names_of(phase):
    text = " ".join(str(x) for x in [phase.get("goal", ""), phase.get("expectedResult", "")]
                    + list(phase.get("changes") or []))
    found = set()
    for tok in BACKTICK.findall(text):
        tok = tok.strip("()[]{};:,.")
        if "/" in tok or re.search(r"\.(ts|tsx|js|jsx|mjs|cjs|json|md|py|css|scss)$", tok):
            continue
        last = tok.split(".")[-1].split("(")[0]
        if IDENT.match(last) and len(last) >= 4:
            found.add(last)
    found.update(CAMEL.findall(text))
    return sorted(n for n in found if n not in SKIP_NAMES)


def git_files_using(repo, name):
    r = subprocess.run(["git", "-C", repo, "grep", "-lwF", "--", name], capture_output=True,
                       text=True)
    if r.returncode not in (0, 1):
        die(f"git grep failed in {repo}: {r.stderr.strip()}")
    # Generated maps and data (.codebase-map.json, fixtures) are not code a change has to touch.
    return [f for f in r.stdout.splitlines()
            if not f.startswith(SKIP_DIRS) and "/docs/" not in f
            and os.path.basename(f) not in LOCKS
            and (not f.endswith(".json") or os.path.basename(f) in KEEP_JSON
                 or os.path.basename(f).startswith("tsconfig"))]


def cmd_candidates(a):
    out, total = {}, 0
    for p in load_phases(a.phases):
        affected = [clean_path(f)[0] for f in p.get("filesAffected") or []]
        cands, common, new = {}, [], []
        for n in names_of(p):
            files = git_files_using(a.repo, n)
            if not files:
                new.append(n)
                continue
            if len(files) > a.max_hits:
                common.append(f"{n} ({len(files)} files)")
                continue
            for f in files:
                if not listed(f, affected):
                    cands.setdefault(f, []).append(n)
        items = sorted(({"path": f, "via": v} for f, v in cands.items()),
                       key=lambda c: (-len(c["via"]), c["path"]))[: a.max_candidates]
        total += len(items)
        out[p.get("id", "?")] = {"candidates": items, "tooCommon": common, "new": new}
    body = json.dumps(out, indent=1, ensure_ascii=False)
    if a.out:
        open(a.out, "w").write(body + "\n")
    else:
        print(body)
    print(f"candidates: {total} files outside filesAffected across {len(out)} phases",
          file=sys.stderr)


def count_folder(repo, folder, exclude):
    d = os.path.join(repo, folder)
    if not os.path.isdir(d):
        return 0
    return sum(1 for f in os.listdir(d)
               if os.path.isfile(os.path.join(d, f)) and not f.startswith(".")
               and not any(fnmatch.fnmatch(f, x) for x in exclude))


def cmd_limits(a):
    try:
        limits = json.load(open(a.limits))
    except (OSError, ValueError) as e:
        die(f"cannot read {a.limits}: {e}")
    limits = limits.get("limits", limits) if isinstance(limits, dict) else limits
    if not limits:
        print("limits: none recorded — check skipped")
        return
    flags, planned_new = [], {}
    for p in load_phases(a.phases):
        pid = p.get("id", "?")
        for entry in p.get("filesAffected") or []:
            path, marked_new = clean_path(entry)
            if not path:
                continue
            full = os.path.join(a.repo, path)
            is_new = marked_new or not os.path.exists(full)
            folder = os.path.dirname(path)
            for lim in limits:
                scope, mx = lim.get("scope") or "*", lim.get("max")
                if not isinstance(mx, int) or not fnmatch.fnmatch(path, scope):
                    continue
                excl = lim.get("exclude") or []
                if lim.get("kind") == "folder-files" and is_new and os.path.splitext(path)[1]:
                    if any(fnmatch.fnmatch(os.path.basename(path), x) for x in excl):
                        continue
                    planned_new.setdefault(folder, set()).add(path)
                    n = count_folder(a.repo, folder, excl) + len(planned_new[folder])
                    if n > mx:
                        flags.append(f"{pid}: adds {path} — {folder}/ would hold {n} files, "
                                     f"limit {mx} ({lim.get('source', '?')})")
                elif (lim.get("kind") == "file-lines" and not is_new and not not_grown(entry)
                      and os.path.isfile(full)):
                    lines = sum(1 for _ in open(full, errors="replace"))
                    if lines >= 0.85 * mx:
                        flags.append(f"{pid}: grows {path} — already {lines} lines, limit {mx} "
                                     f"({lim.get('source', '?')})")
    for f in flags:
        print(f)
    print(f"limits: {len(flags)} phase collisions" if flags else "limits: clean")
    sys.exit(1 if flags else 0)


def norm(s):
    return " ".join(str(s).split())


def cmd_citations(a):
    try:
        cites = json.load(open(a.citations))
    except (OSError, ValueError) as e:
        die(f"cannot read {a.citations}: {e}")
    cites = cites.get("citations", cites) if isinstance(cites, dict) else cites
    bad = []
    for c in cites or []:
        where = f"{c.get('phaseId')}/{c.get('dimensionId')}: {c.get('file')}:{c.get('line')}"
        full = os.path.join(a.repo, str(c.get("file", "")))
        if not c.get("file") or not os.path.isfile(full):
            bad.append(f"{where} — file not found")
            continue
        lines = open(full, errors="replace").read().splitlines()
        ln, lit = c.get("line"), norm(c.get("literal", ""))
        if not isinstance(ln, int) or not lit:
            bad.append(f"{where} — line or literal missing")
            continue
        window = norm(" ".join(lines[max(0, ln - 3): ln + 2]))
        if lit not in window:
            bad.append(f"{where} — {c.get('literal')!r} is not within 2 lines of line {ln}")
    for b in bad:
        print(b)
    print(f"citations: {len(bad)} of {len(cites or [])} failed" if bad
          else f"citations: all {len(cites or [])} confirmed")
    sys.exit(1 if bad else 0)


def main():
    ap = argparse.ArgumentParser()
    sub = ap.add_subparsers(dest="cmd", required=True)
    c = sub.add_parser("candidates")
    c.add_argument("phases")
    c.add_argument("--repo", default=".")
    c.add_argument("--out")
    c.add_argument("--max-hits", type=int, default=15)
    c.add_argument("--max-candidates", type=int, default=20)
    l = sub.add_parser("limits")
    l.add_argument("phases")
    l.add_argument("limits")
    l.add_argument("--repo", default=".")
    t = sub.add_parser("citations")
    t.add_argument("citations")
    t.add_argument("--repo", default=".")
    a = ap.parse_args()
    {"candidates": cmd_candidates, "limits": cmd_limits, "citations": cmd_citations}[a.cmd](a)


if __name__ == "__main__":
    main()
