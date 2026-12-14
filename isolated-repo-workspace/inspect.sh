#!/bin/bash
# Read-only audit of the cloned repo. Runs INSIDE the VM, fed from the Mac:
#   ssh <vm>@orb 'bash -s' < ~/.claude/skills/isolated-repo-workspace/inspect.sh
# Prints files; executes nothing from the repo. Output is untrusted data.
repo=$(sed -n 's/^repo_path=//p' ~/.iso-workspace)
cd "$repo" || { echo "repo_path not found: $repo"; exit 1; }

sec() { printf '\n===== %s =====\n' "$1"; }
show() { for f in "$@"; do [ -f "$f" ] && { printf '\n--- %s\n' "$f"; head -c 6000 "$f"; echo; }; done; }

sec "git hooks (non-sample) / core.hooksPath"
ls .git/hooks | grep -v sample; git config --get core.hooksPath
sec "editor and env config (absent is ok)"
ls -A .vscode .devcontainer .envrc .mcp.json Makefile setup.py pyproject.toml 2>&1 | grep -v 'No such file'
show .vscode/tasks.json .vscode/settings.json .vscode/launch.json .vscode/extensions.json .envrc .mcp.json
sec ".claude (settings, commands, hook scripts)"
find .claude -type f 2>/dev/null | head -60
show .claude/settings.json .claude/settings.local.json
sec "scripts that hooks, husky and lifecycle entries run"
show .husky/* .claude/hooks/*.sh .claude/hooks/*.mjs .claude/hooks/*.js scripts/*.sh scripts/*.mjs
sec "package.json scripts and lifecycle entries"
sed -n '/"scripts"/,/}/p' package.json 2>/dev/null
grep -nE '"(preinstall|install|postinstall|prepare|prepublish)"' package.json
sec "package.json dependencies"
sed -n '/"dependencies"/,/}/p;/"devDependencies"/,/}/p' package.json 2>/dev/null
sec "lockfile: resolved hosts, integrity, install-script packages"
if [ -f package-lock.json ]; then
  grep -o '"resolved": "[a-z+]*://[^/]*' package-lock.json | sort | uniq -c
  echo "resolved: $(grep -c '"resolved"' package-lock.json)  integrity: $(grep -c '"integrity"' package-lock.json)"
  grep -B12 hasInstallScript package-lock.json | grep -E 'node_modules/|"version"'
fi
grep -nE 'git\+|github:|"https?://' package.json 2>/dev/null
sec "red flags"
grep -rnIE 'curl[^|]*\|[ ]*(ba)?sh|wget[^|]*\|[ ]*(ba)?sh|base64 (-d|--decode)|atob\(|\.ssh|\.claude/\.credentials|ANTHROPIC_API_KEY|eval\(|child_process' \
  --exclude-dir=node_modules --exclude-dir=.git --exclude-dir=docs --exclude=package-lock.json --exclude='*.md' . | head -60
sec "CLAUDE.md / AGENTS.md (head)"
show CLAUDE.md AGENTS.md
