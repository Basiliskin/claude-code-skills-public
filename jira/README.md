# jira skill

A Jira Cloud CLI built for Claude Code, with named profiles that keep API tokens out of the shell, the transcript, and this repository.

- `bin/jira <noun> <verb>`: issues, search, create, edit, assign, transitions, comments, links and blockers, attachments, watchers, changelog, field names.
- Profiles live in `~/.config/jira-skill/profiles/<name>.env` (mode 600). Several sites or accounts coexist; one can be marked read-only.
- Guardrails: read-only profiles refuse writes, destructive commands need `--yes`, every write supports `--dry-run`, there is no issue delete.
- Output is JSON for Claude; `--pretty` prints tables for humans.

See [SKILL.md](./SKILL.md) for the command surface, [GLOSSARY.md](./GLOSSARY.md) for the vocabulary, and [docs/adr](./docs/adr) for why this is a CLI rather than an MCP server.

## Setup

Requirements: Node 20+.

```bash
npm install --prefix ~/.claude/skills/jira
```

Create an API token at <https://id.atlassian.com/manage-profile/security/api-tokens>, then:

```bash
JIRA_TOKEN_INPUT='<token>' ~/.claude/skills/jira/bin/jira profile add work \
  --site https://your-site.atlassian.net --email you@company.com \
  --project PROJ --type Task --default

~/.claude/skills/jira/bin/jira doctor --all
```

Add more profiles for other sites or accounts. Mark one read-only with `--read-only`. Mark a throwaway sandbox with `--test` so the live test suite is allowed to touch it.

Optional conveniences:

- `alias jira=~/.claude/skills/jira/bin/jira`
- A `.jira-profile` file containing a profile name in a repo root selects that profile whenever you work there.
- `JIRA_PROFILE=<name>` selects a profile for a shell.
- Vault users: export `JIRA_SITE`, `JIRA_EMAIL`, `JIRA_TOKEN` (for example via `direnv` or `op run`) and no profile file is needed. `JIRA_READ_ONLY=1` is honored.

## Profile file format

```
JIRA_SITE=https://your-site.atlassian.net
JIRA_EMAIL=you@company.com
JIRA_TOKEN=...
JIRA_LABEL=Work
JIRA_DEFAULT_PROJECT=PROJ
JIRA_DEFAULT_ISSUE_TYPE=Task
JIRA_READ_ONLY=1
JIRA_TEST=1
```

Config dir override: `JIRA_SKILL_CONFIG_DIR`.

## Development

```bash
npm test                    # typecheck + lint (layer rules) + unit tests
JIRA_TEST_PROFILE=sandbox JIRA_TEST_PROJECT=SBX npm run test:live
```

Layout follows two bounded contexts, each with domain / application / infrastructure, plus a thin CLI:

```
src/
  access/      Site, Profile, resolution order, credential check
  tracking/    Issue, Comment, Link, Attachment, Transition, Field Name, Rich Text
  cli/         commander wiring, output, composition root (runtime.ts)
  shared/      error codes, redaction, text helpers
```

Dependency direction is enforced by ESLint: `cli -> infrastructure -> application -> domain`, and the two contexts never import each other.

## Not in this version

Confluence, Jira Data Center, worklogs, sprints and boards, the Flagged field, issue deletion, Keychain storage.
