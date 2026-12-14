# Writing Rules — field by field

The Upwork form has four fields. Each has a hard cap. The markdown file mirrors
the form 1:1 so the user can copy value-by-value. This file spells out how to
write each field.

## Project title (≤ 70 characters)

- Use the project's **commercial** name, not its internal slug. The
  product-facts' first descriptive sentence is the safest source.
- Strip filler: "App", "Tool", "Project" go in only if the project's actual
  name includes them (e.g. "Envelope" stays "Envelope", not "Envelope File
  Sealing Tool").
- Prefer title case for multi-word names (`cli-obs-proxy` → `cli-obs-proxy` —
  keep the casing the project uses; don't force PascalCase).
- Max 70 characters. Count *after* you've decided the title. If over, shorten
  the noun phrase, not the brand name.

**Good**
- `nimvarya — Chrome ↔ MCP Bridge` (28 chars)
- `cli-obs-proxy: LLM CLI Traffic Dashboard` (43 chars)
- `Envelope — Self-Contained Encrypted HTML Sealer` (49 chars)

**Bad**
- `A tool that seals files into encrypted HTML documents using Argon2id and AES-GCM-256` (over)
- `My Best Project` (no signal, no specifics)
- `nimvarya` (too generic — every project has a name, that isn't enough)

## Your role (optional, ≤ 100 characters)

- If the user supplied one, write it verbatim (after a length check).
- If the user skipped it, write `_(left blank)_` so the field is unambiguously
  empty in the markdown.
- Don't fill in `Developer`, `Engineer`, `Sole author` etc. without asking —
  those are user-supplied facts.

Common answers and their character budgets:

| User answer | Chars |
| --- | --- |
| `Sole developer` | 14 |
| `Solo engineer & architect` | 24 |
| `Lead engineer, MCP server & extension` | 38 |
| `Founder, full-stack developer, designer` | 41 |

## Project description (≤ 600 characters)

Three parts, in this order:

1. **Lead sentence (1 sentence)** — pulled from the product-facts'
   headline. State what the project **is**, not what it does for the user.

   > `nimvarya is a standalone Chrome-control bridge for MCP-capable terminal AI coding tools — Claude Code, Codex CLI, Gemini CLI, Cursor.`

2. **Deliverables list (1–2 sentences)** — the concrete parts, lifted
   verbatim from the product-facts.

   > `It ships three parts: an MV3 Chrome extension, a local WebSocket relay on 127.0.0.1:8766, and an MCP stdio server that exposes 21 discrete page-action tools (navigate, find, click, capture, console/network reads).`

3. **Scope / impact line (1 sentence)** — a factual statement of what the
   project replaces, ships with, or runs as.

   > `Built with no account, no @crxjs, no sign-in; the extension captures console and network into per-tab ring buffers and the MCP server is launched by Claude Code via .mcp.json.`

### Description anti-patterns

- **No puffery.** "Powerful", "innovative", "robust", "blazing-fast" are
  forbidden unless the product-facts literally contains them.
- **No second person.** Don't write "you can use it to…". The Upwork entry is
  about the project, not the reader.
- **No question marks.** The description is a statement.
- **No emoji, no markdown tables, no inline code spans.** Upwork renders the
  description as plain text — markdown glyphs render as literal `#` and `*`.
- **No line breaks inside the value.** Upwork treats the description as one
  block; use commas, em-dashes, and semicolons instead.

### Description target length

Aim for **400–550 characters**. Below 300 is thin (the project needs more
grounding, or the user should pick another project). Above 600 is hard-capped.

## Skills and deliverables (≤ 5)

Each skill is its own bullet. Use Upwork's own skill names where they exist
(common ones below); when in doubt, mirror the product-facts' wording.

| Project area | Skill names (use these exact phrases) |
| --- | --- |
| Browser extension | `Chrome Extension Development`, `JavaScript`, `TypeScript` |
| WebSocket / networking | `WebSocket Development`, `Node.js` |
| MCP / AI tooling | `Model Context Protocol (MCP)`, `AI Tool Integration` |
| React SPA | `React`, `React 19`, `TypeScript`, `esbuild` |
| Encryption / security | `Cryptography`, `Encryption`, `Web Crypto API`, `Argon2` |
| Compression | `Data Compression`, `Brotli`, `Binary Encoding` |
| Docker pipeline | `Docker`, `Docker Compose`, `Python`, `FastAPI` |
| Flutter mobile | `Flutter`, `Dart`, `Mobile App Development`, `iOS Development`, `Android Development` |
| Editor / rich text | `Rich Text Editor`, `XML Parsing` |
| Email / MBOX | `Email Processing`, `Full-Text Search`, `LMDB` |
| 3D / STL | `Computer Vision`, `3D Printing`, `Python`, `OpenCV`, `trimesh` |

**Pick order:** concrete framework / library > concrete language > generic
category. `FastAPI` over `Backend Development`; `Flutter` over `Mobile App
Development`.

If the product-facts names a framework Upwork doesn't list, write it as the
product-facts does — Upwork's autocomplete will accept it or suggest the
closest match.

## Source / ground block

Always include this at the end. It is the user's audit trail and the
defense against invented claims.

```markdown
## Source / ground
- `docs/marketing/<slug>-product-facts.md`
- `<README path>` *(if read)*
```

If during writing you had to drop a claim because the product-facts didn't
support it, add a third line:

```markdown
## Source / ground
- `docs/marketing/<slug>-product-facts.md`
- Dropped claims: _(list any phrase you considered and removed)_
```

This is the honesty mechanism — when in doubt, write what you didn't include
rather than slip it in.
