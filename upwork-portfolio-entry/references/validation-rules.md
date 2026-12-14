# Validation Rules — mechanical checks + judgment checks

Run these **before** declaring the file done. Mechanical checks first (cheap,
deterministic), then judgment checks (require reading what you wrote).

## Mechanical checks (must pass)

These are character / count limits that match Upwork's form exactly. Every
violation is a hard error — fix before delivering.

| Field | Rule | Hard cap |
| --- | --- | --- |
| Project title | `len(title.strip()) ≤ 70` | 70 |
| Your role | `len(role.strip()) ≤ 100` **or** role is `_(left blank)_` | 100 |
| Project description | `len(description.strip()) ≤ 600` | 600 |
| Skills and deliverables | `count(bullets) ≤ 5` | 5 |

Character count is the **post-render** count — what a human would type into
the form. Whitespace at the start / end doesn't count; newlines inside the
description don't count (Upwork collapses them, but paste them as one block).

Run them like this, mentally or in a scratch note:

```text
- Title: 43/70        ✅
- Role:  24/100       ✅  (or blank)
- Description: 512/600 ✅
- Skills: 4/5         ✅
```

Any red number is a blocker. Shorten before writing.

## Judgment checks (must pass)

These cannot be mechanically verified — read the output with the product-facts
side by side.

### 1. Every claim traces to the source

For every concrete phrase in the description (a named technology, a count, a
behavior), the same fact must appear in the product-facts or README. If it
doesn't, the phrase is invented — **remove it**.

Test: re-read the description and ask "could the user, opening just the
product-facts, find the source of this sentence?" If the answer is no for any
clause, that clause is dropped.

### 2. No forbidden claims

Search the output for these exact words / patterns:

- `fastest`, `most secure`, `best-in-class`, `industry-leading`
- `loved by`, `trusted by`, `top-rated`
- `perfect for`, `ideal solution`, `one-of-a-kind`
- `modern`, `innovative`, `cutting-edge`, `next-generation`
- `blazing-fast`, `lightning-fast`, `super-fast`
- `privacy-preserving` (without the product-facts saying it)
- any number not present in the product-facts (user counts, performance
  numbers, comparison numbers)

If any of these slip in, replace them with the factual, specific phrasing
from the product-facts — or delete the sentence.

### 3. Specific over generic

| If you wrote… | Replace with… |
| --- | --- |
| `web app` | `React SPA` (when the product-facts says React) |
| `real-time backend` | `local WebSocket relay on 127.0.0.1:8766` |
| `browser plugin` | `MV3 Chrome extension` |
| `secure encryption` | `AES-GCM-256 with PBKDF2-SHA256 (120,000 iterations)` |
| `modern stack` | the literal named frameworks |
| `scalable` | the literal throughput / capacity fact, or remove |

Generic phrases earn no Upwork recruiter clicks. Specifics do.

### 4. Skills are concrete + specific

Read the skills list top-to-bottom:

- Are any of them so generic they could apply to any project (`Software
  Development`, `Web Development`)? Drop them.
- Are the strongest 5 named — i.e. does the reader learn the framework / lib
  the user actually used? If not, swap a generic for a specific.

If the product-facts only supports 3 strong, specific skills, the output ships
with 3. Five is the cap, not the floor.

### 5. No second person, no questions, no emoji, no markdown glyphs

The description must be plain text that renders correctly when pasted into
Upwork's plain-text description box:

- No `you` / `your` addressing the reader.
- No question marks.
- No emoji (no ✅, no 🚀, no 🔒).
- No `#`, `*`, `_`, backticks inside the values — those are markdown glyphs
  that render literally.
- No `[text](url)` link syntax. If the user wants a link, write the URL
  inline as `https://…` or fold it into the lead sentence
  (`Live at https://…`).
- No `&nbsp;`, no `\n\n` for spacing — Upwork collapses whitespace.

### 6. Title case & naming

- The title should be **naturally cased** — don't shout in ALL CAPS, don't
  lowercase the brand. Match the project's own branding
  (`nimvarya` stays lowercase; `Envelope` is capitalized).
- Sku-style names with dashes are fine (`cli-obs-proxy`).
- Em-dash separators are fine when the brand sits on one side and a
  descriptor on the other (`Envelope — Self-Contained Encrypted HTML Sealer`).

### 7. Source / ground block is present and accurate

Confirm:

- The product-facts file is named correctly.
- Every file referenced in the source block was actually read.
- If you considered and dropped any claim, it's listed under
  `Dropped claims`.

If the source block is missing or wrong, fix it before delivering — the
honesty invariant lives there.

## On failure

If any check fails after you try to fix it, **stop and tell the user** which
check failed and what the product-facts does (or doesn't) say. Don't ship a
half-validated file. The user can decide to relax a cap, supply a missing
fact, or pick a different project.
