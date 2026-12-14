# Store listing: descriptions, images, screenshots

The listing is kept **in the repo** under `fastlane/metadata/android/`, so every change is reviewed as a git diff and pushed with one command. The Play Console is only the destination.

## Layout

```
fastlane/metadata/android/
  en-US/
    title.txt                  ≤ 30 chars
    short_description.txt      ≤ 80 chars
    full_description.txt       ≤ 4000 chars
    video.txt                  optional YouTube URL
    changelogs/<versionCode>.txt   ≤ 500 chars
    images/
      icon.png                 512×512, 32-bit PNG (alpha ok), ≤ 1 MB
      featureGraphic.png       1024×500, JPEG or 24-bit PNG (no alpha), ≤ 15 MB
      phoneScreenshots/        2–8 files
      sevenInchScreenshots/    0–8 (7" tablet)
      tenInchScreenshots/      0–8 (10" tablet)
      tvBanner.png, tvScreenshots/, wearScreenshots/   only if the app ships to those
  he-IL/
  ...
```

Screenshot rules: JPEG or 24-bit PNG (no alpha), each side 320–3840 px, long side ≤ 2× short side, ≤ 8 MB. For promotion eligibility, use ≥ 1080 px on the short side. Files upload in **filename order**, so prefix them `01_`, `02_`, …

Run `python3 scripts/validate_listing.py` after any change — it checks all of the above for every locale.

## Workflow: change the listing

1. **Sync first** if the Console may have been edited by hand since the last change:
   `bundle exec fastlane android pull_listing` → shows a `git diff`. Commit that as "Sync listing from Play Console" before editing so your change stays reviewable.
2. Edit the files. For text:
   - Keep the title ≤ 30 and avoid keyword stuffing, emoji, ALL CAPS, "best/#1/free" claims, and references to other apps — these violate Play metadata policy.
   - Short description: one concrete benefit, no calls to action like "Download now".
   - Full description: first 2–3 lines matter most (shown before "More"). Plain text; Play supports limited HTML (`<b>`, `<i>`, `<u>`, `<br>`).
3. **Translations**: when the user changes English text, ask whether to update other locales. If yes, translate naturally (not literally), keeping the same limits, and flag any locale where you are less confident so a native speaker can check.
4. Run `scripts/validate_listing.py`. Fix all errors.
5. Show the user the `git diff` for text and the list of changed images. **Get explicit confirmation** — listing changes go public once Google approves them.
6. Upload only what changed:
   - Text only: `bundle exec fastlane android push_listing text:true`
   - Images/screenshots only: `bundle exec fastlane android push_listing images:true`
   - Both: `bundle exec fastlane android push_listing`
7. Commit. If the app uses managed publishing, tell the user the changes are waiting in **Publishing overview** to be sent for review.

## Screenshots

Options, best first:

1. **Automated** (repeatable for every release and locale): fastlane `screengrab` with an instrumented test that walks key screens, or Compose Preview screenshot tests / Paparazzi for pure-UI shots. Output goes straight into `phoneScreenshots/`.
2. **From an emulator**: start an emulator at the target size, then for each screen
   `adb exec-out screencap -p > fastlane/metadata/android/en-US/images/phoneScreenshots/01_home.png`.
   Clean the status bar first: `adb shell settings put global sysui_demo_allowed 1` then
   `adb shell am broadcast -a com.android.systemui.demo -e command clock -e hhmm 0900` and
   `-e command battery -e level 100 -e plugged false` and `-e command notifications -e visible false`.
3. **User-supplied** images: copy into place and validate.

`adb screencap` PNGs often contain an alpha channel. `validate_listing.py --fix` strips alpha (needs Pillow: `pip install pillow`).

For marketing frames (device bezel + caption), generate them with a small script (Pillow or an HTML page rendered headless) rather than by hand, so every locale gets the same layout. Keep the raw captures in `screenshots-raw/` (gitignored if large) and write the framed output to the metadata folder.

## Icon and feature graphic

- Never alter the app's brand colours or logo on your own initiative; propose, show, then apply.
- Feature graphic: keep key content in the centre ~ 2/3; Play may crop edges and overlay a play button if `video.txt` is set.
- After replacing the icon in the listing, check it matches the in-app launcher icon (`mipmap-*/ic_launcher*`) — mismatches are a policy risk.

## What the API can't do

Custom store listings, store listing experiments (A/B tests), promotional content, pricing, and app content declarations are **not** handled by fastlane. Use the browser — see `reference/play-console-browser.md`.
