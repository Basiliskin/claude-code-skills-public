---
name: disk-cleanup
description: Find what is using disk space on this Mac, explain recent growth, then ask which items to delete and clean only those. Use when the user asks to free disk space, what can be deleted, or why the disk filled up.
---

# Disk cleanup

Survey first, ask second, delete third. Nothing is deleted until the user has picked it.

## 1. Survey

Run `bash ~/.claude/skills/disk-cleanup/scan.sh [days]` (timeout 600000; it takes a few minutes). `days` is the growth window, default 7; use the user's window if they named one ("in the last month" → 30). It is read-only.

Drill into any folder over ~5 GB the script does not already explain (`du -sh <dir>/* | sort -rh | head`) until you can name what it is: a model, an emulator disk, a build, a cache, user data.

Done when every item over 1 GB in the output has a name and a known owner.

## 2. Report

Answer "why did it grow" from the growth sections: name the project or tool behind each big chunk and what action produced it (a build, a model download, an emulator run, an update that keeps old copies).

Then list candidates in three tiers, each with size and the exact command:

- **Cache**: regenerates by itself (Gradle/npm/uv/pnpm caches, `~/Library/Caches`, Xcode DerivedData, old Claude Code versions, Trash).
- **Rebuildable**: comes back with a reinstall, rebuild or re-download (node_modules, Flutter/Gradle build output via `flutter clean`, Docker images and build cache, emulator data, Claude `vm_bundles`).
- **User's call**: data only the user can judge (downloaded models, Downloads, Docker volumes, media, whole projects, conda envs).

Prefer a tool's own cleanup command over `rm` (`pnpm store prune`, `npm cache clean --force`, `uv cache clean`, `docker system prune`, `flutter clean`, `huggingface-cli delete-cache`, `conda clean --all`, `xcrun simctl delete unavailable`, `git worktree remove`).

## 3. Ask

Use AskUserQuestion with `multiSelect: true`. One question per tier (max 4 options each, so group small items: "Package manager caches (npm, uv, pnpm) — 15 GB"). Put the size in each label. Leave "User's call" items unchecked by default by listing them without "(Recommended)"; mark the Cache option "(Recommended)".

If the user picks nothing, stop.

## 4. Clean

Before each deletion, check the target still exists and is what the survey said. Then:

- Stop the owning tool first when it holds the files open: Android emulator, Docker/OrbStack (for prune it must be *running*), Gradle daemons (`gradle --stop` or `pkill -f GradleDaemon`).
- For git worktrees, check `git -C <wt> status --porcelain` is empty; if it has changes, skip it and tell the user.
- For old Claude Code versions, keep the one `claude --version` reports and the newest VS Code extension.
- Run only the picked items. Run each command separately so one failure does not hide the others.

Hard guardrail: run `rm -rf` only on a full absolute path the user picked in step 3, never on a path built from an empty or unset variable, and never on `~`, `~/Library`, `~/workspace` or a project root.

## 5. Confirm

Re-run `df -h /System/Volumes/Data` and report: free space before → after, GB freed per item, anything skipped or failed and why. Mention which items will grow back on their own (emulator, Gradle, Flutter builds), so the user knows to repeat this.
