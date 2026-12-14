#!/usr/bin/env python3
"""Project-memory compaction (conventions.md § S1 passes 1-5), done without the orchestrator
reading the files.

    memory.py compact <project dir> [--dry-run]

<project dir> is docs/roadmaps/<project-slug>/. Rewrites state.md, discoveries.md, blockers.md and
decisions.md in place (unless --dry-run) and prints exactly one line:

    memory: <t> truncated, <l> marked landed, <d> deduped, <a> archived, <KB> live

or `memory clean (<KB> live)`. Nothing is deleted: archived lines go to archive/. decisions.md is
truncated and deduped but never archived (binding decisions stay live; COMPRESS follows the same rule).

Exit codes: 0 ok, 2 not a project directory.
"""
import argparse
import os
import re
import sys

FILES = ("state.md", "discoveries.md", "blockers.md", "decisions.md")
CAP = 240
ARCHIVE_OVER = 400
KEEP_HORIZONS = 4
HORIZON = re.compile(r"\|\s*horizon\s+(\d+)\s*\|")
POINTER = re.compile(r" — see horizon-\d+ roadmap\.md$")
LANDED = "- [landed] "


def horizon_of(line):
    m = HORIZON.search(line)
    return int(m.group(1)) if m else None


def truncate(line):
    if len(line) <= CAP or POINTER.search(line):
        return line, False
    h = horizon_of(line)
    pointer = f" — see horizon-{h:02d} roadmap.md" if h is not None else ""
    room = CAP - len(pointer)
    cut = line[:room]
    space = cut.rfind(" ")
    if space > room // 2:
        cut = cut[:space]
    return cut.rstrip(" ,;:—-") + pointer, True


def dedupe_key(line):
    body = line[len(LANDED):] if line.startswith(LANDED) else line[2:]
    parts = body.split("|", 1)
    return parts[1].strip() if len(parts) == 2 else body.strip()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("command", choices=["compact"])
    ap.add_argument("project_dir")
    ap.add_argument("--dry-run", action="store_true")
    a = ap.parse_args()

    d = a.project_dir
    if not os.path.isfile(os.path.join(d, "vision.md")):
        print(f"STOP (2): {d} has no vision.md — not a project directory")
        sys.exit(2)

    text = {}
    for name in FILES:
        p = os.path.join(d, name)
        text[name] = open(p).read().splitlines() if os.path.isfile(p) else None

    completed = set()
    for line in text["state.md"] or []:
        if re.search(r"\|\s*completed\s*(\||$)", line):
            h = horizon_of(line)
            if h is not None:
                completed.add(h)

    counts = {"t": 0, "l": 0, "d": 0, "a": 0}
    archives = {}
    for name, lines in text.items():
        if lines is None:
            continue
        out, seen = [], set()
        for line in lines:
            if not line.startswith("- "):
                out.append(line)
                continue
            if (name == "discoveries.md" and not line.startswith(LANDED)
                    and horizon_of(line) in completed):
                line = LANDED + line[2:]
                counts["l"] += 1
            line, cut = truncate(line)  # after the marker, so the marker counts toward the cap
            counts["t"] += cut
            key = dedupe_key(line)
            if key in seen:
                counts["d"] += 1
                continue
            seen.add(key)
            out.append(line)

        if name != "decisions.md" and len(out) > ARCHIVE_OVER:
            hs = [horizon_of(l) for l in out if l.startswith("- ") and horizon_of(l) is not None]
            if hs:
                cutoff = max(hs) - KEEP_HORIZONS  # archive horizons <= cutoff
                old = [l for l in out if l.startswith("- ") and (horizon_of(l) or cutoff + 1) <= cutoff]
                if old:
                    stem = name[:-3]
                    arch = f"archive/{stem}-through-horizon-{cutoff:02d}.md"
                    archives[arch] = archives.get(arch, []) + old
                    keep = [l for l in out if l not in set(old)]
                    head = [l for l in keep if not l.startswith("- ")]
                    body = [l for l in keep if l.startswith("- ")]
                    note = f"(older entries archived in {arch} — not read by planning or execution)"
                    if note not in head:
                        head.insert(1 if head else 0, note)
                    out = head + body
                    counts["a"] += len(old)
        text[name] = out

    live = 0
    for name, lines in text.items():
        if lines is None:
            continue
        body = "\n".join(lines) + "\n"
        live += len(body.encode())
        if not a.dry_run:
            open(os.path.join(d, name), "w").write(body)
    if not a.dry_run and archives:
        os.makedirs(os.path.join(d, "archive"), exist_ok=True)
        for arch, lines in archives.items():
            with open(os.path.join(d, arch), "a") as f:
                f.write("\n".join(lines) + "\n")

    kb = f"{live / 1024:.0f}KB live"
    if not any(counts.values()):
        print(f"memory clean ({kb})")
    else:
        print(f"memory: {counts['t']} truncated, {counts['l']} marked landed, "
              f"{counts['d']} deduped, {counts['a']} archived, {kb}"
              + (" (dry run — nothing written)" if a.dry_run else ""))


if __name__ == "__main__":
    main()
