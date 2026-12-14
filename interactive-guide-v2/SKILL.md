---
name: interactive-guide-v2
description: "Build a mobile-readable, build-and-defend study guide for any engineering topic. Successor to interactive-guide, adding four mandatory rules: plain explaining language for a Senior Software Engineer, mobile-responsive HTML output, a Glossary expanding every abbreviation used, and a Do/Don't example pair with inline decision comments for every case. Use when the user says \"make me a guide on X\", \"teach me X for an interview\", \"interactive guide\", \"mobile-friendly guide\", \"guide with a glossary\", \"guide with do/don't examples\", or picks a topic to study."
---

# Interactive Guide Builder

Turn any engineering topic into a guide the learner can *defend* in an interview — not just
recite. The guide is built **interactively**: you ask a few scoping questions, adapt to the
answers, and produce a structured artifact the user keeps.

Two principles govern everything you produce:

1. **Build-and-defend, not memorize.** Every concept is paired with the design decision it
   drives and the trade-off you'd justify out loud to an interviewer.
2. **Principles first, syntax last.** SOLID / KISS / DRY / DDD are the spine. Code is only ever
   an illustration of a principle, never the point.

---

## Non-negotiables

Four rules. None is optional, none is scoped to "where it helps". Read the reference before
writing that part of the guide — the rule is binding whether or not you opened the file.

1. **Plain explaining language**, for a senior engineer new to *this topic*. Simpler sentences,
   never simpler content. → [references/plain-language.md](references/plain-language.md)
2. **Mobile-responsive HTML.** The HTML/artifact output MUST work on a phone.
   → [references/mobile-responsive.md](references/mobile-responsive.md)
3. **A Glossary row for every abbreviation** appearing anywhere, including code comments.
   → [references/glossary.md](references/glossary.md)
4. **A Do/Don't pair for every case**, with inline comments on the decision-bearing lines. No cap.
   → [references/example-pairs.md](references/example-pairs.md)

---

## Step 1 — Scope it (always interactive, always first)

Do **not** start writing until you have these four answers. Ask them together in one turn using
the `AskUserQuestion` tool (or plain questions if that tool is unavailable). Offer sensible
defaults so the user can move fast.

| # | Question | Options / default |
|---|----------|-------------------|
| 1 | **Topic** — what exactly are we learning? | Free text (e.g. "idempotent APIs", "the actor model", "database indexing"). If the user already named it, skip and confirm. |
| 2 | **Language** for the worked example | `TypeScript` · `Go` · `Rust` · `Python`. Default: ask; never assume. |
| 3 | **Depth / audience** | `Refresher` (skim) · `Interview-ready` (default) · `Deep dive` (staff-level, edge cases + failure modes). |
| 4 | **Output format** | `Markdown file` in the repo (default) · `Interactive HTML artifact` · `In-chat only`. |

If the user gives a topic that is too broad to cover well (e.g. "distributed systems"), narrow it
with them — propose 2–3 concrete sub-topics and let them pick. A guide that tries to cover
everything defends nothing.

---

## Step 2 — Build the guide

Produce the sections below **in order**. Keep prose tight; a senior engineer skims. Every section
earns its place — if a section has nothing real to say for this topic, cut it rather than pad it.
Write every word under [references/plain-language.md](references/plain-language.md): "tight" means
fewer words per idea, never fewer ideas.

### 1. TL;DR (5 lines max)
What it is, when you reach for it, when you don't. The one sentence you'd open an interview answer
with.

### 2. Capabilities & when to use it
A bullet list of what the concept/tool *enables*, each paired with the concrete problem it solves.
End with an explicit **"reach for this when… / don't when…"** line. This is where trade-off
awareness shows.

### 3. Mental model (language-agnostic pseudo-code)
Explain the core mechanism in **pseudo-code that names no real language**. This forces the learner
to understand the *shape* before the syntax. Example convention:

```
# pseudo — no language
function handle(request):
    key   = request.idempotencyKey        # caller-supplied
    prior = store.get(key)
    if prior exists: return prior.response  # replay, don't re-run
    result = doWork(request)
    store.put(key, result) atomically      # commit key + effect together
    return result
```

Annotate the *why* on the lines that carry a design decision.

### 4. Principled design (SOLID / KISS / DRY / DDD)
This is the heart of the guide. For the topic, show how each principle applies. Don't force all of
them — cover the ones that genuinely bite, and say why the others are less relevant.

- **SRP / SOLID** — where the responsibility boundaries fall; which abstraction to invert.
- **KISS** — the simplest thing that works, and the over-engineering trap to avoid.
- **DRY** — what to factor out vs. the wrong abstraction (a wrong DRY is worse than duplication).
- **DDD** — the ubiquitous language for this topic, the aggregate/boundary, and where the domain
  logic must *not* leak into infrastructure.

Frame each as a decision you would **defend**: *"I put X behind a port because…"*.

### 5. Worked implementation (user's chosen language)
One focused, idiomatic example in the selected language — TypeScript, Go, Rust, or Python. It must:
- mirror the pseudo-code from section 3 so the mapping is obvious,
- use the language's real idioms (Result/error handling, interfaces/traits, context, etc.),
- be small enough to read in full, with comments only on the decision-bearing lines.

Follow the language conventions in `references/language-conventions.md`.

### 6. Do / Don't (with explanations — never bare rules)
A two-column table. **Every row explains the *why*** — a rule without a reason can't be defended.

| ✅ Do | ❌ Don't | Why it matters |
|------|---------|----------------|
| Store the idempotency key and the side effect in one transaction | Write the effect, then the key in a second step | A crash between the two replays the effect — the exact bug idempotency was meant to prevent |

Aim for 5–8 rows of the highest-signal decisions. Each row cross-references its code pair
(`see pair #N`) instead of repeating the code.

Then the **code pairs**, in their own subsection. Every case — every capability bullet, principle
claim, implementation decision, table row, and gotcha — carries both variants with inline comments
on the decision-bearing lines. No cap: 20+ pairs on a Deep dive is expected, and KISS is not
grounds to skip one. Case definition, template, and comment rules:
[references/example-pairs.md](references/example-pairs.md).

### 7. Defend-it drills (interview simulation)
3–5 questions an interviewer would actually ask, each with:
- the **trap** in the question,
- a **model answer** (first person, out loud),
- the **follow-up** they'll probe with next.

This is what makes the guide "build-and-defend" rather than a cheat sheet.

### 8. Gotchas & failure modes
The 3–4 things that break in production and signal depth when you mention them unprompted.

### 9. Glossary
Always the last section. Every abbreviation, acronym, and initialism appearing **anywhere** in the
guide — headings, prose, tables, code, code comments, pseudo-code, drill answers — gets exactly one
row. No "too obvious" exemption. Fixed columns: `Term | Expansion | What it means here`.

Inline first use carries the words behind the letters; the Glossary carries what the term means *in
this topic*. Never duplicate one into the other. Coverage check, column rules, and the seeded
starter rows: [references/glossary.md](references/glossary.md).

---

## Step 3 — Deliver & offer next steps

Which Non-negotiable binds which output path — all 12 cells decided, nothing left to judgment:

| Non-negotiable | Markdown file | HTML / artifact | In-chat |
|---|---|---|---|
| 1. Plain explaining language | binds | binds | binds |
| 2. Mobile-responsive output | does not apply | **binds** | does not apply |
| 3. Glossary of every abbreviation | binds | binds | binds |
| 4. Do/Don't pair for every case | binds | binds | binds |

Rule 2 is the **only** path-specific one: a Markdown file and an in-chat answer have no viewport,
tap targets, or CSS, so never write viewport, breakpoint, or CSS instructions into them. Rules 1,
3, and 4 bind all three paths without exception.

- Write to the format chosen in Step 1. Markdown uses a slug like `guides/<topic-slug>-guide.md`.
- For HTML, in this order: **first** load the `artifact-design` skill, **then** apply
  [references/mobile-responsive.md](references/mobile-responsive.md). The order is mandatory — the
  mobile rules layer on top of the design baseline and clamp it, so applying them first lets the
  design pass undo them. Build a self-contained interactive page (collapsible sections, language
  toggle if feasible), then run that file's verification procedure.
- After delivering, offer **one** concrete next step: flashcards, a mock-interview on the topic, or
  a second guide on the adjacent concept. Don't dump a menu.

---

## Quality bar (self-check before delivering)

- [ ] Could the learner **defend every claim**, not just repeat it?
- [ ] Is the pseudo-code genuinely language-neutral, and does the real example mirror it?
- [ ] Does every Do/Don't row explain *why*?
- [ ] Are the principles applied to *this* topic specifically — not generic definitions?
- [ ] Is it **readable**: tight prose, skimmable headings, no padding?
- [ ] Did you cover KISS by *being* simple — no **prose or section** that exists only to look
      thorough? (Scoped to prose and section count. Pair count is exempt — see Non-negotiable 4.)

Then the four Non-negotiables. Answer each yes or no against the finished guide. **Any "no" means
fix it and re-check before delivering** — these are gates, not observations.

- [ ] **Plain language:** the guide satisfies the canonical self-check line quoted at the end of
      [references/plain-language.md](references/plain-language.md) — all five rules, with every
      trade-off, failure mode, cost characteristic, and edge case still present.
- [ ] **Mobile** *(HTML/artifact path only — mark N/A for Markdown and in-chat)*: all ten checklist
      items in [references/mobile-responsive.md](references/mobile-responsive.md) pass, and its
      four-step verification procedure was actually run at 360px and 768px.
- [ ] **Glossary:** *every* abbreviation appearing anywhere — prose, headings, tables, code, code
      comments, drill answers — has exactly one row, and every row's term appears in the text. Run
      the scan-and-diff in [references/glossary.md](references/glossary.md) and confirm both
      directions match.
- [ ] **Do/Don't pairs:** *every* case has both variants, with inline comments only on
      decision-bearing lines and each Don't comment naming the failure rather than labelling it.
      Count cases per section, count pairs, confirm equal — no case skipped for length.
