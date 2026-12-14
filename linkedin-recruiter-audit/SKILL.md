---
name: linkedin-recruiter-audit
description: Analyze a user's LinkedIn profile against reference profiles for the user's target role and produce an evidence-based plan for improving recruiter discoverability, profile relevance, positioning, and conversion. Uses the chrome-bridge MCP to drive the user's own logged-in Chrome session (never bypasses auth, CAPTCHAs, or LinkedIn restrictions) to read the profile, About, Experience, Skills, Featured, Recommendations, and other accessible sections. Compares against 1–N competitor/reference profiles, builds a target-role keyword taxonomy, simulates recruiter Boolean searches, scores the profile across 7 dimensions, lists prioritized findings, rewrites the Headline / About / Experience / Skills, and finishes with a 30-day action plan. Use when the user says "audit my LinkedIn", "optimize my LinkedIn for recruiters", "compare my LinkedIn to X", "rewrite my LinkedIn for a <target role> at <target company>", "LinkedIn recruiter search audit", or pastes their LinkedIn URL plus 1+ reference URLs.
---

# LinkedIn Recruiter Optimization & Competitive Profile Audit

The objective is **not** to manipulate or spam LinkedIn's search system. It is
to make the user's real experience, skills, seniority, domain expertise,
leadership, and achievements easier for recruiters and LinkedIn's matching
systems to discover and understand — grounded in what is actually visible on
the profile, with every recommendation backed by either the user's own
experience or a competitor pattern.

---

## Inputs

Ask the user for whatever is missing from this list. Only ask once per item —
default sensibly when the answer can be inferred from the profile itself.

- **User's LinkedIn profile URL** (required)
- **Target role** — e.g. "Senior Full Stack Engineer". If omitted, infer from
  the current headline and confirm with the user.
- **Target market / geography** — e.g. "Israel / Remote", "EU", "US".
- **Target companies** (optional) — e.g. "SaaS / Fintech / AI companies".
- **1–N competitor / reference LinkedIn profile URLs** (recommended ≥ 3).
- **Optional job descriptions** for the target role.
- **Optional CV / resume** for cross-checking claims and uncovering
  hidden-but-not-on-LinkedIn experience.
- **Optional GitHub / portfolio URL** for project evidence.

---

## Tooling contract — chrome-bridge MCP

All page interaction goes through the chrome-bridge MCP registered as
`mcp__chrome-bridge__*`. The MCP drives the **user's own logged-in Chrome
session** (the user must have signed into LinkedIn in that browser themselves;
this skill never logs in, never enters credentials, never bypasses auth walls,
CAPTCHAs, rate limits, or `authwall` / `login-wall` overlays).

Tools used:

| Tool | Purpose |
| --- | --- |
| `mcp__chrome-bridge__ping` | Confirm relay + extension are live before any navigate |
| `mcp__chrome-bridge__navigateTo` | Load a profile URL into the active tab |
| `mcp__chrome-bridge__getPageText` | Read `document.body.innerText` — workhorse for the whole profile |
| `mcp__chrome-bridge__readPage` | Read full HTML when selectors are needed |
| `mcp__chrome-bridge__findElement` | Count elements matching a CSS selector before reading them |
| `mcp__chrome-bridge__executeScript` | Pull structured fields the text dump flattens (skills array, experience entries, dates, section visibility, `window.location.href`) |
| `mcp__chrome-bridge__captureTab` | Save a screenshot when text/HTML is ambiguous (e.g. banners, Featured cards) |
| `mcp__chrome-bridge__readNetworkRequests` | Capture LinkedIn's Voyager / GraphQL responses — they often carry structured profile data the DOM hides |
| `mcp__chrome-bridge__clickElement` | Open collapsed "see more" sections, the Skills "Show all" pane, the Recommendations pane, the Featured section toggle |
| `mcp__chrome-bridge__scrollPage` (via `executeScript`) | Trigger lazy-loaded sections that don't render until scrolled into view |
| `mcp__chrome-bridge__readConsoleMessages` | Catch CSP / authwall / rate-limit signals surfacing in console |
| `mcp__chrome-bridge__reloadTab` | Re-fetch after a `see more` click that didn't update the DOM |

**Hard rules for every tool call:**

1. **Never** enter credentials, click "Sign in", or click anything inside a
   `login-wall` / `authwall` overlay. If the profile is gated, stop and report
   exactly which sections could not be verified.
2. **Never** click "Connect", "Follow", "Endorse", "Send message", "Recommend",
   or any other write-side action. This skill is read-only.
3. **Pace** `navigateTo` calls — one profile every 5–10 seconds, not in a
   tight loop. LinkedIn rate-limits aggressive automation; treat the bridge
   as if you were the user clicking.
4. If `readNetworkRequests` returns a 429 / 999 / `authwall` HTML body, stop
   the run and surface the rate-limit signal.
5. If a section is collapsed (`...see more`), click to expand it, wait for
   the DOM to settle, then read it — never assume the truncated text is the
   full content.

---

## Workflow — 11 phases, always in order

### Phase 1 — Collect profile information

For **every** accessible LinkedIn profile (the user's + every reference):

1. `ping` the bridge.
2. `navigateTo` the profile URL — confirm `window.location.href` via
   `executeScript` actually resolved to `/in/<slug>/`, not a redirect to
   `/uas/login` or `/signup`.
3. `scrollPage` to the bottom in 600-px increments until no new sections load
   (LinkedIn is an infinite-scroll SPA — many sections render only when the
   viewport reaches them).
4. `executeScript` to extract structured fields:
   - headline
   - current title, company, location, connection count
   - About section (open "see more" first if present)
   - each Experience entry: title, company, dates, location, full description
   - each Education entry: school, degree, dates
   - top Skills (count + name + endorsement count)
   - Featured items (title, link, type)
   - Licenses & Certifications (name, issuer, date)
   - Recommendations received (count + authors when visible)
   - Honors & Awards, Publications, Courses, Volunteer, Projects, Languages —
     each only if present
5. `getPageText` as a fallback / cross-check on the structured fields, so
   trivia (badges, "Open to Work" tag, "Creator mode" tagline, pronouns)
     don't get dropped.
6. `captureTab` once per profile for the audit log.

Record everything in a profile record under `notes/profiles/<slug>.md`:

```markdown
# <name> — <headline>

URL: <url>
Verified at: <ISO timestamp>
Sections seen: [About, Experience×N, Education×N, Skills×N, Featured×N, ...]
Sections NOT verified: [list with reason — authwall, collapsed, not present]
```

**Never invent** what cannot be observed. If LinkedIn blocks access, write
`UNVERIFIED — <reason>` for the field.

### Phase 2 — Build the target-role keyword model

Pull the target role from the user (or infer from the user's current
headline + a confirmatory question). Then build a six-bucket taxonomy:

- **A. Job titles** — exact strings + common aliases (e.g. "Senior Full Stack
  Engineer" / "Senior Fullstack Developer" / "Staff Software Engineer").
- **B. Core technologies** — from reference profiles' Skills + Experience +
  the optional job description.
- **C. Architecture** — microservices, distributed systems, event-driven,
  REST/GraphQL, system design, caching, observability, message queues.
- **D. Domain** — vertical keywords (Fintech / Payments / SaaS / Embedded
  Finance / Stripe / Banking APIs), plus company-name keywords the user
  actually worked at.
- **E. Seniority / leadership** — technical leadership, mentoring,
  cross-functional collaboration, architecture ownership, hiring.
- **F. Impact** — scale, latency, availability, cost reduction, conversion,
  reliability, migration, optimization, automation.

**Keyword priority rule:** prefer a keyword only when it satisfies at least
three of: relevant to the target role, supported by the user's real
experience, present in successful reference profiles, present in target job
descriptions, naturally usable in context. Do not maximize count — maximize
*signal density*.

### Phase 3 — Competitive analysis

Build a 15-row comparison matrix:

| Category | User | Reference avg | Gap |
| --- | --- | --- | --- |
| Headline positioning | | | |
| Target job titles | | | |
| Technical skills | | | |
| Architecture | | | |
| Cloud | | | |
| Domain expertise | | | |
| Leadership | | | |
| Business impact | | | |
| Quantification | | | |
| Seniority signals | | | |
| Skills section size & ordering | | | |
| About section | | | |
| Experience descriptions | | | |
| Featured / projects | | | |
| Recommendations | | | |

For every row, write one of:

- **Missing signal** — competitors communicate it, the user does not.
- **Weak signal** — user mentions it without enough context.
- **Hidden strength** — user has it but doesn't communicate it.
- **Positioning problem** — info is on the profile but doesn't read as the
  intended role.
- **Keyword problem** — missing / generic / outdated / duplicate / stuffing.

### Phase 4 — Recruiter discoverability simulation

Write 6–10 realistic Boolean queries a recruiter would actually paste into
LinkedIn Recruiter. For each, score the user's profile:

- **Strong match** — all critical tokens present in headline / current title /
  About / top skills.
- **Moderate match** — most critical tokens present but buried, missing
  recency, or missing one seniority / domain signal.
- **Weak match** — only some critical tokens, mostly in Experience, none in
  Skills.
- **Missing evidence** — claim cannot be supported by anything on the profile.

Explain *why* for each. **Do not** claim the simulation reproduces LinkedIn's
ranking algorithm — frame it as an approximation based on observable LinkedIn
Recruiter search behavior (title / Skills / About / current-company text
fields, plus Boolean keyword matching).

### Phase 5 — Profile scoring

Produce **seven** 0–100 scores — never one global "algorithm score":

1. Role Match
2. Technical Discoverability
3. Seniority Signal
4. Domain Positioning
5. Achievement / Impact
6. Profile Completeness
7. Competitive Position

Each score needs:

- **One-line rubric** — what 100 looks like, what 0 looks like.
- **3–5 evidence bullets** — the actual observations that justify the number.
- **Single biggest driver** — the one change that would move this score most.

Then:

```text
Overall: Strong / Good / Needs improvement / Weak
Biggest opportunity: ...
Biggest weakness: ...
Most important change: ...
```

### Phase 6 — Detailed findings

Every finding MUST follow this template:

```markdown
## Finding #N

### Problem
<what is weak or missing>

### Evidence
<quote / line from the user's current profile>

### Competitive evidence
<how reference profiles handle the same topic>

### Recruiter relevance
<why this matters for discovery or human screening>

### Severity
CRITICAL | HIGH | MEDIUM | LOW

### Recommended solution
<concrete change>

### Exact change
<replacement text whenever possible>

### Where to change it
LinkedIn → <Headline | About | <Company> → Experience | Skills | Featured>

### New signals introduced
<list of keyword tokens the change adds>

### Evidence required
<what real experience the user must be able to back this claim with>
```

**Hard rule:** never recommend a skill the user cannot truthfully support.
If unsure, write `[VERIFY WITH USER]` and explain what the user should
confirm.

### Phase 7 — Rewrite the profile

#### Headline — 3 versions

1. **Recruiter/search optimized** — title tokens first, then top 3 skill
   tokens, then domain.
2. **Balanced** — title + 2 differentiators + domain or company.
3. **Strong personal-brand** — positioning statement, fewer raw keywords,
   same role legibility.

Keep each ≤ 220 characters (LinkedIn truncates beyond that on most
surfaces). Never stuff keywords.

#### About — full rewrite

Structure:

1. Who I am (1 sentence — current title + domain + years)
2. What I specialize in (2–3 sentences — role + scope)
3. Core technical strengths (4–6 bullets, action → tech → outcome)
4. Domain expertise (2–3 bullets — verticals, business problems solved)
5. Architecture / scale (2–3 bullets — system-level work)
6. Leadership / ownership (2 bullets — mentoring, hiring, cross-functional)
7. Selected achievements (3–4 bullets — quantified wherever truthful)
8. What I am looking for (1 sentence — target role + market)

Use only evidence from the user's actual experience. Where a metric would
strengthen a bullet but is unknown, write `[ADD METRIC IF AVAILABLE]` and
say what metric would help (latency p99, MAU, requests/sec, $, %).

#### Experience — per-position rewrite

For each relevant position:

- **Current version** — paste what the profile shows now.
- **Problems** — what's weak (vague verbs, no outcome, no scale, no
  technology, no domain).
- **Improved version** — bullets using
  `Action → Technology → Scope → Business/technical outcome`,
  preferring `Designed and led X using Y, resulting in Z.` over
  `Responsible for X and Y.`

Do not fabricate metrics. If a metric is missing and the user has it, mark
`[ADD METRIC IF AVAILABLE]` and name the metric that would help.

### Phase 8 — Skills optimization

Three lists:

**Keep** — skills that are highly relevant and supported.

**Add** — for every recommended skill:

```text
Skill:
Why:
Evidence in profile:
Where to reinforce it (Headline / About / Experience / where):
Priority: HIGH | MEDIUM | LOW
```

**Remove / deprioritize** — only skills that are irrelevant, outdated, too
generic, redundant, or distracting for the target role. Never recommend
removing a skill merely because it isn't a keyword.

### Phase 9 — Hidden experience extraction

This is the most-leveraged phase. For every Experience bullet, list what is
**explicit**, **strongly implied**, and **unsupported**:

```text
User wrote: "Built payment infrastructure using Stripe Treasury."

Explicit:        Stripe, Payments, Payment Infrastructure
Strongly implied: Fintech, Banking APIs, Embedded Finance, API Integration
Unsupported:     SOC 2, PCI compliance, fraud detection
```

Only the first two buckets feed recommendations. Anything in the third
bucket gets flagged `[VERIFY WITH USER]` — never added silently.

### Phase 10 — Job-description alignment

For each optional job description the user provided, produce:

```text
Job:
Company:

Match: XX%
Strong matches: ...
Missing: ...
Weakly represented: ...
Keywords to reinforce: ...
Experience that should be rewritten: ...
Suggested headline: ...
Suggested About modifications: ...
```

Then identify which parts of the rewrite are **master-profile** (true for
every target role) vs. **per-job** (only swap for one application).

### Phase 11 — Action plan

#### Do today — ≤ 5 actions
1. Replace headline
2. Rewrite About
3. Rewrite current job description
4. Reorder top 3 skills
5. Add the top missing-but-supported architecture skill

#### Do this week
- Add Featured project(s)
- Request 2 recommendations from former colleagues
- Add quantified achievements to the current role
- Improve the 2nd-most-recent role description

#### Optional — lower-impact
- Add Licenses & Certifications
- Refine Featured section visuals
- Add Volunteer / Languages if blank

---

## Final output — always finish with this exact skeleton

```markdown
# Executive Summary

### Current positioning
<one paragraph>

### Target positioning
<one paragraph>

### Biggest gap
<one sentence>

### Biggest hidden strength
<one sentence>

### Highest ROI changes
1. ...
2. ...
3. ...
4. ...
5. ...

# Recruiter Discoverability

| Search area      | Current | Target | Gap |
| ---------------- | ------: | -----: | --: |
| Job titles       |         |        |     |
| Technical skills |         |        |     |
| Architecture     |         |        |     |
| Cloud            |         |        |     |
| Domain           |         |        |     |
| Seniority        |         |        |     |
| Leadership       |         |        |     |

# Competitive Findings
<numbered, severity-tagged, in priority order>

# Exact Profile Changes

## Headline
<3 versions>

## About
<full rewrite>

## Current Position
<before / after>

## Skills
<keep / add / remove>

# 30-Day Improvement Plan
<do today / do this week / optional>

# Important limitations
- verified LinkedIn behavior: ...
- observed competitor patterns: ...
- inference: ...
- recommendation (not measured): ...
```

---

## Ethical guardrails — never violate

- ❌ Keyword stuffing — repeating the same token across Headline + About +
  every Experience entry.
- ❌ Fake skills, fake titles, fake companies, fabricated dates.
- ❌ Fabricated metrics — mark `[ADD METRIC IF AVAILABLE]` instead.
- ❌ Fake certifications or course completions.
- ❌ Misleading experience — inflating scope, dropping titles, lying about
  seniority.
- ❌ Bypassing `authwall` / login walls / CAPTCHAs / rate limits.
- ❌ Automating Connect / Follow / Endorse / Message / Recommend actions.
- ❌ Claiming "this will make LinkedIn rank you higher" — say "these changes
  should improve clarity and discoverability of relevant skills and
  experience, based on observable LinkedIn Recruiter behavior".

The single goal: **make the user's real qualifications easier for recruiters
and LinkedIn's matching systems to find and understand.**

---

## Self-check before delivering

Run through this list — if any answer is "no", fix the deliverable before
returning it.

- [ ] Every skill recommended is backed by evidence in the user's
      Experience / About / Featured (or marked `[VERIFY WITH USER]`).
- [ ] No metric is fabricated; gaps are marked `[ADD METRIC IF AVAILABLE]`.
- [ ] Headline is ≤ 220 characters and reads naturally, not stuffed.
- [ ] About ≤ 2,600 characters (LinkedIn's cap) and contains no duplicate
      keyword spam.
- [ ] All seven Phase 5 scores have rubric + evidence + biggest-driver.
- [ ] Every Finding has all 9 fields (Problem, Evidence, Competitive
      evidence, Recruiter relevance, Severity, Recommended solution, Exact
      change, Where, New signals, Evidence required).
- [ ] The 30-Day plan has ≤ 5 "do today" items.
- [ ] "Important limitations" explicitly distinguishes verified /
      observed / inferred / recommended.
- [ ] chrome-bridge never clicked Connect / Follow / Endorse / Message.
- [ ] chrome-bridge never tried to bypass authwall / CAPTCHA / rate limits.
