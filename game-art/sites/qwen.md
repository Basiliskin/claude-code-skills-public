# Qwen

URL: `https://chat.qwen.ai/`

## Steps

1. `navigateTo` the URL.
2. Signed in when the page shows a chat input and the account avatar, not a "Log in" button.
3. Start a new chat and switch it to image generation mode (a mode button or menu near the input) before typing.
4. `typeText` the prompt, `sendKeys` Enter.
5. `waitFor` the generated image in the newest reply; allow up to ~90 s. Then `captureTab` in element mode on it.
6. Limit or refusal: the reply has text and no image. Report that text word for word.

## Size line

Qwen often offers an aspect ratio picker in image mode; pick 1:1 for `512x512` and the widest landscape option for `1024x500`. If there is no picker, use the same words as in [gemini.md](gemini.md). Always add: "Solid flat background, no checkerboard, no border, no watermark."

## Learned

Write selectors and quirks that worked here after each run (date + what). Remove a line when it stops working.
