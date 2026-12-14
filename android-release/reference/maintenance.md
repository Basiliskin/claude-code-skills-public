# Maintenance

## Health check (run when asked, or before a release if it's been >3 months)

Report findings ordered by urgency: 🔴 blocks uploads / policy deadline, 🟡 should fix soon, 🟢 fine.

1. **targetSdk** — must meet the current Play requirement (see below). Check `targetSdk` and `compileSdk`.
2. **Dependencies** — `./gradlew dependencyUpdates` (ben-manes plugin) or check `gradle/libs.versions.toml` against latest stable. Flag AGP, Kotlin, AndroidX, Firebase, and anything with a known CVE.
3. **Play SDK Index / outdated SDKs** — Play Console → App content and Policy status flag SDK versions with policy or security issues. Ask the user to check, or check via the API if available.
4. **16 KB page size** — apps with native code (`.so` files) must support 16 KB pages for Android 15+ devices. Check: `unzip -l app-release.aab | grep '\.so$'`. If native libs exist, require NDK r28+ / AGP 8.5.1+ and verify alignment with `zipalign -c -P 16 -v 4 <apk>` on a universal APK from bundletool.
5. **Permissions** — list `<uses-permission>` in merged manifest (`app/build/intermediates/merged_manifests/release/`). Flag sensitive ones that need a Play declaration: `READ_MEDIA_*`, `ACCESS_BACKGROUND_LOCATION`, `QUERY_ALL_PACKAGES`, `MANAGE_EXTERNAL_STORAGE`, `SCHEDULE_EXACT_ALARM`, `USE_FULL_SCREEN_INTENT`, foreground service types.
6. **Data safety** — if new SDKs (analytics, ads, crash reporting) were added since last release, remind the user to update the Data safety form in Play Console.
7. **Vitals** — ask the user for (or read, if a tool is available) the crash rate and ANR rate. Play's bad-behaviour thresholds: user-perceived crash rate 1.09%, ANR rate 0.47%. Above these hurts store visibility.
8. **Reviews** — if `fastlane` has access, or the user pastes them, summarise recent 1–2★ reviews into themes with counts.
9. **Secrets hygiene** — `git log --all --oneline -- '*.jks' '*.keystore' 'keystore.properties' '*service-account*.json'` should be empty.

## Target SDK requirement

As of October 2026: **new apps and app updates must target API 36 (Android 16)**; existing apps below API 35 stop being shown to new users on newer devices. Wear OS / Automotive: API 35; TV / XR: API 34. Google raises this every year with an August 31 deadline — verify the current number at https://developer.android.com/google/play/requirements/target-sdk before telling the user a specific level, and update `MIN_TARGET_SDK` in `scripts/preflight.sh`.

### Upgrading targetSdk

1. Bump `compileSdk` and `targetSdk` together. Update AGP to a version that supports the new compileSdk.
2. Read the "behavior changes: apps targeting Android N" page for the new level and grep the codebase for each affected API.
3. Known API 35/36 items to check:
   - **Edge-to-edge is enforced** (API 35) and the opt-out is removed (API 36) — check every screen for content under system bars; use `WindowInsets` / `enableEdgeToEdge()`.
   - **Predictive back** is on by default (API 36) — replace `onBackPressed()` overrides with `OnBackPressedCallback`.
   - **Large screens** (API 36, sw ≥ 600dp) ignore orientation lock and resizability restrictions — test on a tablet / foldable emulator.
   - Foreground service type and timeout rules (`dataSync`, `mediaProcessing`).
4. Build, run tests, run on an emulator at the new API level, then release to internal for testing.

## Dependency updates

- Update in small groups (AGP+Gradle wrapper; Kotlin+Compose compiler; AndroidX; third-party), building and testing after each.
- Gradle wrapper: `./gradlew wrapper --gradle-version <ver>`.
- Read changelogs for major bumps; don't silently bump across a major version.
- Commit each group separately so regressions are easy to bisect.

## Store listing

See `store-listing.md`. Also worth checking in a health check: run `scripts/validate_listing.py`, and confirm screenshots still match the current UI (outdated screenshots hurt conversion and can be flagged as misleading).

## Vitals, reviews, policy

These have no fastlane support; use the browser — see `play-console-browser.md`.
