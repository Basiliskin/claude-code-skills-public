# DOM / Network extraction patterns for LinkedIn profiles

These are the exact `executeScript` and `readNetworkRequests` recipes used in
Phase 1. They are written to be pasted into the chrome-bridge tools with
minimal editing. Every snippet targets selectors that are stable on LinkedIn's
Voyager SPA as of 2026 — if a snippet returns `[]`, the page is still
loading, the section isn't there, or LinkedIn has changed the markup; rerun
after a `scrollPage` + small wait, then fall back to `getPageText`.

> **Convention:** all `executeScript` calls return JSON. The snippets below
> already wrap their output in `JSON.stringify(...)` so the result is a
> single string you can paste into a profile record.

---

## 1. Confirm the URL actually resolved to a profile

Before reading anything, make sure the page isn't an authwall, signup, or
search-result redirect.

```js
JSON.stringify({
  href: window.location.href,
  pathname: window.location.pathname,
  title: document.title,
  isProfile: /^\/in\/[^\/]+\/?$/.test(window.location.pathname),
  bodyHasAuthwall: !!document.querySelector('.authwall, [data-test-authwall]'),
})
```

If `isProfile === false` or `bodyHasAuthwall === true`, **stop** and report
the URL + the gate. Do not try to bypass.

---

## 2. Pull the top-of-profile identity block

```js
JSON.stringify({
  name: document.querySelector('h1.text-heading-xlarge, h1[data-anonymize="person-name"]')?.innerText?.trim(),
  headline: document.querySelector('.text-body-medium.break-words, div[data-anonymize="headline"]')?.innerText?.trim(),
  location: document.querySelector('.text-body-small.inline.t-black--light.break-words, span[data-anonymize="location"]')?.innerText?.trim(),
  connectionDegree: document.querySelector('.dist-value, span.distance-badge')?.innerText?.trim(),
  followerCount: document.querySelector('[data-test-followers-count]')?.innerText?.trim(),
})
```

---

## 3. Expand every "…see more" before reading the About / Experience sections

LinkedIn truncates long text. Use `clickElement` (synthetic events can be
flaky) or, more reliably, `executeScript` to click all of them at once:

```js
(() => {
  let expanded = 0;
  document.querySelectorAll('button.inline-show-more-text__button, button[aria-label*="see more" i]').forEach(b => {
    try { b.click(); expanded++; } catch {}
  });
  return JSON.stringify({ expanded });
})()
```

Wait ~1.5s after expansion, then re-run the relevant read snippet.

---

## 4. About section

```js
JSON.stringify({
  about: document.querySelector('section[data-section="summary"] .pv-shared-text-with-see-more span[aria-hidden="true"], div.display-flex.ph5.pv3 > div > div > div > span')?.innerText?.trim()
      ?? document.querySelector('section:has(h2:has-text("About"))')?.innerText?.trim(),
})
```

If the selector chain returns `null`, fall back to:

```js
JSON.stringify({
  about: (() => {
    const h = [...document.querySelectorAll('h2')].find(h => /about/i.test(h.innerText));
    return h?.closest('section')?.innerText?.replace(/^About\n?/i, '').trim();
  })(),
})
```

---

## 5. Experience — every position in one pass

```js
(() => {
  const items = [...document.querySelectorAll('section[data-section="experience"] > div > div > ul > li, section:has(h2:has-text("Experience")) ul > li')];
  return JSON.stringify(items.map(li => ({
    title:        li.querySelector('div[data-anonymize="job-title"], .t-bold span[aria-hidden="true"]')?.innerText?.trim(),
    company:      li.querySelector('span.t-normal span[aria-hidden="true"], .t-14.t-normal span[aria-hidden="true"]')?.innerText?.trim(),
    dateRange:    li.querySelector('span.t-14.t-normal.t-black--light span, .pv-entity__date-range span:nth-child(2)')?.innerText?.trim(),
    location:     li.querySelector('.pv-entity__location span:nth-child(2), .t-14.t-normal.t-black--light:nth-of-type(2)')?.innerText?.trim(),
    description:  li.querySelector('.pv-shared-text-with-see-more span[aria-hidden="true"], div[data-test-description]')?.innerText?.trim(),
  })));
})()
```

---

## 6. Education

```js
(() => {
  const items = [...document.querySelectorAll('section[data-section="educations"] > div > div > ul > li, section:has(h2:has-text("Education")) ul > li')];
  return JSON.stringify(items.map(li => ({
    school:  li.querySelector('div[data-anonymize="school"], .t-bold span[aria-hidden="true"]')?.innerText?.trim(),
    degree:  li.querySelector('span.t-14.t-normal, .pv-entity__degree-name span')?.innerText?.trim(),
    dates:   li.querySelector('.pv-entity__dates span:nth-child(2), span.t-14.t-black--light span')?.innerText?.trim(),
  })));
})()
```

---

## 7. Skills — name + endorsement count

LinkedIn loads the full skills list behind "Show all 87 skills". The first
call returns the top-3; click "Show all" first, then:

```js
(() => {
  const items = [...document.querySelectorAll('section[data-section="skills"] ul > li, section:has(h2:has-text("Skills")) ul > li')];
  return JSON.stringify(items.map(li => ({
    skill:       li.querySelector('div[data-anonymize="skill"], .t-bold span[aria-hidden="true"]')?.innerText?.trim(),
    endorsements: li.querySelector('span.t-14.t-black--light, .pv-skill-count')?.innerText?.trim(),
  })));
})()
```

To force the "Show all" pane open before extracting:

```js
(() => {
  const btn = [...document.querySelectorAll('button')].find(b => /show all \d+ skills/i.test(b.innerText));
  if (btn) btn.click();
  return JSON.stringify({ clicked: !!btn });
})()
```

Then `getPageText` the skills section as a backstop.

---

## 8. Featured section

```js
(() => {
  const items = [...document.querySelectorAll('section[data-section="featured"] > div > div > ul > li, section:has(h2:has-text("Featured")) ul > li')];
  return JSON.stringify(items.map(li => ({
    title: li.querySelector('div.t-bold span[aria-hidden="true"], .pv-featured-entity__title')?.innerText?.trim(),
    kind:  li.querySelector('span.t-14.t-black--light, .pv-featured-entity__sub-title')?.innerText?.trim(),
    href:  li.querySelector('a')?.href,
  })));
})()
```

---

## 9. Recommendations count + (when visible) authors

```js
(() => {
  const receivedLink = [...document.querySelectorAll('a')].find(a => /recommendations received/i.test(a.innerText));
  const givenLink    = [...document.querySelectorAll('a')].find(a => /recommendations given/i.test(a.innerText));
  return JSON.stringify({
    receivedCount: receivedLink?.innerText?.match(/\d+/)?.[0],
    givenCount:    givenLink?.innerText?.match(/\d+/)?.[0],
  });
})()
```

---

## 10. Detect "Open to Work", "Creator mode", pronouns

These are the badges that change how the headline is read by recruiters.

```js
JSON.stringify({
  openToWork:    !!document.querySelector('img[alt*="Open to work" i], [data-test-open-to-work]'),
  creatorMode:   !!document.querySelector('[data-test-creator-mode-tag], .pv-creator-mode-tag'),
  pronouns:      document.querySelector('[data-anonymize="pronouns"], span.pronouns')?.innerText?.trim(),
  services:      [...document.querySelectorAll('.pv-services-marketing__item')].map(e => e.innerText.trim()),
})
```

---

## 11. Pull Voyager / GraphQL payloads from the network buffer

LinkedIn's profile HTML is mostly empty; the real data sits in
`/voyager/api/...` GraphQL responses. After a profile loads, scan the
buffer for the profile fetch and decode the embedded JSON:

```js
// Run AFTER readNetworkRequests has captured the recent Voyager frames.
// Find the entries in your notes, then for the most recent profile-fetch frame:

const frame = <paste a readNetworkRequests entry whose URL matches
               /voyager\/api\/graphql\/.*Profile|IdentityDashProfiles/ here>;

// The response body preview is in `frame.body` (≤ 4096 bytes — that's a
// preview, the full body is larger). To get the full body for the most
// recent profile-fetch, use executeScript to fetch it directly from the
// page's own authenticated context:

const url = frame.url;
fetch(url, { credentials: 'include' })
  .then(r => r.json())
  .then(j => JSON.stringify({
    title:        j?.data?.identityDashProfilesByMemberIdentity?.elements?.[0]?.title,
    headline:     j?.data?.identityDashProfilesByMemberIdentity?.elements?.[0]?.headline,
    summary:      j?.data?.identityDashProfilesByMemberIdentity?.elements?.[0]?.summary,
    skills:       j?.data?.identityDashProfilesByMemberIdentity?.elements?.[0]?.skills?.map(s => s.name),
    fullName:     j?.data?.identityDashProfilesByMemberIdentity?.elements?.[0]?.fullName,
    location:     j?.data?.identityDashProfilesByMemberIdentity?.elements?.[0]?.locationName,
  }))
```

> **Caveat:** the exact Voyager field paths shift across deployments. If the
> path returns `undefined`, log the top-level keys of `j.data` (or
> `j.included`) and walk the new shape — the audit doesn't depend on the
> exact key names, only on extracting the same fields (title, headline,
> summary, skills, experience, education) regardless of how LinkedIn
> currently names them.

---

## 12. "Scroll until stable" for infinite-scroll sections

```js
(async () => {
  let last = 0;
  for (let i = 0; i < 25; i++) {
    window.scrollTo(0, document.body.scrollHeight);
    await new Promise(r => setTimeout(r, 600));
    const h = document.body.scrollHeight;
    if (h === last) break;
    last = h;
  }
  window.scrollTo(0, 0);
  return JSON.stringify({ stableAt: last });
})()
```

Always re-run this **before** re-running the section-specific snippets —
otherwise Featured, Recommendations, and Honors / Awards may not be in the
DOM yet.

---

## 13. Capture screenshot for the audit log

```text
mcp__chrome-bridge__captureTab   (no args)
```

Save the resulting PNG alongside the profile record under
`notes/profiles/<slug>.png`. LinkedIn sometimes shows banners ("limited
profile", "Open to Work", "Creator mode") that are easier to verify
visually than by parsing selectors.
