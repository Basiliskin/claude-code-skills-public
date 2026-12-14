#!/bin/bash
# Read-only disk survey for the disk-cleanup skill. Deletes nothing.
# Usage: scan.sh [days]   (days = growth window, default 7)
DAYS="${1:-7}"
cd "$HOME" || exit 1

size() { du -sh "$@" 2>/dev/null | sort -rh; }

echo "== Free space"
df -h /System/Volumes/Data 2>/dev/null | tail -1

echo; echo "== Home, top 25"
size -- * .[!.]* | head -25

echo; echo "== Growth: files >1MB written in the last $DAYS days, by folder"
find . -xdev -type f -mtime "-$DAYS" -size +1M -print0 2>/dev/null \
  | xargs -0 stat -f '%z %N' 2>/dev/null \
  | awk '{sz=$1; $1=""; p=substr($0,4); split(p,a,"/"); k=a[1]"/"a[2]"/"a[3]; s[k]+=sz; t+=sz}
         END{for(k in s) if (s[k]>2e8) printf "%6.1f GB  %s\n", s[k]/1e9, k; printf "%6.1f GB  TOTAL\n", t/1e9}' \
  | sort -rn | head -25

echo; echo "== Biggest single files written in the last $DAYS days"
find . -xdev -type f -mtime "-$DAYS" -size +500M -exec stat -f '%z %Sm %N' -t '%b %d' {} + 2>/dev/null \
  | sort -rn | head -15 | awk '{printf "%6.1f GB  %s %s  ", $1/1e9, $2, $3; $1=$2=$3=""; print substr($0,4)}'

echo; echo "== Known caches and tool data (only those present)"
size .gradle/caches .gradle/wrapper Library/Caches Library/pnpm .npm .cache/uv .cache/pip \
  .cache/huggingface .cache/cargo-target .cargo/registry .dartServer .pub-cache \
  Library/Developer/Xcode/DerivedData Library/Developer/Xcode/Archives \
  Library/Developer/CoreSimulator .android/avd Library/Android/sdk/system-images \
  .local/share/claude/versions .vscode/extensions "Library/Application Support/Claude/vm_bundles" \
  .Trash Downloads miniconda3/pkgs

echo; echo "== Old Claude Code versions (newest kept)"
ls -t .local/share/claude/versions 2>/dev/null | tail -n +2 | sed 's/^/  old: /'
ls -d .vscode/extensions/anthropic.claude-code-* 2>/dev/null | sort -V | sed '$d' | sed 's/^/  old ext: /'

echo; echo "== Build output in ~/workspace (node_modules, Flutter/Gradle build, Rust target)"
BUILDS=$(find workspace \( -name node_modules -o -name target -o -path '*/build/app' -o -name .dart_tool \) -type d -prune 2>/dev/null \
  | tr '\n' '\0' | xargs -0 du -sk 2>/dev/null | sort -rn)
echo "$BUILDS" | head -20 | awk '{printf "%6.1f GB  %s\n", $1/1048576, $2}'
echo "$BUILDS" | awk '{s+=$1; n++} END{printf "TOTAL %.1f GB in %d folders\n", s/1048576, n}'

echo; echo "== Docker"
if command -v docker >/dev/null && docker info >/dev/null 2>&1; then docker system df; else echo "  not running"; fi

echo; echo "== Outside home"
size /Applications /opt/homebrew /Library 2>/dev/null
echo "Local Time Machine snapshots:"; tmutil listlocalsnapshots / 2>/dev/null | tail -n +2
sysctl -n vm.swapusage
