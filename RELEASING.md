# Publishing a Data-Preserving Update via GitHub Releases

Every update installed with the **same package name (`com.ibrahimkhalil.salah`)** and the **same signing keystore** updates **in-place** on Android and **keeps 100% of user data** (Salah logs, Qaza tracker, custom Adhan times, bookmarks, Tasbih counts, and settings).

## 1. Bump the Version
Open `app.json` and increment:
- `"version"`: e.g. `"1.0.0"` → `"1.1.0"`
- `"android.versionCode"`: e.g. `1` → `2` *(must always increase for Android in-place updates)*

## 2. Build the Signed APK (Same Keystore Every Time)
Run EAS Build so Expo automatically signs every release with your single cloud keystore:
```bash
npx eas-cli@latest build --platform android --profile production
```
Download the generated `.apk` file once the build finishes (e.g. `salah-v1.1.0.apk`).

> **Important:** Do **not** sign releases with a different debug/local keystore, or Android will refuse to install over the existing app and ask the user to uninstall first (which would erase data).

## 3. Publish a GitHub Release
1. Push your commit and go to: `https://github.com/tech-ibrahimkhalil/Salah/releases/new`
2. Set **Tag version** to `v1.1.0` (must match `app.json` `"version"` with a leading `v`).
3. Write clear release notes under **Describe this release** — users will see these notes directly inside the in-app **Update Modal**.
4. **Attach the `.apk` file** as a release asset.
5. Click **Publish release**.

Once published:
- Existing users automatically receive an **update notification** on their next background check (or instantly via **Settings → Check for Updates**).
- Tapping **Update Now** downloads the APK and opens Android's native installer directly over the current app — preserving all user data automatically.
