---
name: vuln-fix
description: Scan one project for vulnerable dependencies (osv-scanner) and leaked secrets (gitleaks), triage what matters, then fix the picked items and rescan. Use when the user asks to fix CVEs, vulnerabilities, osv-scanner or trivy findings, npm/pnpm audit results, or leaked tokens/.env files in a project.
---

# Vuln fix — one project at a time

Scan, triage, ask, fix, rescan. The project is the current directory unless the user names one. Nothing gets changed until the user picks it.

## 1. Scan

Run `bash ~/.claude/skills/vuln-fix/scan.sh <project-dir> <scratchpad>/vuln-<name>` (timeout 600000). It is read-only. It prints one line per vulnerable package (CVSS, installed → lowest fixing version, dev/prod, advisory IDs) and a secrets section (file, rule, tracked or not, history commits, whether they were pushed). Values are always redacted. Keep them that way: never print a secret's value, even when confirming one.

The full JSON is in the out-dir (`osv.json`, `secrets-tree.json`, `secrets-history.json`) if you need details for an advisory.

Done when you have the summary and know the package manager of each lockfile.

## 2. Triage

Sort every finding into one of these tiers. Each one needs a reason drawn from this project, not just its severity score:

**Secrets**
- **Leaked**: the secret is in git history and the repo has a remote, or the repo is public. It needs rotating, whatever happens locally.
- **Exposed locally**: the secret is tracked or committed but never pushed. Untrack it now; rotate it if the repo might ever be pushed.
- **False positive**: content hashes (`file-hashes.json`), lockfile integrity strings, test fixtures, example keys, browser-profile prefs, `.tmp*` dirs. Open the line to confirm, without echoing the value. Then suggest a `.gitleaksignore` entry (the fingerprint from the JSON) or a `.gitignore` entry for tmp dirs.

**Dependencies**
- **Fix now**: a prod dependency with a fix available, especially when the advisory touches code the project actually uses. Express/HTTP parsers, upload handlers, auth or URL parsing in a server count as used.
- **Fix cheap**: a dev dependency, or a patch/minor bump within the same major. Batch these, since they're low risk.
- **Needs a major bump**: the fix version is a new major (`10.x -> 11.x`). List it with the breaking risk; it's the user's call.
- **No fix / not reachable**: `-> none`, or a vuln in a code path the project provably never hits. Record it in `osv-scanner.toml` with a reason and an `ignoreUntil` date of at most 90 days:
  ```toml
  [[IgnoredVulns]]
  id = "GHSA-xxxx-xxxx-xxxx"
  ignoreUntil = 2027-03-01
  reason = "dev-only, used by the test runner; no fix upstream"
  ```
- **Not ours**: lockfiles tagged `[VENDORED/THIRD-PARTY?]`, or cloned upstream code. Fix those by pulling upstream or deleting the clone, not by editing the lockfile.

`[group?]` means the lockfile does not record dev vs prod. Check `package.json` (`dependencies` vs `devDependencies`) or `pnpm why <pkg>` before tiering.

Done when every finding has a tier.

## 3. Report and ask

Show the user the tiers: one line per item, plus the exact command or action. Lead with Leaked secrets. For each one, name the provider dashboard where it gets revoked (GitHub → Settings → Developer settings → Tokens; huggingface.co/settings/tokens; platform.openai.com/api-keys; the cloud console for cloud keys). Rotation is the real fix for a leaked secret, and only the user can do it.

Ask which items to fix, using AskUserQuestion with multiSelect. Fix only what they pick.

## 4. Fix

**Secrets**, for the files picked:
1. `git rm --cached <file>`, add it to `.gitignore`, and create a `.env.example` with the keys but empty values if none exists.
2. Remove secrets from tracked docs and code. Replace them with `process.env.X` or a placeholder.
3. Rewrite history only if the user asks for it: `git filter-repo --path <file> --invert-paths`, then a force push. Warn that this rewrites shared history, and that a rotated key makes it optional.

**Dependencies**: prefer the package manager's own tools over hand-editing lockfiles:
- pnpm: `pnpm update <pkg>@<fixver>`. For a transitive dependency, add `pnpm.overrides` in package.json (`"<pkg>": "^<fixver>"`) and run `pnpm install`.
- npm: `npm audit fix`, or `npm install <pkg>@<fixver>`. For a transitive dependency, add `"overrides"` in package.json and run `npm install`.
- Any npm-style lockfile: `osv-scanner fix -M package.json -L package-lock.json --strategy=in-place --upgrade-config=minor` previews minimal bumps.
- Python: bump it in `requirements*.txt` / `pyproject.toml`, then `uv lock --upgrade-package <pkg>` or `pip-compile -P <pkg>`.
- Cargo: `cargo update -p <crate> --precise <ver>`.
- Go: `go get <mod>@<ver> && go mod tidy`.

After each lockfile, run the project's own checks: build, typecheck, tests, whatever `package.json` scripts / `Makefile` / CI config define. A bump that breaks the build gets reverted and moved to **Needs a major bump** with the error, not forced through.

Done when every picked item is applied or reverted with a reason.

## 5. Rescan

Rerun step 1 into a fresh out-dir. Report before → after counts per tier, anything still open, and the secrets the user still has to rotate. Leave committing to the user, unless they asked for a commit.
