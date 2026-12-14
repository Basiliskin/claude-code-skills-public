"""Summarize osv-scanner JSON per lockfile: one line per vulnerable package."""
import json
import re
import sys

VENDORED = re.compile(r"/(node_modules|vendor|third_party|upstream|\.venv|venv|site-packages)/")
WORKTREE = re.compile(r"/\.claude/worktrees/")


def vkey(s):
    return [(0, int(x), "") if x.isdigit() else (1, 0, x) for x in re.split(r"[.\-+]", s)]


def min_fix(vulns, name, installed):
    """Smallest version that fixes every vuln: per vuln the lowest fixed
    version above the installed one, then the max across vulns."""
    per_vuln = []
    for v in vulns:
        fixes = [e["fixed"] for a in v.get("affected", []) if a.get("package", {}).get("name") == name
                 for r in a.get("ranges", []) for e in r.get("events", []) if "fixed" in e]
        above = [f for f in fixes if vkey(f) > vkey(installed)]
        if not above:
            return "none"
        per_vuln.append(min(above, key=vkey))
    return max(per_vuln, key=vkey) if per_vuln else "none"


def main(path, proj):
    data = json.load(open(path))
    results = data.get("results", [])
    if not any(r.get("packages") for r in results):
        print("== dependencies: no known vulnerabilities ==")
        return
    print("== dependencies ==")
    print("sev = highest CVSS of the package's vulns; -> = lowest version fixing them all; "
          "[group?] = lockfile does not say dev vs prod (check package.json)")
    skipped = []
    for r in results:
        src = r["source"]["path"]
        rel = src[len(proj) + 1:] if src.startswith(proj) else src
        if WORKTREE.search("/" + rel):
            skipped.append(rel)
            continue
        tag = "  [VENDORED/THIRD-PARTY?]" if VENDORED.search("/" + rel) else ""
        pkgs = r.get("packages", [])
        if not pkgs:
            continue
        print(f"\n-- {rel} ({len(pkgs)} packages){tag}")
        rows = []
        for p in pkgs:
            pk = p["package"]
            sev = max([float(g["max_severity"]) for g in p.get("groups", []) if g.get("max_severity")] or [0])
            fix = min_fix(p.get("vulnerabilities", []), pk["name"], pk["version"])
            if "dependency_groups" in p:
                groups = ",".join(p["dependency_groups"]) or "prod"
            elif rel.endswith("package-lock.json"):
                groups = "prod"  # npm lockfiles mark dev deps; unmarked = prod
            else:
                groups = "group?"
            ids = [g["ids"][0] for g in p.get("groups", [])]
            rows.append((sev, pk["name"], pk["version"], fix, groups, ids))
        for sev, name, ver, fix, groups, ids in sorted(rows, reverse=True):
            more = f" +{len(ids) - 3}" if len(ids) > 3 else ""
            print(f"  {sev:4.1f}  {name}@{ver} -> {fix}  [{groups}]  {' '.join(ids[:3])}{more}")
    if skipped:
        print(f"\n(skipped {len(skipped)} lockfiles inside .claude/worktrees: copies of this repo)")


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
