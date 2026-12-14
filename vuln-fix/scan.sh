#!/usr/bin/env bash
# Read-only security scan of one project: dependency CVEs (osv-scanner) and
# secrets in the working tree + git history (gitleaks, redacted).
# Usage: scan.sh [project-dir] [out-dir]
# Prints a compact summary; full JSON lands in out-dir.
set -uo pipefail

proj=$(cd "${1:-.}" && pwd)
out=${2:-$(mktemp -d)}
mkdir -p "$out"
here=$(cd "$(dirname "$0")" && pwd)

echo "project: $proj"
echo "raw output: $out"

# --- dependencies -----------------------------------------------------------
cfg=()
[ -f "$proj/osv-scanner.toml" ] && cfg=(--config "$proj/osv-scanner.toml")
osv-scanner scan source -r ${cfg[@]+"${cfg[@]}"} --format json "$proj" >"$out/osv.json" 2>"$out/osv.err"
rc=$?
if [ $rc -gt 1 ]; then
  echo "osv-scanner failed (exit $rc):"; tail -5 "$out/osv.err"
else
  python3 -I "$here/summarize_osv.py" "$out/osv.json" "$proj"
fi

# --- secrets ----------------------------------------------------------------
echo
echo "== secrets (values redacted) =="
gitleaks dir "$proj" --redact --no-banner --report-format json \
  --report-path "$out/secrets-tree.json" >/dev/null 2>&1
if git -C "$proj" rev-parse --git-dir >/dev/null 2>&1; then
  gitleaks git "$proj" --redact --no-banner --report-format json \
    --report-path "$out/secrets-history.json" >/dev/null 2>&1
fi
python3 -I "$here/summarize_secrets.py" "$proj" "$out"
