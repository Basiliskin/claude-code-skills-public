---
name: android-release
description: Build, sign, publish and maintain an Android app on Google Play, including its store listing. Use when the user asks to release, ship, upload, roll out, promote, or halt an Android build; bump versionCode/versionName; write release notes; edit the Play Store title, descriptions, icon, feature graphic, screenshots or translations; fill Play Console forms (Data safety, app content); update targetSdk or dependencies; or check Play compliance, crashes or reviews — via fastlane or a browser on Play Console.
---

# Android release & maintenance

Covers native Gradle projects (Kotlin/Java). For Flutter/React Native, run the same steps from the `android/` directory and bump the version in `pubspec.yaml` / `package.json` instead of Gradle.

Publishing uses **fastlane supply** (Google Play Developer API). If the project already uses Gradle Play Publisher (`com.github.triplet.play` plugin), use its tasks instead (`./gradlew publishReleaseBundle --track internal`, `./gradlew publishListing`) and keep everything else the same.

## Choosing API vs browser

| Task | Use |
|---|---|
| Upload builds, tracks, rollouts, release notes | fastlane (API) |
| Listing text, icon, feature graphic, screenshots, translations | fastlane (API) — see `reference/store-listing.md` |
| Data safety, app content declarations, content rating, policy status, vitals, reviews, custom listings, experiments, pricing | Browser — see `reference/play-console-browser.md` |
| No service account set up yet, or the user asks to "do it in the browser" | Browser for everything; still keep listing files in the repo |

Browser work uses whatever browser tools the session has (Claude in Chrome, Playwright MCP, …). Read `reference/play-console-browser.md` before the first browser step — it has the sign-in and confirmation rules.

## Hard rules

1. **Never upload to the `production` track, raise a rollout percentage, or promote a release without explicit confirmation from the user in this session.** Internal/closed tracks are fine once the user asked for a release.
2. **Never print, commit, or copy** keystores, keystore passwords, or the Play service-account JSON. They are read from env vars / files listed in `.gitignore`. If a secret appears in `git status` or a diff, stop and tell the user.
3. **versionCode must strictly increase** for every upload. Play rejects reuse, and a rejected upload cannot be "fixed" by re-uploading the same code.
4. **Never delete or overwrite the upload keystore.** Losing it means a key-reset request to Google.
5. **Store listing changes are public.** Show the text diff and changed images and get confirmation before pushing them (API) or clicking Save / Send for review (browser).
6. **In a browser, the user signs in.** Never type Google passwords or 2FA codes. Confirm before any button that commits, submits, publishes, or replies to a review.
7. Stop and ask on anything irreversible you aren't sure about (unpublishing, changing app signing, availability, pricing).

## First run in a repo

Check what exists before doing anything:

```bash
ls fastlane/ 2>/dev/null; cat fastlane/Appfile 2>/dev/null
grep -rn "versionCode\|versionName\|targetSdk\|compileSdk\|minSdk" app/build.gradle* gradle/libs.versions.toml 2>/dev/null
grep -n "signingConfigs" -A 12 app/build.gradle*
git check-ignore -v keystore.properties *.jks *.keystore play-service-account.json
```

If fastlane, signing, or the service account is missing, follow `reference/setup.md` with the user. Copy templates from `templates/` rather than writing from scratch.

## Release workflow

Create a task list and work through it:

1. **Preflight** — run `scripts/preflight.sh`. Fix anything it flags (dirty tree, targetSdk below requirement, missing secrets). Do not skip failures.
2. **Version bump** — `python3 scripts/bump_version.py [patch|minor|major]`. It increments versionCode by 1 and updates versionName in `app/build.gradle(.kts)` or `gradle.properties`. Show the user the new values.
3. **Release notes** — draft from `git log $(git describe --tags --abbrev=0)..HEAD --oneline`. Rewrite for end users (no commit hashes, no internal jargon), ≤500 characters per language. Write to `fastlane/metadata/android/<locale>/changelogs/<versionCode>.txt` for every locale folder that exists. Show the draft to the user.
4. **Test** — `./gradlew testReleaseUnitTest lintRelease`. Fix or report failures; don't upload a failing build.
5. **Build** — `./gradlew clean bundleRelease`. Output: `app/build/outputs/bundle/release/app-release.aab`. Verify it is signed: `jarsigner -verify app/build/outputs/bundle/release/app-release.aab`.
6. **Upload** — default to the internal track:
   `bundle exec fastlane android deploy_internal`
7. **Commit & tag** — `git commit -am "Release <versionName> (<versionCode>)"` and `git tag v<versionName>`. Ask before pushing.
8. **Report** — versionName, versionCode, track, and the next step (e.g. "promote to production at 10% when internal testing looks good").

## Promotion and rollout

| User intent | Command |
|---|---|
| Internal → closed/beta | `bundle exec fastlane android promote from:internal to:beta` |
| → production, staged | `bundle exec fastlane android promote from:beta to:production rollout:0.1` (confirm first) |
| Increase rollout | `bundle exec fastlane android rollout percent:0.5` (confirm first) |
| Full rollout | `bundle exec fastlane android rollout percent:1.0` (confirm first) |
| Halt bad rollout | `bundle exec fastlane android halt` — safe to run without waiting; then tell the user |

Suggested staged ladder: 10% → 25% → 50% → 100%, with at least a day between steps, checking crash rate (Android vitals) before each increase.

## Hotfix

Branch from the release tag (`git checkout -b hotfix/<ver> v<ver>`), fix, bump **patch** (versionCode still +1 over the highest ever uploaded, including ones on other tracks), then run the release workflow. If a bad production rollout is in progress, halt it first.

## Store listing

Texts, icon, feature graphic and screenshots for every locale live in `fastlane/metadata/android/` and are the source of truth. Short version (details in `reference/store-listing.md`):

1. `bundle exec fastlane android pull_listing` — sync from Console, commit any drift.
2. Edit files (or capture new screenshots); offer to update other locales.
3. `python3 scripts/validate_listing.py` (`--fix` strips alpha from screenshots).
4. Show the diff, get confirmation, then `bundle exec fastlane android push_listing` (`text:true` or `images:true` to limit).

## Maintenance tasks

See `reference/maintenance.md` for: yearly targetSdk upgrades, dependency updates, Play policy checks (data safety, permissions, 16 KB page size), and reviewing crashes and reviews. When the user asks for a "health check", run through its checklist and report findings as a short list ordered by urgency.

## Troubleshooting

See `reference/troubleshooting.md` for common Play API and signing errors.
