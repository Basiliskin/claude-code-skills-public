"""Summarize gitleaks reports and git hygiene of env files. Never prints secret values."""
import json
import os
import subprocess
import sys


def load(path):
    try:
        return json.load(open(path)) or []
    except (OSError, ValueError):
        return []


def git(proj, *args):
    r = subprocess.run(["git", "-C", proj, *args], capture_output=True, text=True)
    return r.returncode, r.stdout.strip()


def main(proj, out):
    tree = [x for x in load(os.path.join(out, "secrets-tree.json")) if "/.claude/worktrees/" not in x["File"]]
    hist = load(os.path.join(out, "secrets-history.json"))
    is_git = git(proj, "rev-parse", "--git-dir")[0] == 0

    if tree:
        print("working tree:")
        for f in sorted({(x["File"], x["RuleID"]) for x in tree}):
            path = f[0][len(proj) + 1:] if f[0].startswith(proj) else f[0]
            tracked = ""
            if is_git:
                tracked = " TRACKED" if git(proj, "ls-files", "--error-unmatch", path)[0] == 0 else " untracked"
            print(f"  {path}  {f[1]}{tracked}")
    else:
        print("working tree: none found")

    if is_git:
        if hist:
            print("git history:")
            seen = {}
            for x in hist:
                seen.setdefault((x["File"], x["RuleID"]), []).append(x["Commit"][:8])
            for (f, rule), commits in sorted(seen.items()):
                print(f"  {f}  {rule}  commits: {' '.join(sorted(set(commits))[:5])}")
        else:
            print("git history: none found")

        rc, remotes = git(proj, "remote", "-v")
        names = sorted({line.split()[1] for line in remotes.splitlines()}) if remotes else []
        print("remotes:", " ".join(n.split("@")[-1] for n in names) or "none")
        if hist and names:
            pushed = [c for x in hist
                      if git(proj, "branch", "-r", "--contains", x["Commit"])[1]
                      for c in [x["Commit"][:8]]]
            total = len({x["Commit"] for x in hist})
            print(f"leaked commits already pushed to a remote: {len(set(pushed))} of {total}")

        _, files = git(proj, "ls-files")
        envs = [f for f in files.splitlines()
                if os.path.basename(f).startswith(".env") and not f.endswith((".example", ".sample", ".template"))]
        if envs:
            print("tracked env files (should be untracked + gitignored):", " ".join(envs))


if __name__ == "__main__":
    main(sys.argv[1], sys.argv[2])
