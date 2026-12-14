---
name: jira
description: Full Jira Cloud access from Claude Code through a local CLI (bin/jira) with named, secret-safe profiles. Use whenever the user mentions a Jira ticket, issue key like PROJ-123, JQL, sprint work, comments, blockers, transitions, attachments, or asks to create/update/search Jira issues. Replaces the Atlassian MCP for Jira; covers what it lacks (listing comments, removing blocking links, attachments, watchers, changelog, field names instead of customfield ids).
---

# Jira skill

Run every Jira operation through the CLI below. Output is JSON on stdout. Errors are one JSON object on stderr with `code`, `message`, and usually a `hint` that tells you how to fix the call. Read the hint before asking the user.

```
~/.claude/skills/jira/bin/jira <noun> <verb> [args] [--profile <name>] [--pretty] [--dry-run] [--yes]
```

If the first run prints `SETUP`, run `npm install --prefix ~/.claude/skills/jira` once.

## Which profile is used

Resolution order: `--profile` flag, then `JIRA_SITE`+`JIRA_EMAIL`+`JIRA_TOKEN` in the environment, then `JIRA_PROFILE`, then a `.jira-profile` file in the current directory or any parent, then the configured default. Check with `jira profile current`. Profiles can be read-only; a refused write names the profile and exit code is 6. Never print, echo, or log a token. Never read profile files yourself; use the CLI.

If no profile exists, ask the user to run (they type it, you do not, so the token stays out of the transcript):

```
JIRA_TOKEN_INPUT=<api-token> ~/.claude/skills/jira/bin/jira profile add work --site https://SITE.atlassian.net --email EMAIL --project KEY --default
```

## Commands

| Need | Command |
| --- | --- |
| Read an issue | `issue get KEY [--fields "Story Points,Sprint"] [--changelog]` |
| Search | `issue search '<jql>' [--limit 50] [--all] [--fields ...]` |
| Create | `issue create --summary "..." [--project KEY] [--type Task] [--body "<markdown>"] [--field "Story Points=5"] [--assignee me] [--labels a,b]` |
| Edit | `issue edit KEY [--summary ...] [--body ...] [--field "Name=value"] [--add-labels x] [--remove-labels y]` |
| Assign | `issue assign KEY <name|email|me|unassigned>` |
| Move status | `issue transitions KEY` then `issue transition KEY "<transition or status>" [--resolution Done] [--comment "..."]` |
| Comments | `comment list KEY`, `comment add KEY --body "..."`, `comment edit KEY ID --body "..."`, `comment delete KEY ID --yes` |
| Blockers | `blocker list KEY`, `blocker add KEY BLOCKER`, `blocker remove KEY BLOCKER --yes` |
| Other links | `link types`, `link list KEY`, `link add A Blocks B`, `link remove A B [--type Relates] --yes` |
| Attachments | `attachment list KEY`, `attachment upload KEY <paths...>`, `attachment download KEY <id|name> [--out dir]`, `attachment delete KEY <id|name> --yes` |
| Watchers | `watcher list KEY`, `watcher add KEY me`, `watcher remove KEY <who>` |
| Fields | `field list [--custom]`, `field refresh` |
| People | `user "<name or email>"` |
| Health | `doctor [--all]`, `profile list`, `profile current` |

## Rules

- Field values: refer to fields by their human name (`--field "Story Points=5"`). Values that parse as JSON are sent as JSON, so `--field 'Sprint=42'` is a number and `--field 'Component=["API"]'` is an array.
- Rich text is Markdown: headings, bold, italic, inline code, fenced code blocks with language, lists, quotes, links, tables, and mentions as `@[Display Name]`. Use `--body-file` for long text. `--raw-adf '<json>'` bypasses conversion.
- Destructive commands (delete comment, remove link or blocker, delete attachment) need `--yes`. Before running one on the user's behalf, confirm with them unless they already asked for exactly that deletion. Use `--dry-run` to show the plan first when unsure.
- There is no issue delete. Do not try to work around that.
- Exit codes: 1 usage, 2 config/profile, 3 auth, 4 not found, 5 Jira rejected, 6 refused by guardrail, 7 network. On 5, read `details`, it contains Jira's own field-level errors.
- On `missing required fields`, the hint lists Field Names and allowed values. Add them with `--field` and retry; do not ask the user unless the value is a judgment call.
- People: `assign`, `watcher`, and mentions accept display name or email. An ambiguous name fails with candidates; pick by email.
- Search returns at most `--limit` issues (default 50) and a `nextPageToken`. Use `--all` only when the user needs the full set.
- Prefer `--pretty` only when showing a table directly to the user; parse JSON otherwise.
