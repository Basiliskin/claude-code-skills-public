#!/usr/bin/env python3
"""Bump versionCode (+1) and versionName (semver) for an Android app.

Usage: python3 bump_version.py [patch|minor|major] [--code-only] [--dry-run]

Looks for the values, in order, in:
  gradle.properties          (VERSION_CODE= / VERSION_NAME=)
  app/build.gradle.kts       (versionCode = 1 / versionName = "1.0.0")
  app/build.gradle           (versionCode 1 / versionName "1.0.0")
Prints the old and new values. Exits non-zero if nothing could be updated.
"""
import argparse
import pathlib
import re
import sys

CANDIDATES = [
    ("gradle.properties",
     re.compile(r"^(VERSION_CODE\s*=\s*)(\d+)", re.M),
     re.compile(r"^(VERSION_NAME\s*=\s*)([^\s#]+)", re.M)),
    ("app/build.gradle.kts",
     re.compile(r"(versionCode\s*=\s*)(\d+)"),
     re.compile(r'(versionName\s*=\s*")([^"]+)(")')),
    ("app/build.gradle",
     re.compile(r"(versionCode\s+)(\d+)"),
     re.compile(r'(versionName\s+["\'])([^"\']+)(["\'])')),
]


def bump_name(name: str, part: str) -> str:
    m = re.match(r"^(\d+)(?:\.(\d+))?(?:\.(\d+))?(.*)$", name)
    if not m:
        sys.exit(f"versionName '{name}' is not semver-like; update it manually")
    major, minor, patch = (int(x or 0) for x in m.groups()[:3])
    if part == "major":
        major, minor, patch = major + 1, 0, 0
    elif part == "minor":
        minor, patch = minor + 1, 0
    else:
        patch += 1
    return f"{major}.{minor}.{patch}"  # drops pre-release suffixes deliberately


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("part", nargs="?", default="patch", choices=["patch", "minor", "major"])
    ap.add_argument("--code-only", action="store_true", help="only bump versionCode")
    ap.add_argument("--dry-run", action="store_true")
    args = ap.parse_args()

    for path, code_re, name_re in CANDIDATES:
        p = pathlib.Path(path)
        if not p.exists():
            continue
        text = p.read_text()
        cm = code_re.search(text)
        if not cm:
            continue
        old_code = int(cm.group(2))
        new_code = old_code + 1
        text = code_re.sub(lambda m: f"{m.group(1)}{new_code}", text, count=1)

        nm = name_re.search(text)
        old_name = new_name = nm.group(2) if nm else None
        if nm and not args.code_only:
            new_name = bump_name(old_name, args.part)
            text = name_re.sub(
                lambda m: m.group(1) + new_name + (m.group(3) if m.lastindex and m.lastindex >= 3 else ""),
                text, count=1)

        if not args.dry_run:
            p.write_text(text)
        print(f"file: {path}")
        print(f"versionCode: {old_code} -> {new_code}")
        print(f"versionName: {old_name} -> {new_name}")
        if args.dry_run:
            print("(dry run, nothing written)")
        return

    sys.exit("No versionCode found in gradle.properties or app/build.gradle(.kts). "
             "If the version comes from a version catalog or CI, update it there.")


if __name__ == "__main__":
    main()
