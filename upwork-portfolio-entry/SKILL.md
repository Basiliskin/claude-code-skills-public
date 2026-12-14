---
name: upwork-portfolio-entry
description: Generate an Upwork portfolio project entry — Project title, Your role (optional), Project description, and Skills and deliverables — as a single ready-to-paste markdown file, grounded strictly in the project's product-facts document and README. Lists the user's existing portfolio projects and asks which one to convert, then asks only for the minimum extra information (your role, the headline outcome, any link you want featured) before writing the file. Use when the user says "post to Upwork", "add to Upwork portfolio", "Upwork portfolio entry for <project>", "make an Upwork project for <project>", or asks to turn one of their showcased projects into an Upwork portfolio item. Not for generating a full Upwork profile, a job description, a freelance proposal, an estimate, a bid value, or other platforms (Freelancer, Fiverr, LinkedIn — use the platform-specific skill instead).
---

# Upwork Portfolio Entry

Produce a single markdown file under `docs/marketing/upwork/` that mirrors the
**Add a new portfolio project** form on Upwork (`Project title`, `Your role`,
`Project description`, `Skills and deliverables`) and is ready to paste into
that form. Every claim is grounded in the project's existing
`<slug>-product-facts.md` (the single source of truth) — never invented, never
inflated.

The pipeline has five stages, always in this order:

1. **List the projects** — discover what's in the portfolio.
2. **Ask which one** — single AskUserQuestion that lists the available projects.
3. **Read the source of truth** — load the chosen `<slug>-product-facts.md` (and
   the project's README when present).
4. **Ask only what's missing** — `Your role` and the optional link; everything
   else is derived from the product facts.
5. **Write the file and validate** — emit `docs/marketing/upwork/<slug>.md` and
   verify every field fits Upwork's character / count caps.

## Inputs

The skill consumes the project's product-facts document and the user's
explicit choices. Nothing is fetched from the web, no repository is cloned, no
screenshot is opened.

| Input | Source | Required? |
| --- | --- | --- |
| Which project to convert | user selection from `docs/marketing/*-product-facts.md` | yes |
| `<slug>-product-facts.md` | `docs/marketing/` | yes (stop-and-tell if missing) |
| Project README | `<repo root>` | optional — used for headline / live link |
| `Your role` | user | optional — Upwork field is optional too |
| Optional featured link (live URL, repo URL) | user | optional |

## Output

A single markdown file at:

```text
docs/marketing/upwork/<slug>.md
```

The file mirrors the Upwork form 1:1, with each field on its own heading so the
user can copy the value under each heading straight into the form. A trailing
**Validation** block records every character count and skill count for the
user's own eyeballing.

```markdown
# Upwork Portfolio — <Project title>

## Project title *(required — Upwork limit: 70 characters)*
<value>

## Your role *(optional — Upwork limit: 100 characters)*
<value or "_(left blank)_">

## Project description *(required — Upwork limit: 600 characters)*
<value>

## Skills and deliverables *(required — Upwork limit: 5 skills)*
- <skill 1>
- <skill 2>
- …

## Source / ground
- `docs/marketing/<slug>-product-facts.md`
- `<path to README>` *(if read)*

## Validation
- Title: <n>/70
- Role: <n>/100
- Description: <n>/600
- Skills: <n>/5
```

## Stage 1 — List the projects

The user's portfolio projects are discoverable as files matching
`docs/marketing/*-product-facts.md`. Skip the umbrella
`docs/marketing/00-product-facts.md` (that is the site-wide overview, not a
single project).

For each `<slug>-product-facts.md`:

- Take `slug` as the file's basename minus the `-product-facts` suffix.
- Take the **display name** from the first descriptive sentence of the file —
  the line that reads e.g. `Package name is `nimvarya`` or `A Docker-packaged
  image-to-STL pipeline …`. Fall back to the slug if the file doesn't start
  with such a sentence.

If no `<slug>-product-facts.md` files exist, stop and tell the user:

> No project-facts files were found under `docs/marketing/`. Run
> `product-facts` for each project first, then re-run this skill.

## Stage 2 — Ask which one

Run a single AskUserQuestion with one question (`"Which project should I
write the Upwork entry for?"`) and one option per discovered project. Each
option label is the display name; the description is the slug plus a one-line
hint pulled from the product-facts headline. Always include an `"Other"`
fallback (AskUserQuestion adds it automatically) so the user can paste a path
to a product-facts file that isn't in the list yet.

On receiving the answer, resolve the chosen project:

- If the user picked one of the options, use that slug.
- If the user typed "Other", accept the path they paste. Validate the file
  exists and looks like a product-facts document (`# Product Facts` heading
  near the top).

## Stage 3 — Read the source of truth

Follow `references/sourcing.md`. Read:

1. `docs/marketing/<slug>-product-facts.md` — the single source of truth.
2. The project's README at the repo root when it exists (many project-facts
   files point to the README as a primary source).

Capture the **three facts you will ground on**:

- **Headline outcome** — one sentence pulled verbatim (or near-verbatim) from
  the product-facts Verified facts or the README. Prefer the first descriptive
  bullet. This becomes the lead of the description.
- **Tech stack** — the union of named frameworks, languages, runtimes,
  libraries. Pull these literally from the product-facts — never rephrase as
  "modern stack", never collapse to "JavaScript".
- **What you built** — the minimum set of concrete deliverables so the
  description isn't puffery (e.g. "MV3 Chrome extension", "WebSocket relay",
  "MCP stdio server", "depth-to-STL pipeline"). Pulled from the
  product-facts file, not invented.

If any of the three are missing or too thin to fill a 600-character
description without padding, surface the gap honestly in the
**Source / ground** block — never invent to fill space.

## Stage 4 — Ask only what's missing

Run **one** AskUserQuestion with up to two questions (keep it tight):

1. **Your role** *(optional)* — what the user actually did on the project.
   Suggest a sensible default in the description ("Leave blank to omit", or
   for projects where the user is the sole author, suggest "Sole developer" /
   "Solo engineer" so they can confirm or override). Upwork caps this at
   100 characters.
2. **Featured link** *(optional)* — the URL the user wants associated with the
   project (live demo, GitHub repo, npm page, etc.). Use this in the
   description if it is provided; otherwise the description stays
   link-free.

Do not ask about the title, the description, or the skills — those are
derived from the product-facts. Asking is busywork and signals you don't trust
your own source.

## Stage 5 — Write the file and validate

Follow `references/writing-rules.md` for the field-by-field writing rules,
then follow `references/validation-rules.md` for the mechanical and judgment
checks. Run the validation **before** declaring the file done — every field
must fit, every claim must trace to the product-facts, every "forbidden
assumption" must be absent.

Write to:

```text
docs/marketing/upwork/<slug>.md
```

(`docs/marketing/upwork/` may need to be created.) If the file already exists,
**stop and tell the user** — never overwrite. They can rename, delete, or
confirm before you proceed.

## Deviations from the house convention

- **In-repo write target.** Most skills in this suite are repo-resident and
  write under `docs/marketing/`. This skill writes under
  `docs/marketing/upwork/<slug>.md` because Upwork entries are per-project
  artifacts that travel with the project.
- **Form-shaped output.** The output mirrors Upwork's **Add a new portfolio
  project** form 1:1 (title / role / description / skills). It is not a free
  essay, not a case study, not a proposal — and it should fit Upwork's
  character caps the first time so the user can paste it directly.
- **No web fetch, no upload.** The skill never visits Upwork, never pastes
  anything into a browser, never uses the chrome-bridge MCP. The deliverable
  is a markdown file the user pastes themselves.

## Non-negotiables

- Every claim in the output traces to `<slug>-product-facts.md` or the
  project's README. The Source / ground block lists every file used.
- Never invent a metric, an outcome, a user count, or a comparison. The
  product-facts file's `Forbidden assumptions` list (fastest / most secure /
  better than competitors / privacy-preserving) applies here verbatim.
- `Your role` is optional on Upwork and optional here. Don't ask twice, don't
  default to "Developer" if the user skipped it — leave the field marked
  `_(left blank)_`.
- Skill count is hard-capped at 5. If the product-facts supports 7 relevant
  skills, pick the 5 most specific (concrete framework / library names beat
  generic "Software Development"). Never pad to hit 5.
- The skill never submits anything to Upwork, never opens a browser, never
  touches credentials. It produces a markdown file. Pasting is the user's job.
