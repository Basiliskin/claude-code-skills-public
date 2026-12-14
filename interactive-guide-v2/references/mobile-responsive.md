# Mobile-responsive HTML output (Requirement 2)

**Binds the HTML / interactive-artifact output path only.** Nothing here applies to the Markdown-file or in-chat outputs.

**Load the `artifact-design` skill first, then apply this file.** This file is additive. It does not replace artifact-design and never re-specifies what artifact-design owns.

## Ownership split

| `artifact-design` owns — do not restate it here | This file owns |
|---|---|
| Palette: 4–6 named values, chosen neutrals, accent discipline | The 640px breakpoint and what reflows at it |
| Typeface pairing, type scale, weights, `text-wrap: balance`, ~65ch measure | The 16px body-text floor (a clamp on the scale's smallest step, not a replacement scale) |
| Layout concept and composition; flex/grid with `gap` over per-element margins | Minimum tap-target size |
| The theming mechanism: tokens on `:root`, redefined under `@media (prefers-color-scheme: dark)`, then under `:root[data-theme="dark"]` / `:root[data-theme="light"]` | Narrow-width behavior of the two objects unique to this skill — the Do/Don't pair and the Glossary table |
| `overflow-x: auto` on wide content's own container; `max-width: 100%` on images | Long-token overflow in prose and table cells |
| Motion restraint, `prefers-reduced-motion`, visible focus states | The verification procedure |

**On conflict, artifact-design wins** for any visual-design concern. This file wins only for the mechanics in its column.

## Hard constraints (read before writing any CSS)

These come from the Artifact publishing contract. Violating one produces a page that fails to render or fails to publish.

- **No external hosts of any kind.** No CDN scripts, no external stylesheets, no webfont URLs, no remote images, no `fetch`/XHR/WebSocket. Inline all CSS and JS; embed assets as `data:` URIs. A linked webfont fails silently into a fallback face.
- **Do not author the document skeleton.** The file is wrapped in `<!doctype html>…<head>…</head><body>` at publish time. Emit no `<!DOCTYPE>`, `<html>`, `<head>`, or `<body>` tags.
- **Therefore: do not write a `<meta name="viewport">` tag.** You do not own `<head>`; the wrapper supplies the viewport meta. The responsive baseline below is CSS-only by necessity. Adding a viewport meta yourself is a defect, not a safeguard.
- **A minimal CSS reset is already applied.** Do not re-reset.
- Fonts: system stacks, or a face inlined as a `@font-face` `data:` URI. Nothing fetched.
- Icons: inline SVG or `data:` URIs. No remote SVG, no icon font.

## CSS baseline — inline this block verbatim

Paste as one contiguous block inside your inline `<style>`. Colors come from artifact-design's tokens; this block references them and never defines a palette.

```css
/* ---- Requirement 2 baseline. Layers on artifact-design; defines no palette. ---- */

/* 1. Body-text floor. Never below 16px: iOS Safari zooms the page when a focused
      input's font is smaller, which yanks the layout sideways. */
body { font-size: clamp(1rem, 0.97rem + 0.15vw, 1.0625rem); line-height: 1.6; }
code, pre { font-size: 0.875rem; }               /* the floor for code, no lower */

/* 2. Long tokens must not push the page sideways. A wide <pre> is handled by its
      own scroll container (rule 4); this catches inline code, URLs, and long
      generic-heavy type names sitting inside prose or a table cell. */
p, li, td, th, dd { overflow-wrap: anywhere; }
code { white-space: normal; }                     /* never nowrap on inline code */

/* 3. Media never exceeds its column. */
img, svg, video, canvas { max-width: 100%; height: auto; }

/* 4. Wide content scrolls inside its own container, never the page body.
      Every <pre> and every <table> is wrapped in <div class="scroll-x">. */
.scroll-x { overflow-x: auto; -webkit-overflow-scrolling: touch; max-width: 100%; }
.scroll-x > pre, .scroll-x > table { margin: 0; }

/* 5. Tap targets. WCAG 2.2 SC 2.5.8 sets a 24x24 CSS px floor; 44x44 is the
      comfortable minimum this guide requires. Grow the box with padding, never
      by enlarging the font — that would fight artifact-design's type scale. */
button, summary, [role="button"], a.tap, .lang-switch > *, .theme-toggle {
  min-height: 44px;
  min-width: 44px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 0.5rem 0.75rem;
}
summary { cursor: pointer; list-style-position: inside; }

/* 6. Do/Don't pair: side by side on wide screens, stacked below the breakpoint.
      Implemented by changing grid-template-columns on the grid artifact-design
      already prescribes -- not by a separate layout mechanism. */
.pair { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
.pair > figure { margin: 0; min-width: 0; }       /* min-width:0 lets the child shrink */

/* 7. Glossary table: term column never wraps mid-word, meaning column wraps freely. */
.glossary { width: 100%; border-collapse: collapse; }
.glossary th, .glossary td { text-align: left; vertical-align: top; padding: 0.5rem 0.75rem; }
.glossary td:nth-child(1) { white-space: nowrap; }
.glossary td:nth-child(3) { min-width: 16ch; }

/* 8. The single breakpoint: everything multi-column collapses to one column. */
@media (max-width: 640px) {
  .pair { grid-template-columns: 1fr; }
  .glossary td:nth-child(1) { white-space: normal; }  /* nowrap would force scroll here */
}
```

### Required markup

Every helper class above needs its matching markup. These are the only three shapes you need.

Wide content — **every** `<pre>` and **every** `<table>`, without exception:

```html
<div class="scroll-x"><pre><code>…</code></pre></div>
<div class="scroll-x"><table class="glossary">…</table></div>
```

A Do/Don't pair. The `Don't` comes first so that when the grid collapses to one column, the reader meets the mistake before the fix:

```html
<div class="pair">
  <figure>
    <figcaption>❌ Don't — write the effect and the key separately</figcaption>
    <div class="scroll-x"><pre><code>…</code></pre></div>
  </figure>
  <figure>
    <figcaption>✅ Do — one transaction</figcaption>
    <div class="scroll-x"><pre><code>…</code></pre></div>
  </figure>
</div>
```

The ✅ / ❌ marker lives in the `figcaption`, never in column position alone — position disappears when the grid stacks.

A tap target that is a link rather than a button needs the `tap` class, since a bare `<a>` in prose must not be inflated to 44px:

```html
<a class="tap" href="#glossary">Glossary</a>
```

## Checklist

Ten items. Each is an observation, not a goal.

1. **No head tags authored.** The output contains no `<!DOCTYPE>`, `<html>`, `<head>`, `<body>`, or `<meta name="viewport">`.
2. **No external hosts.** Zero occurrences of `http://`, `https://`, or `//cdn` in any `src`, `href`, `@import`, or `url()`. Fonts are a system stack or an inlined `data:` URI.
3. **Breakpoint at 640px.** A `@media (max-width: 640px)` block exists and collapses every multi-column arrangement to one column.
4. **Body text ≥ 16px, line-height ≥ 1.5.** Code may sit at 0.875rem and no lower.
5. **Tap targets ≥ 44×44 CSS px.** Every `button`, `summary`, `[role="button"]`, `a.tap`, language switcher control, and theme toggle has a computed box of at least 44px in both dimensions.
6. **Media clamped.** `img, svg, video, canvas` carry `max-width: 100%`.
7. **Every `<pre>` and every `<table>` is inside a `.scroll-x` wrapper.** Count the `<pre>` and `<table>` tags; count the `.scroll-x` wrappers; the second is greater than or equal to the first.
8. **No horizontal page scroll.** At 360px and at 768px, `document.documentElement.scrollWidth <= document.documentElement.clientWidth`.
9. **Do/Don't pairs stack correctly.** Below 640px each pair is one column, `Don't` above `Do`, and the ✅ / ❌ marker is still visible in each `figcaption`.
10. **Theming works in both directions.** Setting `data-theme="dark"` on the root element produces the dark palette even when the OS preference is light, and `data-theme="light"` produces the light palette even when the OS preference is dark.

## Verification procedure

Run all four before delivering. Items 1–7 above are read off the source; these check the rendered result.

1. **Render at 360px, then at 768px.** 360px is the narrow end of common phones; 768px is the tablet boundary just above the breakpoint, which catches layouts that only work at the extremes.
2. **Assert no body scroll at both widths:**
   ```js
   const d = document.documentElement;
   console.assert(d.scrollWidth <= d.clientWidth, `body scrolls sideways: ${d.scrollWidth} > ${d.clientWidth}`);
   ```
3. **Assert tap targets:**
   ```js
   document.querySelectorAll('button, summary, [role="button"], a.tap').forEach(el => {
     const r = el.getBoundingClientRect();
     console.assert(r.width >= 44 && r.height >= 44, `tap target too small: ${el.textContent.trim()} ${r.width}x${r.height}`);
   });
   ```
4. **Toggle the theme both ways.** Set `document.documentElement.dataset.theme = 'dark'`, confirm the dark palette renders, then set it to `'light'` and confirm the light palette renders. Both must win over whatever the OS preference is. Testing only the OS-preference path leaves the toggle broken.

## If this file is absent

The HTML path falls back to `artifact-design` alone. The page will still be self-contained, themed, and reasonably fluid, but the eight mechanics in the ownership table above go unspecified — most visibly, Do/Don't pairs stay side by side at phone widths and become unreadable.
