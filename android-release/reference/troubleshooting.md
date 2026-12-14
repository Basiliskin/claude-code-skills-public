# Troubleshooting

| Error | Cause | Fix |
|---|---|---|
| `Version code N has already been used` | versionCode reused on any track | Bump versionCode above the highest ever uploaded (check all tracks: `bundle exec fastlane run google_play_track_version_codes track:production`, repeat for beta/alpha/internal) |
| `The caller does not have permission` / 403 | Service account not invited in Play Console, missing app-level permission, or not propagated yet | Re-check Users & permissions; wait up to 24h after granting |
| `Package not found: com.x.y` | App never uploaded manually, or wrong package in Appfile | First upload must be via Play Console UI; check `package_name` |
| `APK/AAB signed with wrong key` | Built with a key other than the registered upload key | Use the original upload keystore. If lost, the user must request an upload key reset in Play Console → App integrity |
| `jarsigner: unsigned` | `signingConfig` not applied to release, or properties missing | Check `keystore.properties` exists and `signingConfig` is set in `buildTypes.release` |
| `Your app currently targets API level X ...` | targetSdk below current requirement | See maintenance.md → Upgrading targetSdk |
| `Changes cannot be sent for review automatically` | App has changes that require manual review submission (often after policy/listing changes) | Add `changes_not_sent_for_review: true` to the supply call, then the user submits in Play Console |
| `Only releases with status draft may be created on draft app` | App is still in draft (never published) | Upload with `release_status: "draft"`, user publishes from Console |
| `Track not found` | Closed track has a custom name | List tracks: `bundle exec fastlane run google_play_track_release_names track:<name>`; use the exact track ID |
| 16 KB page size warning | Native libs not 16 KB aligned | AGP ≥ 8.5.1, NDK ≥ r28, update libs that ship `.so` files |
| `Deobfuscation file too large` / missing mapping | R8 mapping not uploaded | supply uploads `mapping.txt` automatically if present at `app/build/outputs/mapping/release/mapping.txt`; pass `mapping:` explicitly otherwise |
