# One-time setup

Walk the user through the steps that need the Play Console (Claude can't click them). Do the repo-side steps yourself.

## 1. Play Console (user does this)

1. The app must already exist in Play Console, and **the first AAB must be uploaded manually** through the web UI (the API can't create an app). Enrol in **Play App Signing** at that point — Google holds the app signing key; you keep only the upload key.
2. Create API access:
   - Google Cloud Console → create/select a project → enable **Google Play Android Developer API**.
   - IAM → Service accounts → create one → Keys → Add key → JSON. Download it.
   - Play Console → Users and permissions → Invite user → the service account email → grant app-level permissions: *Release to testing tracks*, *Release to production* (only if they want Claude to be able to promote), *View app information*.
   - Permissions can take up to 24h to propagate.
3. Save the JSON outside the repo, or at repo root as `play-service-account.json` **and** gitignored.

## 2. Upload keystore (if none exists)

```bash
keytool -genkeypair -v -keystore upload-keystore.jks -keyalg RSA -keysize 2048 \
  -validity 10000 -alias upload
```

Let the user type the passwords themselves. Tell them to back up the keystore and passwords in a password manager.

Create `keystore.properties` (gitignored):

```
storeFile=../upload-keystore.jks
storePassword=...
keyAlias=upload
keyPassword=...
```

## 3. Gradle signing config

Add to `app/build.gradle.kts` (adapt for Groovy). Falls back to env vars for CI:

```kotlin
import java.util.Properties

val keystoreProps = Properties().apply {
    val f = rootProject.file("keystore.properties")
    if (f.exists()) f.inputStream().use { load(it) }
}
fun secret(key: String, env: String) = keystoreProps.getProperty(key) ?: System.getenv(env)

android {
    signingConfigs {
        create("release") {
            secret("storeFile", "ANDROID_KEYSTORE_PATH")?.let { storeFile = file(it) }
            storePassword = secret("storePassword", "ANDROID_KEYSTORE_PASSWORD")
            keyAlias = secret("keyAlias", "ANDROID_KEY_ALIAS")
            keyPassword = secret("keyPassword", "ANDROID_KEY_PASSWORD")
        }
    }
    buildTypes {
        release {
            signingConfig = signingConfigs.getByName("release")
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
}
```

## 4. .gitignore

Ensure these lines exist:

```
keystore.properties
*.jks
*.keystore
play-service-account.json
fastlane/report.xml
```

## 5. fastlane

```bash
gem install bundler
cp -r <skill>/templates/fastlane ./fastlane
cp <skill>/templates/Gemfile ./Gemfile
bundle install
```

Edit `fastlane/Appfile` with the package name. Then pull existing store metadata so changelogs go in the right locale folders:

```bash
bundle exec fastlane supply init
```

Validate the connection: `bundle exec fastlane run validate_play_store_json_key json_key:play-service-account.json`.

## 6. Optional: CI

`templates/github-release.yml` builds and uploads to internal on a `v*` tag. The user must add repo secrets: `ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `ANDROID_KEY_PASSWORD`, `PLAY_SERVICE_ACCOUNT_JSON`.
