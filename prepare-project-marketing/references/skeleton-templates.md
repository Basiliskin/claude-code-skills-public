# Skeleton templates

Contract skeletons for the 12 downstream marketing files the `prepare-project-marketing` orchestrator
emits. Each template below is keyed by its target filename, names its owning downstream skill in an
explicit pending marker, and cites only the five canonical sections of `docs/marketing/00-product-facts.md`.

**This file is a contract-skeleton reference, not finished output.** Every template carries an
explicit pending-marker naming its owning skill; the owning skill authors the real content later.

## Traceability convention

All `facts source:` markers and `Sources cited` lines below reference exactly one of the five
canonical sections of `00-product-facts.md`:

- `Verified facts`
- `Repository evidence`
- `User-provided facts`
- `Unknown`
- `Forbidden assumptions`

No other source is cited. Placeholders are generic (`<app name>`, `<primary audience>`, `<one-sentence
description>`); never substitute a hardcoded project. Never fill a skeleton with invented claims.

## Recorded decision on 11 and 12

The spec assigns no owner to `11-feedback-questions.md` or `12-tracking.md`. Recorded decision:
**orchestrator-emitted** — the orchestrator emits both skeletons, and neither is owned by a downstream
marketing skill; their real content is deferred until a future owning skill exists. Templates 11 and
12 carry this same decision, consistent with `pipeline-order.md` and `layout-contract.md`.

---

### `docs/marketing/01-positioning.md` — Product Positioning

**Status:** contract skeleton — **pending until `marketing-positioning` exists**. Not finished output.
**Owner:** `marketing-positioning`

**Future structure** (section headings the owning skill fills):

- Product
- What it is — facts source: `Verified facts`
- Primary audience — facts source: `User-provided facts`
- Primary problem — facts source: `User-provided facts`
- Core value proposition — facts source: `Verified facts` · `User-provided facts`
- Key differentiators — facts source: `Verified facts`
- Competitors / alternatives — facts source: `Unknown`
- Why someone would choose this — facts source: `Verified facts`
- Claims we can support — facts source: `Verified facts`
- Claims we should NOT make — facts source: `Forbidden assumptions`

**Sources cited from `00-product-facts.md`:** `Verified facts` · `User-provided facts` · `Unknown` · `Forbidden assumptions`

---

### `docs/marketing/02-launch-strategy.md` — Launch Strategy

**Status:** contract skeleton — **pending until `marketing-launch` exists**. Not finished output.
**Owner:** `marketing-launch`

**Future structure** (section headings the owning skill fills):

- Launch goal — facts source: `User-provided facts`
- One app per cycle selection — facts source: `User-provided facts`
- Channel selection (by problem, not by technology) — facts source: `Verified facts` · `User-provided facts`
- Week-by-week plan (prepare → research → first launch → long-term content)
- Launch checklist — facts source: `Repository evidence`
- Feedback and contact mechanism — facts source: `User-provided facts`
- What to track — facts source: `Unknown`

**Sources cited from `00-product-facts.md`:** `Verified facts` · `Repository evidence` · `User-provided facts` · `Unknown`

---

### `docs/marketing/03-product-descriptions.md` — Product Descriptions

**Status:** contract skeleton — **pending until `marketing-content` exists**. Not finished output.
**Owner:** `marketing-content`

**Future structure** (section headings the owning skill fills):

- One sentence — facts source: `Verified facts`
- 25 words — facts source: `Verified facts`
- 50 words — facts source: `Verified facts`
- 100 words — facts source: `Verified facts` · `Repository evidence`
- Full description — facts source: `Verified facts` · `Repository evidence` · `User-provided facts`

**Sources cited from `00-product-facts.md`:** `Verified facts` · `Repository evidence` · `User-provided facts`

---

### `docs/marketing/04-hacker-news.md` — Hacker News Package

**Status:** contract skeleton — **pending until `marketing-launch` exists**. Not finished output.
**Owner:** `marketing-launch`

**Future structure** (section headings the owning skill fills):

- 5-10 possible `Show HN: <app name>` titles — facts source: `Verified facts`
- Recommended title
- Submission text — facts source: `Verified facts`
- First comment (what you built, why, what makes it interesting, how you built it, the feedback you want) — facts source: `Verified facts` · `Repository evidence`
- Technical details worth mentioning — facts source: `Repository evidence`
- Likely questions and suggested honest answers — facts source: `Unknown`
- Things to avoid saying — facts source: `Forbidden assumptions`

**Sources cited from `00-product-facts.md`:** `Verified facts` · `Repository evidence` · `Unknown` · `Forbidden assumptions`

---

### `docs/marketing/05-reddit.md` — Reddit Package

**Status:** contract skeleton — **pending until `marketing-launch` exists**. Not finished output.
**Owner:** `marketing-launch`

**Future structure** (section headings the owning skill fills):

- Subreddit research (rules, self-promotion policy, showcase threads) — facts source: `User-provided facts`
- One post per angle (problem-driven, technical, feedback)
- Suggested title per angle — facts source: `Verified facts`
- Full post body per angle — facts source: `Verified facts` · `Repository evidence`
- Shorter variant per angle
- Discussion question per angle — facts source: `Unknown`
- Warnings about which claims are promotional — facts source: `Forbidden assumptions`

**Sources cited from `00-product-facts.md`:** `Verified facts` · `Repository evidence` · `User-provided facts` · `Unknown` · `Forbidden assumptions`

---

### `docs/marketing/06-product-hunt.md` — Product Hunt Package

**Status:** contract skeleton — **pending until `marketing-launch` exists**. Not finished output.
**Owner:** `marketing-launch`

**Future structure** (section headings the owning skill fills):

- Name — facts source: `Verified facts`
- Tagline options — facts source: `Verified facts`
- Description — facts source: `Verified facts` · `Repository evidence`
- Maker story (why you built it) — facts source: `User-provided facts`
- First comment — facts source: `Verified facts` · `Repository evidence`
- FAQ — facts source: `Unknown`
- Screenshots and demo links — facts source: `Repository evidence`

**Sources cited from `00-product-facts.md`:** `Verified facts` · `Repository evidence` · `User-provided facts` · `Unknown`

---

### `docs/marketing/07-indie-hackers.md` — Indie Hackers Post

**Status:** contract skeleton — **pending until `marketing-launch` exists**. Not finished output.
**Owner:** `marketing-launch`

**Future structure** (section headings the owning skill fills):

- Title — facts source: `Verified facts`
- The story (problem → why you built it → what the app does) — facts source: `Verified facts` · `Repository evidence`
- What was built and the technical path — facts source: `Repository evidence`
- What was learned — facts source: `User-provided facts`
- What feedback is wanted — facts source: `User-provided facts`

**Sources cited from `00-product-facts.md`:** `Verified facts` · `Repository evidence` · `User-provided facts`

---

### `docs/marketing/08-dev-content.md` — Dev.to / Technical Content Plan

**Status:** contract skeleton — **pending until `marketing-content` exists**. Not finished output.
**Owner:** `marketing-content`

**Future structure** (section headings the owning skill fills):

- Article ideas (one per real implementation detail) — facts source: `Repository evidence`
- Per idea: evidence from the repository — facts source: `Repository evidence`
- Per idea: outline — facts source: `Verified facts`
- Per idea: article title — facts source: `Verified facts`
- Topics that should NOT be claimed — facts source: `Forbidden assumptions`

**Sources cited from `00-product-facts.md`:** `Verified facts` · `Repository evidence` · `Forbidden assumptions`

---

### `docs/marketing/09-portfolio.md` — Portfolio

**Status:** contract skeleton — **pending until `marketing-content` exists**. Not finished output.
**Owner:** `marketing-content`

**Future structure** (section headings the owning skill fills):

- One-line role summary — facts source: `User-provided facts`
- Project entries (name, one-line description, link) — facts source: `Verified facts` · `User-provided facts`
- Cross-links to related projects — facts source: `User-provided facts`
- Claims to avoid on the portfolio — facts source: `Forbidden assumptions`

**Sources cited from `00-product-facts.md`:** `Verified facts` · `User-provided facts` · `Forbidden assumptions`

---

### `docs/marketing/10-social-posts.md` — Social Posts

**Status:** contract skeleton — **pending until `marketing-content` exists**. Not finished output.
**Owner:** `marketing-content`

**Future structure** (section headings the owning skill fills):

- Platform-specific posts (one per target channel) — facts source: `Verified facts`
- Short variants and hooks — facts source: `Verified facts`
- Call-to-action per post — facts source: `User-provided facts`
- Engagement guidance (ask for feedback, never votes) — facts source: `User-provided facts`
- Things to avoid saying — facts source: `Forbidden assumptions`

**Sources cited from `00-product-facts.md`:** `Verified facts` · `User-provided facts` · `Forbidden assumptions`

---

### `docs/marketing/11-feedback-questions.md` — Feedback Questions

**Status:** contract skeleton — **pending until a future owning skill exists** (recorded decision:
**orchestrator-emitted** — the spec assigns no downstream skill; content is deferred). Not finished
output.
**Owner:** none — orchestrator-emitted

**Future structure** (section headings filled when an owning skill exists):

- Feedback channel (how users report feedback) — facts source: `User-provided facts`
- First-run questions (do people understand the product?) — facts source: `User-provided facts`
- Problem-validation questions (is the problem real?) — facts source: `Unknown`
- Feature-feedback questions (what do users want?) — facts source: `Unknown`
- Critical-feedback handling (listen, then improve) — facts source: `User-provided facts`

**Sources cited from `00-product-facts.md`:** `User-provided facts` · `Unknown`

---

### `docs/marketing/12-tracking.md` — Tracking

**Status:** contract skeleton — **pending until a future owning skill exists** (recorded decision:
**orchestrator-emitted** — the spec assigns no downstream skill; content is deferred). Not finished
output.
**Owner:** none — orchestrator-emitted

**Future structure** (section headings filled when an owning skill exists):

- Metrics table (visitors, source, time on app, returning users, feedback, signups, shares) — facts source: `User-provided facts`
- UTM source tags per channel — facts source: `User-provided facts`
- Review cadence (weekly: what worked, what did not) — facts source: `User-provided facts`
- Measurement gaps — facts source: `Unknown`

**Sources cited from `00-product-facts.md`:** `User-provided facts` · `Unknown`
