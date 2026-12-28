export type PrayerName = 'fajr' | 'sunrise' | 'dhuhr' | 'asr' | 'maghrib' | 'isha';

export type FardPrayerName = Exclude<PrayerName, 'sunrise'>;

export type PrayerAlertMode = 'adhan' | 'vibrate' | 'silent';

export type PrayerAdjustmentMode = 'auto' | 'offset' | 'fixed';

export interface PrayerTimeAdjustment {
  mode: PrayerAdjustmentMode;
  offsetMinutes: number; // -60 to +90
  fixedHour: number; // 0..23
  fixedMinute: number; // 0..59
}

export type PrayerLogStatus = 'unmarked' | 'prayed' | 'qaza' | 'missed';

export interface PrayerLogEntry {
  status: PrayerLogStatus;
  fardRakats: number;
  sunnahRakats: number;
  updatedAt: number;
}

export type DailySalahLog = Partial<Record<FardPrayerName, PrayerLogEntry>>;

export type ThemeMode = 'system' | 'light' | 'dark';

export type TranslationLanguage = 'en' | 'bn' | 'both';

export type AppLanguage = 'en' | 'bn';

export type ReadingTheme = 'default' | 'sepia' | 'amoled';

export type PreAdhanMinutes = 0 | 10 | 15;

export type AyahRepeatCount = 1 | 3 | 5 | 0; // 0 = infinite loop

export type RamadanHomeMode = 'auto' | 'show' | 'hide';

export type SleepTimerMode = 'off' | '15m' | '30m' | '60m' | 'end_of_surah';
export type PlaybackSpeed = 0.75 | 1 | 1.25 | 1.5;
export type AutoSilentDelayMin = 5 | 10 | 15;
export type AutoSilentDurationMin = 15 | 20 | 30 | 45;

export interface CustomDuaItem {
  id: string;
  title: string;
  arabic: string;
  transliteration: string;
  translation: string;
  createdAt: number;
}

export interface HadithItem {
  number: number;
  titleEn: string;
  titleBn: string;
  topicEn: string;
  topicBn: string;
  narratorEn: string;
  narratorBn: string;
  arabic: string;
  translationEn: string;
  translationBn: string;
  reference: string;
}

export interface HajjUmrahStep {
  step: number;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  rulingEn: string;
  rulingBn: string;
  detailsEn: string[];
  detailsBn: string[];
  dua?: {
    titleEn: string;
    titleBn: string;
    arabic: string;
    transliteration: string;
    translationEn: string;
    translationBn: string;
  };
}

export type MadhabKey = 'shafi' | 'hanafi';

export type CalculationMethodKey =
  | 'Karachi'
  | 'MuslimWorldLeague'
  | 'UmmAlQura'
  | 'NorthAmerica'
  | 'Egyptian'
  | 'Dubai'
  | 'Kuwait'
  | 'Qatar'
  | 'Singapore'
  | 'Turkey'
  | 'Tehran';

export type MuezzinId = 'makkah' | 'madinah' | 'alaqsa' | 'alafasy';

export type ReciterId = 'alafasy' | 'husary' | 'maher' | 'basit' | 'minshawi';

export interface UserLocation {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  source: 'gps' | 'city' | 'manual';
}

export interface BookmarkItem {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  arabicSnippet: string;
  createdAt: number;
}

export interface LastReadState {
  surahNumber: number;
  surahName: string;
  ayahNumber: number;
  updatedAt: number;
}

export interface TasbihState {
  presetId: string;
  count: number;
  rounds: number;
  total: number;
}

export interface AppSettings {
  location: UserLocation;
  calculationMethod: CalculationMethodKey;
  madhab: MadhabKey;
  muezzin: MuezzinId;
  prayerAlerts: Record<FardPrayerName, PrayerAlertMode>;
  prayerAdjustments: Record<FardPrayerName, PrayerTimeAdjustment>;
  defaultReciter: ReciterId;
  arabicFontSize: number;
  showTranslation: boolean;
  translationLanguage: TranslationLanguage;
  bookmarks: BookmarkItem[];
  lastRead: LastReadState | null;
  favoriteDuas: string[];
  tasbih: TasbihState;
  dailyReflectionReminder: boolean;
  appLanguage: AppLanguage;
  readingTheme: ReadingTheme;
  preAdhanMinutes: PreAdhanMinutes;
  jumuahKahfReminder: boolean;
  stickyPrayerBar: boolean;
  ayahNotes: Record<string, string>;
  customDuas: CustomDuaItem[];
  favoriteHadiths: number[];
  showTajweedColors?: boolean;
  showTransliteration?: boolean;
  hijriOffsetDays?: number;
  ramadanHomeMode?: RamadanHomeMode;
  duaCardOrder?: string[];
  homeQuickCardOrder?: string[];
  homeSectionOrder?: string[];
  adhanOverrideSilent?: boolean;
  fajrFadeIn?: boolean;
  prayerAutoSilentEnabled?: boolean;
  prayerAutoSilentDelayMin?: AutoSilentDelayMin;
  prayerAutoSilentDurationMin?: AutoSilentDurationMin;
}

export interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  numberOfAyahs: number;
  revelationType: 'Meccan' | 'Medinan';
  startingGlobalAyah: number;
}

export interface AyahItem {
  number: number; // global ayah number 1..6236
  numberInSurah: number;
  arabic: string;
  arabicIndoPak?: string;
  translation: string;
  translationBn?: string;
  juz: number;
  page: number;
}

export interface SurahDetail {
  number: number;
  name: string;
  englishName: string;
  englishNameTranslation: string;
  revelationType: 'Meccan' | 'Medinan';
  numberOfAyahs: number;
  ayahs: AyahItem[];
}

export type DuaCategory =
  | 'Morning & Evening'
  | 'Salah & After Prayer'
  | 'Masjid & Wudu'
  | 'Sleep & Waking'
  | 'Food & Drink'
  | 'Travel & Protection'
  | 'Distress & Forgiveness'
  | 'Family & Guidance'
  | 'Rabbana Duas'
  | 'Health & Shifa'
  | 'Rizq & Debt'
  | 'Daily Life'
  | 'Istikhara & Exam'
  | 'Graveyard & Grief'
  | 'Jumu‘ah & Salawat'
  | 'Prophets’ Duas';

export interface DuaItem {
  id: string;
  category: DuaCategory;
  title: string;
  arabic: string;
  transliteration: string;
  transliterationBn: string;
  translation: string;
  translationBn: string;
  reference: string;
  recommendedCount: number;
}

export interface PrayerScheduleItem {
  key: PrayerName;
  label: string;
  arabicLabel: string;
  time: Date;
  calculatedTime: Date;
  adjustmentTag: string | null;
  isFard: boolean;
  isCurrent: boolean;
  isNext: boolean;
  isPassed: boolean;
}

export interface CityPreset {
  city: string;
  country: string;
  latitude: number;
  longitude: number;
  recommendedMethod: CalculationMethodKey;
}

export interface MuezzinInfo {
  id: MuezzinId;
  name: string;
  origin: string;
  streamUrl: string;
  localAsset?: number;
  iosSoundFile?: string;
}

export interface ReciterInfo {
  id: ReciterId;
  name: string;
  style: string;
  origin: string;
  verseUrlTemplate: string;
  surahUrlTemplate: string;
}

export interface TasbihPreset {
  id: string;
  arabic: string;
  transliteration: string;
  translation: string;
  target: number;
}

export type PostureType =
  | 'standing'
  | 'takbir'
  | 'qiyam'
  | 'ruku'
  | 'qawmah'
  | 'sujood'
  | 'jalsa'
  | 'tashahhud'
  | 'salam_right'
  | 'salam_left';

export interface SalahRakatRow {
  key: string;
  nameEn: string;
  nameBn: string;
  arabic: string;
  sunnatBefore: string;
  fard: string;
  sunnatAfter: string;
  wajib: string;
  nafl: string;
  totalLabel: string;
  noteEn: string;
  noteBn: string;
}

export interface SalahStepItem {
  step: number;
  posture: PostureType;
  titleEn: string;
  titleBn: string;
  subtitleEn: string;
  subtitleBn: string;
  instructionEn: string;
  instructionBn: string;
  arabic: string;
  transliterationEn: string;
  transliterationBn: string;
  translationEn: string;
  translationBn: string;
  repeatNote?: string;
  surahAudioNumber?: number;
}

export interface RakatBreakdownItem {
  id: string;
  labelEn: string;
  labelBn: string;
  summaryEn: string;
  summaryBn: string;
  rakats: {
    rakatNum: number;
    titleEn: string;
    titleBn: string;
    reciteEn: string;
    reciteBn: string;
    endingEn: string;
    endingBn: string;
  }[];
  extraDua?: {
    titleEn: string;
    titleBn: string;
    arabic: string;
    transliterationEn: string;
    transliterationBn: string;
    translationEn: string;
    translationBn: string;
  };
}

export interface SpecialPrayerItem {
  id: string;
  titleEn: string;
  titleBn: string;
  arabicTitle: string;
  rulingEn: string;
  rulingBn: string;
  rakatsEn: string;
  rakatsBn: string;
  timeEn: string;
  timeBn: string;
  stepsEn: string[];
  stepsBn: string[];
  dua?: {
    titleEn: string;
    titleBn: string;
    arabic: string;
    transliterationEn: string;
    transliterationBn: string;
    translationEn: string;
    translationBn: string;
    reference: string;
  };
  extraDuas?: {
    titleEn: string;
    titleBn: string;
    arabic: string;
    transliterationEn: string;
    transliterationBn: string;
    translationEn: string;
    translationBn: string;
  }[];
}

export interface PropheticRoutineStage {
  id: string;
  timeEn: string;
  timeBn: string;
  titleEn: string;
  titleBn: string;
  icon: string;
  salahEn: string;
  salahBn: string;
  amolsEn: string[];
  amolsBn: string[];
  dua: {
    titleEn: string;
    titleBn: string;
    arabic: string;
    transliterationEn: string;
    transliterationBn: string;
    translationEn: string;
    translationBn: string;
    reference: string;
  };
}
