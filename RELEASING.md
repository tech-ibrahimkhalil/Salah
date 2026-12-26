# Releasing Salah (Android & iOS)

Every Android update installed with the **same package name (`com.ibrahimkhalil.salah`)** and the **same signing keystore** updates **in-place** and **keeps 100% of user data** (Salah logs, Qaza tracker, custom Adhan times, bookmarks, Tasbih counts, and settings).

---

## Method A (Default) — Automated GitHub Actions APK Release

No local Android Studio, Java SDK, or Expo account is required. Pushing a `v*` tag triggers [`.github/workflows/release-apk.yml`](.github/workflows/release-apk.yml), which builds `salah-vX.Y.Z.apk` on GitHub's free Ubuntu runner and publishes it to **GitHub Releases** alongside `docs/Salah-App-Preview.pdf`.

### 1. Bump the Version
Open `app.json` and increment:
- `"version"`: e.g. `"1.0.0"` → `"1.1.0"`
- `"android.versionCode"`: e.g. `1` → `2` *(must always increase for Android in-place updates)*

### 2. Commit, Push & Tag
```bash
git add app.json
git commit -m "chore: bump version to 1.1.0"
git push origin main

git tag v1.1.0
git push origin v1.1.0
```
GitHub Actions will automatically build the APK (~10–15 minutes) and create/publish the **GitHub Release** for `v1.1.0`. You can also trigger a build manually from **Actions → Release Android APK → Run workflow**.

### 3. Permanent Release Keystore (Recommended Before `v1.1.0+`)
If no keystore secrets are configured, the workflow falls back to Expo's default signing so `v1.0.0` builds with zero setup. **Before shipping updates to existing users**, generate one permanent release keystore so every future APK shares the exact same signature (required for data-preserving in-place updates):

1. Generate a keystore locally (once):
   ```bash
   keytool -genkeypair -v -storetype PKCS12 -keystore salah-release.keystore \
     -alias salah-key -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Base64-encode the keystore:
   - **PowerShell (Windows):**
     ```powershell
     [Convert]::ToBase64String([IO.File]::ReadAllBytes("salah-release.keystore")) | Set-Clipboard
     ```
   - **macOS/Linux:**
     ```bash
     base64 -w 0 salah-release.keystore
     ```
3. Add these **4 repository secrets** at **GitHub → Settings → Secrets and variables → Actions**:
   - `ANDROID_KEYSTORE_BASE64` — Base64 string of `salah-release.keystore`
   - `KEYSTORE_PASSWORD` — keystore password
   - `KEY_ALIAS` — e.g. `salah-key`
   - `KEY_PASSWORD` — key password

> **Keep a safe offline backup** of `salah-release.keystore` and its passwords. Never commit the `.keystore` file to Git.

Once a release is published:
- Existing users automatically receive an **update notification** on their next background check (or instantly via **Settings → Check for Updates**).
- Tapping **Update Now** downloads the APK and opens Android's native installer directly over the current app — preserving all user data automatically.

---

## Method B — Expo EAS Cloud Build (Optional)

If you prefer Expo's managed cloud signing instead of GitHub Actions:
1. Log in to Expo: `npx eas-cli@latest login`
2. Build a signed Android APK:
   ```bash
   npx eas-cli@latest build --platform android --profile production
   ```
3. Download the generated `.apk` and attach it manually at `https://github.com/tech-ibrahimkhalil/Salah/releases/new` under tag `vX.Y.Z`.

---

## iOS Distribution Options

Apple does **not** allow direct `.ipa` downloads from GitHub Releases to install on standard iPhones. Here are the available options:

1. **TestFlight / App Store (Official Native iOS Install)**
   - Requires a paid **Apple Developer Program** account (`$99/yr`).
   - Run `npx eas-cli@latest build --platform ios --profile production` (EAS builds on cloud macOS — no Mac required locally).
   - Submit via `npx eas-cli@latest submit --platform ios` to distribute through TestFlight or the App Store.
2. **Expo Go (Free — Development / Preview)**
   - Run `npx expo start` and scan the QR code with the **Expo Go** app on iPhone (best for personal testing).
3. **Web App / PWA (Free — All iPhone Users)**
   - Export the static web bundle (`npx expo export --platform web`) and host `dist/` on GitHub Pages, Vercel, or Netlify so iOS users can open **Salah** in Safari and tap **Share → Add to Home Screen**.
