# Sourcing — what to pull from the product-facts

The product-facts document is the single source of truth. This file spells out
exactly which sections to read and which sentences to lift, so the description
is grounded without inventing a word.

## Files to read, in order

1. `docs/marketing/<slug>-product-facts.md` — always.
2. `<repo root>/<slug>/README.md` (or the closest README for the project) —
   only if (1) is missing a headline sentence, or the user explicitly asked to
   include a link that the product-facts doesn't mention.

Do not read more. The point is to be brief, not comprehensive.

## What to capture

### 1. Headline outcome (the description's lead sentence)

Pick **one** of these, in priority order:

- The first **descriptive bullet** in the product-facts' `Verified facts`
  section — these are usually one full sentence that introduces the project.
- The package / project name bullet (e.g. `Package name is `nimvarya`, …`) —
  useful only when combined with the next bullet on the same topic.
- The README's first descriptive sentence, when the product-facts doesn't have
  one.

The lead sentence becomes the **first sentence of the description**. Do not
paraphrase away the specifics: "WebSocket relay" beats "real-time backend",
"MV3 Chrome extension" beats "browser plugin".

### 2. Tech stack (the skills list)

Pull concrete, named technologies from the product-facts' `Verified facts`:

| Style of fact | Skill to extract |
| --- | --- |
| "Built with TypeScript" | `TypeScript` |
| "MV3 Chrome extension" | `Chrome Extension Development` |
| "FastAPI / Uvicorn" | `FastAPI`, `Python` |
| "esbuild bundling" | `esbuild` |
| "uses the Depth Anything V2 model" | `Computer Vision`, `Depth Estimation` |
| "WebSocket relay" | `WebSocket Development` |
| "MCP stdio server" | `Model Context Protocol (MCP)` |
| "Brotli compression" | `Data Compression` |
| "AES-GCM-256 encryption" | `Cryptography`, `Encryption` |
| "WebCrypto, PBKDF2-SHA256" | `Web Crypto API` |
| "Quill-based per-section editing" | `Rich Text Editor` |
| "LMDB-backed store" | `LMDB` |
| "Flutter notes app" | `Flutter`, `Dart` |
| "React 19 + esbuild SPA" | `React`, `esbuild` |

Always prefer the **specific** skill (`FastAPI`) over the **generic** one
(`Backend Development`). If the product-facts names it, the skill name should
match.

Upwork caps skills at 5. Pick the 5 most specific + most relevant to the
project's deliverables. If you have only 3 strong ones, emit 3 — never pad.

### 3. What you built (the description's middle)

Lift two or three concrete deliverable phrases from the product-facts,
**exactly as written**. Examples that are safe to lift:

- "MV3 extension, local WebSocket relay, stdio MCP server"
- "depth estimation → depth-to-STL → hollowing → repair pipeline"
- "columnar binary compression with adaptive per-field encoding"
- "PBKDF2-SHA256 + AES-GCM-256 in-browser encryption"

These phrases become a comma-separated list inside the description, after the
lead sentence.

### 4. Impact / scope line (the description's close)

Pull one factual sentence about the project's scope or scale from the
product-facts. Safest candidates:

- "Self-contained: no backend, no signup"
- "110 problems, emulated Redis/PostgreSQL/RabbitMQ/Kafka/BullMQ services"
- "21 discrete page-action tools"
- "MIT licensed open-source package"

If the product-facts has no factual scope line, close with a one-sentence
statement of what the project **replaces** or **enables** — phrased as a
factual, not an outcome ("Replaces the need for a hosted backend" is fine;
"Doubles developer productivity" is forbidden unless the product-facts says
it).

## Forbidden moves

These claims never appear without explicit evidence in the product-facts:

- "fastest", "most secure", "best-in-class", "industry-leading"
- "perfect for", "ideal solution for"
- "loved by users", "trusted by thousands"
- any user count not in the product-facts
- any performance number not in the product-facts
- any comparison to a named competitor

If the product-facts file is too thin to fill 400+ characters of description
without padding, **stop and tell the user** rather than invent.
