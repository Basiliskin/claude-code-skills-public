#!/usr/bin/env python3
"""Render role-skill templates into a repo: preview by default, write with --write."""
import argparse, difflib, json, re, sys
from pathlib import Path

ASSETS = Path(__file__).resolve().parent.parent / "assets" / "templates"
CHAIN = ["product", "architect", "designer", "developer", "qa", "marketer"]
ROLES = set(CHAIN) | {"interview"}
PROMPTS = {
    "architect": "design the structure, interfaces and vertical slices for docs/requirements.md",
    "designer": "build 2 clickable HTML prototypes per docs/requirements.md and docs/architecture.md",
    "developer": "S0",
    "qa": "verify the full build against docs/requirements.md and audit it against the project rules",
    "marketer": "create product facts, positioning and a launch plan",
}
REQUIRED_FIELDS = ["Summary", "Brief", "Test", "Run", "Audience", "Goal"]
FIXTURE_TERMS = re.compile(r"dice|roeto|\bbust\b|nestjs|winning score", re.I)


def handoff(role, roles):
    if role not in CHAIN:
        return ""
    later = [r for r in CHAIN[CHAIN.index(role) + 1 :] if r in roles]
    if not later:
        return "✅ End of the chain. Report what is ready and what remains."
    return f"➡️ Next step: `/{later[0]}`\nSuggested prompt: `/{later[0]} {PROMPTS[later[0]]}`"


def render(role, name, summary, roles):
    text = (ASSETS / role / "SKILL.md").read_text()
    return (text.replace("{{PROJECT_NAME}}", name)
                .replace("{{PROJECT_SUMMARY}}", summary)
                .replace("{{HANDOFF}}", handoff(role, roles)))


def planned(args, roles):
    files = {".claude/skills/_shared/PROTOCOL.md":
             (ASSETS / "_shared/PROTOCOL.md").read_text().replace("{{PROJECT_NAME}}", args.name)}
    for role in roles:
        files[f".claude/skills/{role}/SKILL.md"] = render(role, args.name, args.summary, roles)
    return files


def field(profile, key):
    m = re.search(rf"^- {re.escape(key)}:[ \t]*(.*)$", profile, re.M)
    return m.group(1).strip() if m else None


def validate(repo, roles):
    errors, warnings = [], []
    profile_path = repo / ".claude/project-profile.md"
    if not profile_path.exists():
        return [f"missing {profile_path}"], warnings
    profile = profile_path.read_text()
    for key in REQUIRED_FIELDS:
        value = field(profile, key)
        if not value:
            errors.append(f"profile field '{key}' is empty (use 'unknown' for a gap)")
        elif value.lower() == "unknown":
            warnings.append(f"profile field '{key}' is unknown")
    brief = field(profile, "Brief")
    if brief and brief.lower() != "unknown" and not re.match(r"https?://", brief) and not (repo / brief).exists():
        errors.append(f"brief not found: {brief}")
    pkg = repo / "package.json"
    scripts = json.loads(pkg.read_text()).get("scripts", {}) if pkg.exists() else None
    for key in ["Install", "Run", "Test", "Lint", "Typecheck"]:
        value = field(profile, key) or ""
        for script in re.findall(r"npm run ([\w:.-]+)", value):
            if scripts is not None and script not in scripts:
                errors.append(f"profile {key}: npm script '{script}' is not defined")
    skills = repo / ".claude/skills"
    for role in roles:
        path = skills / role / "SKILL.md"
        if not path.exists():
            errors.append(f"missing {path}")
            continue
        text = path.read_text()
        if "{{" in text:
            errors.append(f"unfilled placeholder in {path}")
        for hit in set(m.lower() for m in FIXTURE_TERMS.findall(text)):
            warnings.append(f"{path} mentions '{hit}'; confirm it belongs to this project")
        for target in re.findall(r"Next step: `/([\w-]+)`", text):
            if target not in roles:
                errors.append(f"{path} hands off to /{target}, which was not generated")
    if not (skills / "_shared/PROTOCOL.md").exists():
        errors.append("missing _shared/PROTOCOL.md")
    return errors, warnings


def main():
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("--repo", required=True, type=Path)
    p.add_argument("--name", required=True)
    p.add_argument("--summary", default="")
    p.add_argument("--roles", required=True, help="comma-separated")
    p.add_argument("--write", action="store_true")
    p.add_argument("--overwrite", default="", help="comma-separated changed paths approved for replacement")
    p.add_argument("--check-only", action="store_true")
    args = p.parse_args()

    roles = [r.strip() for r in args.roles.split(",") if r.strip()]
    unknown = set(roles) - ROLES
    if unknown:
        sys.exit(f"unknown roles: {', '.join(sorted(unknown))}")
    repo = args.repo.resolve()
    if not repo.is_dir():
        sys.exit(f"not a directory: {repo}")

    if not args.check_only:
        approved = {x.strip() for x in args.overwrite.split(",") if x.strip()}
        for rel, content in planned(args, roles).items():
            dest = repo / rel
            old = dest.read_text() if dest.exists() else None
            status = "new" if old is None else "same" if old == content else "changed"
            action = ""
            if args.write and (status == "new" or (status == "changed" and rel in approved)):
                dest.parent.mkdir(parents=True, exist_ok=True)
                dest.write_text(content)
                action = " -> written"
            elif args.write and status == "changed":
                action = " -> kept (not approved)"
            print(f"{status:8}{rel}{action}")
            if status == "changed" and not args.write:
                sys.stdout.writelines(difflib.unified_diff(
                    old.splitlines(True), content.splitlines(True), f"current/{rel}", f"generated/{rel}"))
        if not args.write:
            print("\nPreview only: nothing written.")
            return

    errors, warnings = validate(repo, roles)
    for w in warnings:
        print(f"WARN  {w}")
    for e in errors:
        print(f"ERROR {e}")
    print(f"Validation: {len(errors)} error(s), {len(warnings)} warning(s)")
    sys.exit(1 if errors else 0)


if __name__ == "__main__":
    main()
