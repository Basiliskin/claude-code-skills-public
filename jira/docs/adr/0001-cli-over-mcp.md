# 0001 — A Bash-invoked CLI instead of a local MCP server

Date: 2026-10-13
Status: accepted

## Context

Claude Code needs full Jira access: everything the hosted Atlassian MCP offers plus the
gaps it has (listing comments, removing blocking links, attachments, and several more).
Credentials must stay out of the shell environment and out of this public repository, and
several separated Jira setups (sites and accounts) must coexist on one machine.

Three shapes were considered:

1. A SKILL.md plus a TypeScript CLI that Claude runs through Bash.
2. A SKILL.md teaching Claude to call the Jira REST API with curl.
3. A locally written MCP server replacing the hosted Atlassian MCP.

## Decision

Shape 1. The skill is a TypeScript CLI (`bin/jira <noun> <verb>`) with JSON output,
layered as domain / application / infrastructure / cli, and the SKILL.md tells Claude
how to call it. The hosted Atlassian MCP is replaced, not complemented.

## Consequences

- Testable, typed domain model; guardrails (read-only profiles, `--yes`, `--dry-run`)
  live in code, not in prompt text.
- Secrets are read by one process from mode-600 profile files or injected env vars;
  nothing appears in shell history or transcripts.
- One source of truth for Jira access in Claude Code. The Atlassian MCP can be removed.
- Each call pays a Node start-up cost and Claude must shell out; acceptable for
  interactive use.
- No MCP tool schemas: Claude learns the command surface from SKILL.md and `--help`.
- Reversing this means wrapping the application layer in an MCP server; the layering
  keeps that possible without rewriting the domain.
