---
name: project-skills
description: Generate a tailored team of role skills for the current repository (/product, /architect, /designer, /developer, /qa, /marketer and optionally /interview), plus a shared protocol and a project profile. It inspects the repo, asks only what it cannot detect, previews changes, and never overwrites existing skills without approval. Use whenever the user wants to set up, bootstrap, regenerate or update per-project skills, a product-to-QA workflow, or a role-based agent team for a project, even if they don't say "generator". Not for writing one standalone skill (use skill-creator).
---

# Project Skills

Create role skills in the target repo's `.claude/skills/`. Run from inside that repo; resolve its root from the working directory, never from this skill's install location.

Project facts live in one file, `.claude/project-profile.md`, and generated skills read it at run time. That way a changed stack or test command needs one edit, not a regeneration. Do not copy project facts into the templates.

## 1. Inspect

Read what exists: README, manifests (`package.json`, `pyproject.toml`, `go.mod`, ...), CI config, top-level folders, `docs/`, `CLAUDE.md`/`AGENTS.md`, glossary, ADRs, any brief or requirements file, and `.claude/skills/` plus any existing profile. Record the real test, lint, typecheck and run commands. Never list a command you did not find; mark it `unknown`.

If a profile already exists, treat this as a regeneration: reuse it and ask only what changed.

## 2. Ask only what the repo can't answer

Ask in one round, pre-filling what you detected:

- What is the product, who is it for, and where is the brief or source of requirements?
- What is the deliverable, what is out of scope, and is there a time budget?
- Which technical decisions and architecture rules are fixed?
- Marketing: audience, goal, production URL, open-source status, preferred channels.
- Should `/interview` be included? Only if they will be questioned on this project.

Choose the roles from the answers. Default to `product, architect, developer, qa, marketer`. Add `designer` when the project has a UI. Drop `marketer` only if the user declines it, for example for an internal tool. State the selection and why; it is a default the user can change, not another question.

## 3. Write the profile

Copy `assets/project-profile.template.md` to `.claude/project-profile.md` and fill it in. If one exists, edit it in place and keep the user's content. Write `unknown` for gaps: an honest gap gets resolved later, while an invented fact gets built on.

## 4. Preview, then install

```bash
python3 <this-skill>/scripts/generate.py --repo <root> --name "<project>" --summary "<one line>" --roles product,architect,...
```

This writes nothing. It reports each file as `new`, `same` or `changed`, with a diff for changed ones. Show the user every diff: a changed file may hold hand edits they want to keep. Then:

```bash
python3 <this-skill>/scripts/generate.py ... --write --overwrite "<approved paths, comma-separated>"
```

New files are written; changed files are written only if listed. A declined file stays as is, so tell the user that its hand-off may no longer match the chain.

## 5. Validate and report

`--write` validates automatically. Fix every `ERROR` and re-run with `--check-only`. It checks for unfilled placeholders, leftover fixture terms, missing profile fields, a missing brief, undefined npm scripts, and hand-offs pointing at roles that were not generated.

Then read the generated skills once for what a script can't catch: does each one make sense for this project? Report the roles generated and skipped, files left unchanged, profile fields still `unknown`, and the first command to run.
