import { useSettings } from '@/src/context/SettingsContext';
import type { AppLanguage } from '@/src/types';

export interface AppStrings {
  // Bottom Tabs
  tabSalah: string;
  tabQuran: string;
  tabDuas: string;
  tabQibla: string;
  tabSettings: string;

  // Home
  appName: string;
  nextPrayer: string;
  inLabel: string;
  atLabel: string;
  previewAdhan: string;
  adhanActiveSuffix: string;
  todaysPrayerTimes: string;
  qibla: string;
  tasbih: string;
  quran: string;
  hijri: string;
  ramadan: string;
  sahriIftar: string;
  names99: string;
  asmaHusna: string;
  zakat: string;
  calculator: string;
  khatam: string;
  plan30Day: string;
  hadith40: string;
  hadith40Sub: string;
  umrahHajj: string;
  umrahHajjSub: string;
  learnQuranTitle: string;
  learnQuranSub: string;
  adhkarTitle: string;
  adhkarSub: string;
  kalimasTitle: string;
  kalimasSub: string;
  purityTab: string;
  tajweedLabel: string;
  translitLabel: string;
  sleepTimerLabel: string;
  ayyamAlBeed: string;
  moonAdjust: string;
  ramadanHomeTitle: string;
  ramadanHomeSub: string;
  modeAuto: string;
  modeShow: string;
  modeHide: string;
  salahGuide: string;
  dailyReflection: string;
  surahsCountLabel: string;
  dhikrLabel: string;

  // Quran
  quranBannerEyebrow: string;
  quranBannerTitle: string;
  quranBannerSub: string;
  continueReading: string;
  modeSurahs: string;
  modeHafezi: string;
  modeMadinah: string;
  searchSurahPlaceholder: string;
  searchAyahPlaceholder: string;
  scopeSurahs: string;
  scopeAyahs: string;
  all114: string;
  meccan: string;
  medinan: string;
  bookmarked: string;
  qariHeader: string;
  ayahSearchHint: string;
  noSurahsFound: string;
  noAyahsFound: string;

  // Duas
  duasBannerEyebrow: string;
  duasBannerTitle: string;
  duasBannerSub: string;
  translationLanguage: string;
  searchDuaPlaceholder: string;
  catAll: string;
  catFavorites: string;
  catMyDuas: string;
  addDua: string;
  addPersonalDua: string;
  noMyDuasTitle: string;
  noMyDuasSub: string;

  // Tools
  toolsTitle: string;
  toolsSub: string;
  toolQibla: string;
  toolTasbih: string;
  toolCalendar: string;

  // Settings
  settingsTitle: string;
  settingsSub: string;
  sectionLanguageReading: string;
  appLanguageTitle: string;
  appLanguageSub: string;
  readingThemeTitle: string;
  readingThemeSub: string;
  themeDefault: string;
  themeSepia: string;
  themeAmoled: string;
  sectionMuezzin: string;
  sectionPrayerAlerts: string;
  sectionReminders: string;
  preAdhanTitle: string;
  preAdhanSub: string;
  off: string;
  jumuahKahfTitle: string;
  jumuahKahfSub: string;
  stickyBarTitle: string;
  stickyBarSub: string;
  sectionAppearance: string;
  sectionQuranStorage: string;
  sectionUpdates: string;
}

const EN_STRINGS: AppStrings = {
  tabSalah: 'Salah',
  tabQuran: 'Quran',
  tabDuas: 'Duas',
  tabQibla: 'Qibla',
  tabSettings: 'Settings',

  appName: 'Salah',
  nextPrayer: 'NEXT PRAYER',
  inLabel: 'IN',
  atLabel: 'at',
  previewAdhan: 'Preview Adhan',
  adhanActiveSuffix: 'Adhan',
  todaysPrayerTimes: 'Today’s Prayer Times',
  qibla: 'Qibla',
  tasbih: 'Tasbih',
  quran: 'Quran',
  hijri: 'Hijri',
  ramadan: 'Ramadan',
  sahriIftar: 'Sahri/Iftar',
  names99: '99 Names',
  asmaHusna: 'Asma Husna',
  zakat: 'Zakat',
  calculator: 'Calculator',
  khatam: 'Khatam',
  plan30Day: '30-Day Plan',
  hadith40: '40 Hadith',
  hadith40Sub: 'Imam An-Nawawi',
  umrahHajj: 'Umrah & Hajj',
  umrahHajjSub: 'Step-by-Step',
  learnQuranTitle: 'Learn Quran',
  learnQuranSub: 'Noorani Qaida, Tajweed & Quiz',
  adhkarTitle: 'Adhkar',
  adhkarSub: 'Morning & Evening',
  kalimasTitle: '6 Kalimas',
  kalimasSub: 'Audio & Meaning',
  purityTab: 'Purity',
  tajweedLabel: 'Tajweed',
  translitLabel: 'Pronunciation',
  sleepTimerLabel: 'Sleep',
  ayyamAlBeed: 'Ayyam al-Beed (White Days)',
  moonAdjust: 'Moon',
  ramadanHomeTitle: 'Ramadan Card on Home',
  ramadanHomeSub: 'Auto-shows during Ramadan, or show/hide anytime',
  modeAuto: 'Auto',
  modeShow: 'Show',
  modeHide: 'Hide',
  salahGuide: 'Salah Guide',
  dailyReflection: 'Daily Reflection',
  surahsCountLabel: '114 Surahs',
  dhikrLabel: 'dhikr',

  quranBannerEyebrow: 'AL-QUR’AN AL-KARIM',
  quranBannerTitle: 'Quran & Tilawat',
  quranBannerSub: '114 Surahs Offline • Hafezi & Madinah',
  continueReading: 'CONTINUE READING',
  modeSurahs: 'Surahs',
  modeHafezi: 'Hafezi 15L',
  modeMadinah: 'Madinah',
  searchSurahPlaceholder: 'Search Surah by name, meaning, or number...',
  searchAyahPlaceholder: 'Search 6,236 Ayahs (EN, বাংলা, Arabic)...',
  scopeSurahs: 'Surahs (114)',
  scopeAyahs: 'Ayahs (6,236)',
  all114: 'All (114)',
  meccan: 'Meccan',
  medinan: 'Medinan',
  bookmarked: 'Bookmarked',
  qariHeader: 'QARI (TILAWAT RECITER)',
  ayahSearchHint: 'Type 2+ letters in English, বাংলা, or Arabic to search all 6,236 Ayahs offline.',
  noSurahsFound: 'No Surahs found',
  noAyahsFound: 'No matching Ayahs found',

  duasBannerEyebrow: 'HISN AL-MUSLIM',
  duasBannerTitle: 'Duas & Adhkar',
  duasBannerSub: 'authentic supplications with translation & counter',
  translationLanguage: 'Translation Language',
  searchDuaPlaceholder: 'Search Dua by topic, phrase, or source...',
  catAll: 'All',
  catFavorites: 'Favorites',
  catMyDuas: 'My Duas',
  addDua: 'Add',
  addPersonalDua: 'Add Personal Dua',
  noMyDuasTitle: 'No personal Duas yet',
  noMyDuasSub: 'Save your favorite Duas, family prayers, or notes offline right here.',

  toolsTitle: 'Islamic Tools',
  toolsSub: 'Qibla direction, Digital Tasbih & Hijri calendar',
  toolQibla: 'Qibla',
  toolTasbih: 'Tasbih',
  toolCalendar: 'Calendar',

  settingsTitle: 'Settings',
  settingsSub: 'Adhan studio, prayer calculation & reading preferences',
  sectionLanguageReading: 'LANGUAGE & READING COMFORT',
  appLanguageTitle: 'App Language',
  appLanguageSub: 'Switch menus, tabs & headings between English and বাংলা',
  readingThemeTitle: 'Quran Reading Theme',
  readingThemeSub: 'Eye-comfort paper mode for Surah & Hafezi Mushaf readers',
  themeDefault: 'Default',
  themeSepia: 'Sepia',
  themeAmoled: 'AMOLED',
  sectionMuezzin: 'MUEZZIN ADHAN VOICE',
  sectionPrayerAlerts: '5 DAILY PRAYER ALERTS',
  sectionReminders: 'SMART REMINDERS',
  preAdhanTitle: 'Pre-Adhan Reminder',
  preAdhanSub: 'Gentle alert before prayer for Wudu & preparation',
  off: 'Off',
  jumuahKahfTitle: 'Friday Surah Al-Kahf Reminder',
  jumuahKahfSub: 'Every Friday at 09:00 AM • Read Surah Kahf & send Durood',
  stickyBarTitle: 'Prayer Notification Bar',
  stickyBarSub: 'Keep today’s prayer schedule pinned silently (Android)',
  sectionAppearance: 'APPEARANCE',
  sectionQuranStorage: 'QURAN & STORAGE',
  sectionUpdates: 'APP UPDATES',
};

const BN_STRINGS: AppStrings = {
  tabSalah: 'নামাজ',
  tabQuran: 'কুরআন',
  tabDuas: 'দোয়া',
  tabQibla: 'কিবলা',
  tabSettings: 'সেটিংস',

  appName: 'সালাহ',
  nextPrayer: 'পরবর্তী নামাজ',
  inLabel: 'বাকি',
  atLabel: 'সময়',
  previewAdhan: 'আজান শুনুন',
  adhanActiveSuffix: 'আজান',
  todaysPrayerTimes: 'আজকের নামাজের সময়সূচি',
  qibla: 'কিবলা',
  tasbih: 'তাসবীহ',
  quran: 'কুরআন',
  hijri: 'হিজরী',
  ramadan: 'রমজান',
  sahriIftar: 'সেহরি/ইফতার',
  names99: '৯৯ নাম',
  asmaHusna: 'আসমাউল হুসনা',
  zakat: 'যাকাত',
  calculator: 'ক্যালকুলেটর',
  khatam: 'খতম',
  plan30Day: '৩০ দিন প্ল্যান',
  hadith40: '৪০ হাদিস',
  hadith40Sub: 'ইমাম নববী (রহ.)',
  umrahHajj: 'উমরাহ ও হজ্জ',
  umrahHajjSub: 'ধাপে ধাপে গাইড',
  learnQuranTitle: 'কুরআন শিক্ষা',
  learnQuranSub: 'নূরানী কায়দা, তাজবীদ ও কুইজ',
  adhkarTitle: 'আযকার',
  adhkarSub: 'সকাল ও সন্ধ্যা',
  kalimasTitle: '৬ কালিমা',
  kalimasSub: 'উচ্চারণ ও অর্থসহ',
  purityTab: 'অযু-গোসল',
  tajweedLabel: 'তাজবীদ',
  translitLabel: 'উচ্চারণ',
  sleepTimerLabel: 'স্লিপ',
  ayyamAlBeed: 'আইয়ামে বীয (নফল রোজা)',
  moonAdjust: 'চাঁদ',
  ramadanHomeTitle: 'হোমে রমজান কার্ড',
  ramadanHomeSub: 'রমজান এলে অটো চালু হবে, যেকোনো সময় লুকাতে পারবেন',
  modeAuto: 'অটো',
  modeShow: 'দেখান',
  modeHide: 'লুকান',
  salahGuide: 'নামাজের নিয়ম',
  dailyReflection: 'দৈনিক স্মরণ',
  surahsCountLabel: '১১৪ সূরা',
  dhikrLabel: 'জিকির',

  quranBannerEyebrow: 'আল-কুরআনুল কারীম',
  quranBannerTitle: 'কুরআন ও তেলাওয়াত',
  quranBannerSub: '১১৪ সূরা অফলাইন • হাফেজি ও মদীনা মুসহাফ',
  continueReading: 'যেখান থেকে শেষ করেছিলেন',
  modeSurahs: 'সূরা',
  modeHafezi: 'হাফেজি ১৫-লাইন',
  modeMadinah: 'মদীনা',
  searchSurahPlaceholder: 'সূরার নাম, অর্থ বা নম্বর দিয়ে খুঁজুন...',
  searchAyahPlaceholder: '৬,২৩৬ আয়াতে খুঁজুন (বাংলা, EN, আরবি)...',
  scopeSurahs: 'সূরা (১১৪)',
  scopeAyahs: 'আয়াত (৬,২৩৬)',
  all114: 'সব (১১৪)',
  meccan: 'মাক্কী',
  medinan: 'মাদানী',
  bookmarked: 'বুকমার্ক',
  qariHeader: 'কারী (তেলাওয়াতকারী)',
  ayahSearchHint: 'সম্পূর্ণ ৬,২৩৬ আয়াত অফলাইনে খুঁজতে বাংলা, ইংরেজি বা আরবিতে কমপক্ষে ২টি অক্ষর লিখুন।',
  noSurahsFound: 'কোনো সূরা পাওয়া যায়নি',
  noAyahsFound: 'কোনো মিল থাকা আয়াত পাওয়া যায়নি',

  duasBannerEyebrow: 'হিসনুল মুসলিম',
  duasBannerTitle: 'দোয়া ও আজকার',
  duasBannerSub: 'সহীহ দোয়া, বাংলা ও ইংরেজি অর্থ ও কাউন্টারসহ',
  translationLanguage: 'অনুবাদের ভাষা',
  searchDuaPlaceholder: 'বিষয় বা শব্দ দিয়ে দোয়া খুঁজুন...',
  catAll: 'সব',
  catFavorites: 'পছন্দ',
  catMyDuas: 'আমার দোয়া',
  addDua: 'যোগ করুন',
  addPersonalDua: 'ব্যক্তিগত দোয়া যোগ করুন',
  noMyDuasTitle: 'এখনো কোনো ব্যক্তিগত দোয়া নেই',
  noMyDuasSub: 'আপনার পছন্দের দোয়া, পরিবারের জন্য মুনাজাত বা নোট অফলাইনে সংরক্ষণ করুন।',

  toolsTitle: 'ইসলামিক টুলস',
  toolsSub: 'কিবলা দিক, ডিজিটাল তাসবীহ ও হিজরী ক্যালেন্ডার',
  toolQibla: 'কিবলা',
  toolTasbih: 'তাসবীহ',
  toolCalendar: 'ক্যালেন্ডার',

  settingsTitle: 'সেটিংস',
  settingsSub: 'আজান, নামাজের হিসাব ও পড়ার পছন্দসমূহ',
  sectionLanguageReading: 'অ্যাপের ভাষা ও পড়ার থিম',
  appLanguageTitle: 'অ্যাপের ভাষা',
  appLanguageSub: 'পুরো অ্যাপের মেনু, ট্যাব ও শিরোনাম বাংলা বা ইংরেজি করুন',
  readingThemeTitle: 'কুরআন রিডিং থিম',
  readingThemeSub: 'চোখের আরামের জন্য সূরা ও হাফেজি মুসহাফে সেপিয়া বা অ্যামোলেড মোড',
  themeDefault: 'ডিফল্ট',
  themeSepia: 'সেপিয়া',
  themeAmoled: 'অ্যামোলেড',
  sectionMuezzin: 'মুয়াজ্জিন আজানের কণ্ঠ',
  sectionPrayerAlerts: '৫ ওয়াক্ত নামাজের অ্যালার্ট',
  sectionReminders: 'স্মার্ট রিমাইন্ডার',
  preAdhanTitle: 'আজানের আগে রিমাইন্ডার',
  preAdhanSub: 'অজু ও প্রস্তুতির জন্য আজানের আগে হালকা নোটিফিকেশন',
  off: 'বন্ধ',
  jumuahKahfTitle: 'শুক্রবার সূরা আল-কাহফ রিমাইন্ডার',
  jumuahKahfSub: 'প্রতি শুক্রবার সকাল ৯:০০টায় সূরা কাহফ ও দরুদের স্মরণ',
  stickyBarTitle: 'নোটিফিকেশন বারে নামাজের সময়',
  stickyBarSub: 'আজকের নামাজের সময়সূচি নীরবে নোটিফিকেশন বারে রাখুন (Android)',
  sectionAppearance: 'ডিসপ্লে ও থিম',
  sectionQuranStorage: 'কুরআন ও স্টোরেজ',
  sectionUpdates: 'অ্যাপ আপডেট',
};

export function getAppStrings(lang: AppLanguage): AppStrings {
  return lang === 'bn' ? BN_STRINGS : EN_STRINGS;
}

export function useAppStrings() {
  const { settings } = useSettings();
  const appLanguage = settings.appLanguage ?? 'en';
  return {
    t: getAppStrings(appLanguage),
    isBn: appLanguage === 'bn',
    appLanguage,
  };
}
