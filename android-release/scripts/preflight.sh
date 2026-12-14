#!/usr/bin/env bash
# Preflight checks before an Android release. Run from the repo root.
# Exits non-zero if any blocking check fails.
set -uo pipefail

MIN_TARGET_SDK="${MIN_TARGET_SDK:-36}"   # Play requirement as of Aug 31 2026 — update yearly
fail=0
ok()   { echo "  ✓ $*"; }
warn() { echo "  ! $*"; }
bad()  { echo "  ✗ $*"; fail=1; }

echo "== Android release preflight =="

# 1. Git state
if git rev-parse --git-dir >/dev/null 2>&1; then
  if [ -n "$(git status --porcelain)" ]; then bad "Working tree has uncommitted changes"; else ok "Working tree clean"; fi
  branch=$(git rev-parse --abbrev-ref HEAD)
  case "$branch" in main|master|release/*|hotfix/*) ok "On branch $branch" ;; *) warn "On branch '$branch' (not main/release/hotfix)";; esac
else
  warn "Not a git repository"
fi

# 2. Build file
gradle_file=""
for f in app/build.gradle.kts app/build.gradle; do [ -f "$f" ] && gradle_file="$f" && break; done
if [ -z "$gradle_file" ]; then bad "No app/build.gradle(.kts) found — run from the Android project root"; exit 1; fi
ok "Build file: $gradle_file"

# 3. targetSdk
target=$(grep -Eo 'targetSdk(Version)?[[:space:]]*=?[[:space:]]*[0-9]+' "$gradle_file" | grep -Eo '[0-9]+$' | head -1)
if [ -z "$target" ] && [ -f gradle/libs.versions.toml ]; then
  target=$(grep -Ei '^(targetSdk|target-sdk|targetSdkVersion)[[:space:]]*=' gradle/libs.versions.toml | grep -Eo '[0-9]+' | head -1)
fi
if [ -z "$target" ]; then warn "Could not read targetSdk — check manually (min $MIN_TARGET_SDK)"
elif [ "$target" -lt "$MIN_TARGET_SDK" ]; then bad "targetSdk $target < required $MIN_TARGET_SDK (Play will reject the upload)"
else ok "targetSdk $target"; fi

# 4. Signing secrets present and ignored
if [ -f keystore.properties ] || [ -n "${ANDROID_KEYSTORE_PASSWORD:-}" ]; then ok "Signing config source found"; else bad "No keystore.properties and no ANDROID_KEYSTORE_* env vars"; fi
for f in keystore.properties play-service-account.json; do
  if [ -f "$f" ] && git rev-parse --git-dir >/dev/null 2>&1 && ! git check-ignore -q "$f"; then bad "$f exists but is NOT gitignored"; fi
done
if git rev-parse --git-dir >/dev/null 2>&1; then
  tracked=$(git ls-files | grep -Ei '\.(jks|keystore)$|keystore\.properties|service-account.*\.json' || true)
  [ -n "$tracked" ] && bad "Secrets tracked in git: $tracked"
fi

# 5. Play credentials
json="${SUPPLY_JSON_KEY:-play-service-account.json}"
if [ -f "$json" ] || [ -n "${SUPPLY_JSON_KEY_DATA:-}" ]; then ok "Play service account available"; else warn "No Play service account JSON ($json) — upload step will fail"; fi

# 6. fastlane
if [ -f fastlane/Fastfile ]; then ok "fastlane configured"; else warn "No fastlane/Fastfile — see reference/setup.md"; fi

echo
if [ "$fail" -ne 0 ]; then echo "Preflight FAILED"; exit 1; fi
echo "Preflight passed"
