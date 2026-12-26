<div align="center">
  <img src="assets/images/icon.png" alt="Salah Logo" width="140" style="border-radius: 28px;" />

  # Salah

  **Call for Prayer, Call for Jannah**

  A modern, offline-first Islamic companion mobile & web app built with **React Native**, **Expo SDK 58**, and **TypeScript** — crafted in an **Emerald & Gold Sacred Geometry** theme with full **English** & **বাংলা (Bangla)** support.

  [![Expo SDK 58](https://img.shields.io/badge/Expo-SDK%2058-064E3B?style=flat-square&logo=expo&logoColor=E5C158)](https://expo.dev)
  [![React Native](https://img.shields.io/badge/React%20Native-0.88-064E3B?style=flat-square&logo=react&logoColor=E5C158)](https://reactnative.dev)
  [![TypeScript](https://img.shields.io/badge/TypeScript-Strict-064E3B?style=flat-square&logo=typescript&logoColor=E5C158)](https://www.typescriptlang.org)
  [![Platform](https://img.shields.io/badge/Platform-Android%20%7C%20iOS%20%7C%20Web-E5C158?style=flat-square&labelColor=064E3B)](https://github.com/tech-ibrahimkhalil/Salah)

  ### 🌐 [Open Live Web / iPhone PWA App](https://tech-ibrahimkhalil.github.io/Salah/)
  ### 📥 [Download Latest Android APK (GitHub Releases)](https://github.com/tech-ibrahimkhalil/Salah/releases/latest)
  ### 📄 [View / Download Full App UI & Feature Preview (PDF)](docs/Salah-App-Preview.pdf)
</div>

---

## 📱 App UI Showcase

| Salah Home & Custom Adhan | Bilingual Quran (AR + EN + বাংলা) | Illustrated Salah Guide | 3D Qibla Compass |
| :---: | :---: | :---: | :---: |
| <img src="docs/screenshots/01-salah-home.png" width="210" alt="Salah Home" /> | <img src="docs/screenshots/02-quran-bilingual.png" width="210" alt="Bilingual Quran" /> | <img src="docs/screenshots/03-salah-guide.png" width="210" alt="Salah Guide" /> | <img src="docs/screenshots/04-qibla-3d.png" width="210" alt="3D Qibla Compass" /> |

| 3D Pearl Tasbih Counter | Salah / Qaza Analytics (W/M/Y) | Updates, Backup & Developer |
| :---: | :---: | :---: |
| <img src="docs/screenshots/05-tasbih-3d.png" width="220" alt="3D Tasbih" /> | <img src="docs/screenshots/06-calendar-overview.png" width="220" alt="Analytics Overview" /> | <img src="docs/screenshots/07-settings-developer.png" width="220" alt="Settings & Developer" /> |

> Want a clean printable overview? Open **[`docs/Salah-App-Preview.pdf`](docs/Salah-App-Preview.pdf)** (5-page A4 Emerald & Gold showcase) directly in GitHub's PDF viewer.

---

## ✨ Key Features

### 🕌 5× Daily Prayer Times & Custom Per-Waqt Adhan
- **Offline astronomical calculation** via `adhan` for **37+ global cities**, live **GPS auto-detect**, or manual latitude/longitude.
- **11 Calculation Methods** (Karachi, MWL, Umm al-Qura, ISNA, Egyptian, Dubai, Kuwait, Qatar, Singapore, Turkey, Tehran) & **Hanafi / Shafi‘i** Asr school support.
- **Per-Waqt Custom Adhan Time**: Tap any prayer row to switch between **Auto**, **Minute Offset (`-60m` to `+90m`)**, or **Fixed Local Masjid Time** (e.g., lock Dhuhr to `12:45 PM`). Changes immediately sync across the live countdown, in-app Adhan watcher, and 7-day scheduled notifications.
- **4 Muezzin Adhan Voices**: Makkah (Al-Haram — bundled offline), Madinah (An-Nabawi — bundled offline), Al-Aqsa, and Mishary Rashid Alafasy.
- Per-prayer alert modes (**Adhan** | **Vibrate** | **Silent**) + Android `alarmClock` notification delivery.
- **Permissions & Exact Alarm Check** in Settings: Live status badges and 1-tap shortcuts for Notifications, Adhan Sound & Vibration channels, Android 12+ Exact Alarms, Battery Optimization (Unrestricted), and GPS Location.

### 📖 Complete 114-Surah Digital Quran & Tilawat
- Full **114-Surah** directory with search, **Meccan / Medinan / Bookmarked** filters, and *Continue Reading* card.
- **Uthmani Arabic** + **English (Sahih International)** + **বাংলা (Muhiuddin Khan)** with instant **`EN` | `বাংলা` | `Both`** switcher (defaults to English).
- **Offline caching** in AsyncStorage (with Surahs 1, 112, 113, and 114 bundled offline out of the box).
- **5 Qaris** (Mishary Rashid Alafasy, Al-Husary, Maher Al-Muaiqly, Abdul Basit, Al-Minshawi) supporting both **full-Surah** and **verse-by-verse auto-advancing Tilawat** with auto-scroll and a persistent Mini Audio Player.
- Adjustable Arabic font size (`A-` / `A+`), bookmarks, and language-aware copy.

### 🧎 Illustrated Salah Guide, Special Prayers & Prophetic Routine
- **Daily Rakat Chart**: Fajr, Dhuhr, Asr, Maghrib, Isha & Jumu‘ah breakdown (*Sunnat-e-Muakkadah, Fard, Ghayr-Muakkadah, Wajib, Nafl*), **Forbidden / Makruh times**, and **When to Recite Which Dua**.
- **13-Step Illustrated Walkthrough**: Minimalist Emerald & Gold SVG posture diagrams (from Niyyah & Takbir-e-Tahrima to Salam) with Arabic, EN/BN transliteration & meaning, and audio playback.
- **Rakat-by-Rakat Guide**: Interactive chip walkthrough for **2 Rakat**, **3 Maghrib**, **3 Witr (+ full Dua Qunoot)**, and **4 Rakat** (Fard vs Sunnah/Nafl).
- **9 Special & Occasional Prayers**: Jumu‘ah, Eid-ul-Fitr & Eid-ul-Adha, Salat al-Janazah (4-Takbir + adult/child Duas), Salat al-Istisqa (Rain), Eclipse (Kusuf/Khusuf), Istikhara, Hajah, Tawbah, and key Nafl prayers (Tahajjud, Ishraq, Duha, Awwabin, Tarawih).
- **24-Hour Prophetic Routine (নবীজীর ﷺ দৈনন্দিন আমল)**: 7-stage daily Sunnah timeline from Tahajjud to Sleep with authentic Duas, Hadith references & audio.

### 🤲 33+ Authentic Duas & Adhkar
- Curated from **Quran & Hisn al-Muslim** across 8 categories (*Morning & Evening, Salah, Masjid & Wudu, Sleep & Waking, Food & Drink, Travel & Protection, Distress & Forgiveness, Family & Guidance*).
- Arabic script + English & Bangla pronunciation & translation + **Audio listen button**, favorites, copy, and interactive repeat counter with haptics.

### 🧭 3D Qibla Compass, 3D Tasbih & Salah / Qaza Tracker
- **3D Metallic Gold & Emerald Qibla Compass**: Brushed gold bezel, recessed emerald sunburst dial, faceted compass rose, 3D isometric Kaaba cube, live magnetometer with alignment glow & haptic feedback (plus simulator mode on web).
- **3D Pearl Tasbih Counter**: 33 sculpted 3D spherical beads (glowing polished gold when counted, glossy dark-jade when uncounted), raised tactile emerald center dome with glass sheen, 6 Dhikr presets, persisted rounds & total count.
- **Hijri Calendar & Salah/Qaza Tracker**:
  - Monthly Hijri/Gregorian calendar with Jumu‘ah & White Days (13–15) highlights and **5-dot micro prayer bars** per day.
  - **Selected Day Logger**: Mark each prayer **On Time**, **Qaza Done**, or **Missed**, and log optional **Sunnah / Wajib / Nafl Rakats**.
  - **Pending Qaza Tracker**: Tracks missed prayers with 1-tap **Mark Qaza Done**.
  - **Weekly / Monthly / Yearly Overview**: 4 KPI cards (Prayed On Time, Qaza Completed, Missed / Pending Fard Rakats, Total Rakats), stacked SVG bar charts, streak counter & per-prayer consistency bars.

### 🌙 Islamic Essentials & Sharing (`v1.2.0`)
- **Ramadan & Fasting Mode**: Sahri/Iftar live countdown, Sahri Niyyah & Iftar Dua (AR/EN/বাংলা + Audio), and interactive 30-day fasting tracker.
- **99 Names of Allah (Asma-ul-Husna)**: Complete 99 Names with Amiri Arabic calligraphy, EN/বাংলা transliteration, meanings, reflections, search & audio.
- **Zakat Calculator**: Supports **BDT (`৳`)**, **USD (`$`)**, and **SAR (`﷼`)**, Silver/Gold Nisab basis, Bhori/Gram units, editable rates & instant 2.5% calculation.
- **Khatam Quran Planner**: 15/30/60/90-day goal presets, daily & per-Salah page targets, quick `+4 Pages` / `+1 Para` counters, and 30-Para checklist.
- **Share Ayah / Dua Cards**: Emerald & Gold quote cards (native Share or PNG download on Web).
- **Nearby Masjid Finder**: 1-tap map search on the Qibla tab (`Google Maps` / `Apple Maps`).
- **Daily Morning Reflection Reminders**: Toggleable 7:30 AM Hadith/Ayah notification.
- **Backup & Restore**: Copy & restore JSON backups covering Salah logs, Qaza, Ramadan, Khatam, custom Adhan times & settings.

### 🔄 Data-Preserving GitHub Releases Auto-Updates
- Checks `GitHub Releases` automatically (every 6 hours) and manually via **Settings → Check for Updates**.
- Sends a local update notification when a new release (`v1.x.x`) is published.
- On **Android**, downloads the signed `.apk` and launches the native installer directly **in-place** using the same package ID (`com.ibrahimkhalil.salah`) & keystore — preserving **100% of Salah logs, Qaza records, custom Adhan times, bookmarks & settings**.
- Includes a 1-tap **Copy Backup** button to export user data as JSON anytime.

---

## 🚀 Quick Start (Local Development)

```bash
git clone https://github.com/tech-ibrahimkhalil/Salah.git
cd Salah
npm install

# Run on Android / iOS via Expo Go
npx expo start

# Run Web Preview
npx expo start --web
```

---

## 🏗️ Building Signed APKs & Publishing Updates

See **[`RELEASING.md`](RELEASING.md)** for the full 3-step workflow to bump versions, build a consistently signed APK with **EAS Build** (`eas.json`), and publish a GitHub Release so existing users receive automatic in-place update notifications.

---

## 🛠️ Tech Stack

| Layer | Technology |
| :--- | :--- |
| Framework | React Native `0.88` + Expo SDK `58` + Expo Router |
| Language | TypeScript (`strict: true`) |
| Prayer & Qibla Math | [`adhan`](https://github.com/batoulapps/adhan-js) (100% offline) |
| Audio & Speech | `expo-audio`, `expo-speech`, bundled Adhan MP3s |
| Notifications & Sensors | `expo-notifications`, `expo-location`, `expo-sensors`, `expo-haptics` |
| Graphics & Typography | `react-native-svg`, `expo-linear-gradient`, `Amiri`, `Noto Sans Bengali`, `Plus Jakarta Sans` |
| Storage & Updates | `AsyncStorage`, `expo-file-system`, `expo-intent-launcher`, GitHub Releases API |

---

## 👨‍💻 Developer

**Engr Ibrahim Khalil** — *Think Beyond Limits*

- **GitHub:** [github.com/tech-ibrahimkhalil](https://github.com/tech-ibrahimkhalil)
- **YouTube:** [@AutomationInsiderX](https://www.youtube.com/@AutomationInsiderX)
- **LinkedIn:** [linkedin.com/in/ibrahim-khalil-tech](https://www.linkedin.com/in/ibrahim-khalil-tech/)
- **Facebook:** [facebook.com/ibrahimkhalil.tech](https://www.facebook.com/ibrahimkhalil.tech)
- **Instagram:** [@ibrahim_khalil_tech](https://www.instagram.com/ibrahim_khalil_tech/)
- **X (Twitter):** [@ibrahim_kha_lil](https://x.com/ibrahim_kha_lil)
- **Telegram:** [t.me/superengineer](https://t.me/superengineer)
- **Blog:** [super-engineers.blogspot.com](https://super-engineers.blogspot.com/)
- **WhatsApp:** [+880 1741-412002](https://wa.me/8801741412002)
- **Email:** [tech.ibrahimkhalil@gmail.com](mailto:tech.ibrahimkhalil@gmail.com)

---

## 📄 License

**Free for Personal & Non-Commercial Use Only.**

All features of **Salah** are completely **free to download, install, use, and share** for personal, religious, community, and educational non-commercial purposes.

**Not for Sale or Commercial Use:** Selling, reselling, monetizing, white-labeling, or any commercial use of this app or its source code is **strictly prohibited** without prior written permission from the developer.

For commercial use or licensing inquiries, please contact **Engr Ibrahim Khalil**:
- Email: [tech.ibrahimkhalil@gmail.com](mailto:tech.ibrahimkhalil@gmail.com)
- WhatsApp: [+880 1741-412002](https://wa.me/8801741412002)
- Telegram: [t.me/superengineer](https://t.me/superengineer)

See the full terms in the [LICENSE](LICENSE) file.
