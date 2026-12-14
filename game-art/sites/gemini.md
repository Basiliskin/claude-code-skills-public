# Gemini

URL: `https://gemini.google.com/app`

## Steps

1. `navigateTo` the URL (opens the nimvarya background tab in the user's own Chrome profile).
2. Signed in when the page shows a chat input box and no "Sign in" button (`findElement` / `readPage`).
3. Start a new chat for every try, so earlier pictures don't steer the new one.
4. Find the prompt box, `typeText` the prompt, `sendKeys` Enter.
5. `waitFor` the generated image (an `<img>` in the newest reply); allow up to ~90 s. Then `captureTab` in element mode on it.
6. The picture is a `blob:` `<img>` that Gemini revokes soon after showing it; `saveImage` still reads it (verified in nimvarya horizon 18), so save right after the wait, before navigating away. The saved file is the size Gemini displayed, not necessarily its full original; **Keep** resizes anyway.
7. Limit or refusal: the reply has text and no image. Report that text word for word.

## Size line

Gemini rarely hits exact pixel sizes; ask for the shape and fix size on **Keep**:
- `512x512` → "Square image."
- `1024x500` → "Wide landscape image, about 2:1."
- Always add: "Solid flat background, no checkerboard, no border, no watermark."

## Learned

Write selectors and quirks that worked here after each run (date + what), so the next run skips the discovery. Remove a line when the site changes and it stops working.
- 2026-11-18: prompt box `div.ql-editor[contenteditable="true"]` (aria-label "Enter a prompt for Gemini"); `sendKeys` with text + Enter works. Starting from `/app` is already a new chat. Image: `model-response img.image.loaded` (blob:, 1024×1024 for square), showed up in ~5 s. `saveImage` returns WebP bytes; convert with `sips -s format png <f> --out <f>`.
- 2026-11-18: for icons Gemini drew a rounded "app tile" inside a lighter frame. Ask outright for "full-bleed, no inner tile or rounded square, background reaches every edge".
- To remove one detail and keep the rest, ask "Edit this image: remove …, keep everything else exactly the same" in the same chat. The new picture is the second `model-response img.image.loaded`; tag it with a data attribute through evaluatePage, then pass that selector to saveImage.
