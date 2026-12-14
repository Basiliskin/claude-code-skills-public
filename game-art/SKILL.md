---
name: game-art
description: Make game art (store icon, store banner, promo pictures, in-game look ideas) with Gemini or Qwen through the nimvarya browser tool, one asset at a time, with every reply ending in the exact next command to run.
disable-model-invocation: true
---

# game-art

Interactive art making for the game in the current folder. The **art list** (`art/art.json` in the game repo) is the single source of truth: the style guide, every asset, every try, what is chosen. Read it at the start of every run and write it back before you reply. Its format is in [STATE.md](STATE.md).

## Commands

The user types `/game-art` plus optional words. Match the words to one branch; with no words, work out the next step from the art list (see **Next step**).

| Command | Branch |
|---|---|
| `/game-art` | Status + next step |
| `/game-art list` | **Draft**: draft the style guide and asset list |
| `/game-art ok` | **Approve**: approve the draft (style guide and list) |
| `/game-art fix <what>` | **Approve**: change the draft as told, show it again |
| `/game-art make <id>` | **Generate** on Gemini |
| `/game-art try-qwen <id>` | **Generate** on Qwen |
| `/game-art redo <id>, <change>` | Save the change into the asset's notes, then **Generate** on the site of the last try |
| `/game-art saved <id>` | **Review**: after a hand save (only when `saveImage` failed) |
| `/game-art keep <id> [vN]` | **Keep**: mark a try as chosen (latest by default) |
| `/game-art add <id>, <description>` | Add one asset to the list |

## Draft

1. Read the game's look from its own sources: the design doc, the color constants, the drawing code for each thing on screen, the glossary, the current app icon. Write down the real hex colors and the real shapes.
2. Write the **style guide**: 4–8 short lines (background, palette with hex, line and glow treatment, faces/expression, flat vs textured, what to avoid). Every prompt starts with it.
3. Write the **asset list**. Two kinds:
   - `store`: Play Store icon 512×512 (solid, no see-through), feature graphic 1024×500 (solid), promo picture. Store screenshots are real game captures, so they stay off this list.
   - `idea`: one entry per thing drawn on screen that the user wants re-imagined (towers, core, pickups, units). These are look references for later redrawing in code; they never ship as files.
   Each asset gets an `id`, `kind`, target `size`, and a 1–3 line `description` built from what the code says the thing is and does.
4. Write `art/art.json` with `approved: false`, show the style guide and list as a short table, stop.

Done when: every on-screen thing the user named and every store item has an entry, every description cites something real from the code or docs.

## Approve

Nothing goes to a site until `approved` is `true`. On `fix`, edit and show the draft again; on `ok`, set `approved: true`.

## Generate

1. **Preflight**, in order, stopping at the first failure with the exact fix:
   - `approved` is `true`.
   - `mcp__nimvarya__ping` answers. Fix: "start the relay: `cd ~/workspace/nimvarya && npm run relay`, then rerun the same command."
   - The site page shows a signed-in chat (see the site file). Fix: "sign in to <site> in Chrome, then rerun." You never sign in for the user.
2. **Build the prompt**: style guide + asset description + every note in order + the size line from the site file. Background is the game's background color (solid) unless the asset says otherwise.
3. **Drive the site** following [sites/gemini.md](sites/gemini.md) or [sites/qwen.md](sites/qwen.md): open, type, send, wait for the picture, `captureTab` the picture so you can see it.
4. One attempt per command. On a refusal, a limit message, or a page you cannot read, stop and report it word for word with the next commands (`try-qwen <id>`, or "continue tomorrow").
5. Record the try in the art list: `v` = next number, `site`, `prompt`, `file` = `art/<kind>/<id>-v<N>.png`, `saved: false`.
6. **Save** with `mcp__nimvarya__saveImage`: `selector` = the generated `<img>` (see the site file), `path` = the absolute path of `file`, `overwrite` left false. Create the `art/<kind>/` folder first; the tool never creates folders. On success, go straight on to **Review**.
7. If `saveImage` fails or is missing from the tool list, report its `reason` and fall back to saving by hand: "In Chrome, open the background nimvarya tab, right-click the picture → Save Image As → `<absolute path>`", then **Next:** `/game-art saved <id>`. If the tool is missing, add: "restart Claude Code so it picks up the new nimvarya tools."

## Review

1. Check the file exists at the recorded path; if not, say where it was expected and stop.
2. Open it with Read to look at it. Set `saved: true`.
3. Say in one or two lines how it matches the style guide and description, and what is off.

## Keep

1. Set the asset's `chosen` to that version.
2. For `store` assets, make the final file `art/<kind>/<id>.png` at the exact target size with `sips` on a copy (scale the short side to fit, then center-crop), and keep the original try untouched. Check the result with `sips -g pixelWidth -g pixelHeight`.
3. `idea` assets get no final file; the chosen try is the reference.

## Next step

Every reply ends with a **Next:** line holding 1–3 exact, ready-to-type commands, the most useful first. Pick from the art list:

- no art list → `/game-art list`
- `approved: false` → `/game-art ok` · `/game-art fix <what>`
- a try with `saved: false` → `/game-art saved <id>`
- a saved try not yet chosen → `/game-art keep <id>` · `/game-art redo <id>, <change>` · `/game-art try-qwen <id>`
- assets with no tries → `/game-art make <first such id>`
- a `store` asset chosen → also mention: `/android-release` to put it on the store page
- an `idea` asset chosen → also mention: "ask me to redraw `<thing>` in code to match `art/idea/<id>-vN.png`"

Open the reply with a one-line status: `Style guide approved · 2 of 9 chosen · <what just happened>`.

## Boundaries

This skill writes only inside `art/`. Putting art on the store page is `/android-release`; redrawing the game in code is a separate coding request with before/after screenshots. Both are suggested in **Next:**, never done here.
