import {
  CalculationMethod,
  Coordinates,
  Madhab,
  PrayerTimes,
  Qibla,
  type CalculationParameters,
} from 'adhan';

import type {
  CalculationMethodKey,
  FardPrayerName,
  MadhabKey,
  PrayerName,
  PrayerScheduleItem,
  PrayerTimeAdjustment,
  UserLocation,
} from '@/src/types';

export const FARD_PRAYERS: FardPrayerName[] = ['fajr', 'dhuhr', 'asr', 'maghrib', 'isha'];

export const FARD_RAKATS: Record<FardPrayerName, number> = {
  fajr: 2,
  dhuhr: 4,
  asr: 4,
  maghrib: 3,
  isha: 4,
};

export const EXTRA_RAKAT_PRESETS: Record<FardPrayerName, number[]> = {
  fajr: [0, 2],
  dhuhr: [0, 2, 4, 6, 8],
  asr: [0, 4],
  maghrib: [0, 2, 4, 6],
  isha: [0, 2, 3, 5, 7, 9, 13],
};

export const DEFAULT_SINGLE_ADJUSTMENT: PrayerTimeAdjustment = {
  mode: 'auto',
  offsetMinutes: 0,
  fixedHour: 12,
  fixedMinute: 0,
};

export const DEFAULT_PRAYER_ADJUSTMENTS: Record<FardPrayerName, PrayerTimeAdjustment> = {
  fajr: { mode: 'auto', offsetMinutes: 0, fixedHour: 5, fixedMinute: 15 },
  dhuhr: { mode: 'auto', offsetMinutes: 0, fixedHour: 12, fixedMinute: 45 },
  asr: { mode: 'auto', offsetMinutes: 0, fixedHour: 16, fixedMinute: 0 },
  maghrib: { mode: 'auto', offsetMinutes: 0, fixedHour: 17, fixedMinute: 30 },
  isha: { mode: 'auto', offsetMinutes: 0, fixedHour: 19, fixedMinute: 0 },
};

export function applyPrayerAdjustment(baseTime: Date, adj?: PrayerTimeAdjustment): Date {
  if (!adj || adj.mode === 'auto') return baseTime;
  if (adj.mode === 'offset') {
    const clamped = Math.max(-60, Math.min(90, Math.round(adj.offsetMinutes)));
    return new Date(baseTime.getTime() + clamped * 60 * 1000);
  }
  const fixed = new Date(baseTime);
  fixed.setHours(adj.fixedHour, adj.fixedMinute, 0, 0);
  return fixed;
}

export function formatAdjustmentTag(adj?: PrayerTimeAdjustment): string | null {
  if (!adj || adj.mode === 'auto') return null;
  if (adj.mode === 'offset') {
    if (adj.offsetMinutes === 0) return null;
    return `${adj.offsetMinutes > 0 ? '+' : ''}${adj.offsetMinutes}m`;
  }
  return 'Custom';
}

export const KAABA_COORDS = {
  latitude: 21.4225,
  longitude: 39.8262,
};

export const CALCULATION_METHODS: {
  key: CalculationMethodKey;
  label: string;
  region: string;
}[] = [
  { key: 'Karachi', label: 'University of Islamic Sciences, Karachi', region: 'Bangladesh, Pakistan, India' },
  { key: 'MuslimWorldLeague', label: 'Muslim World League (MWL)', region: 'Europe, Far East, Global' },
  { key: 'UmmAlQura', label: 'Umm al-Qura University', region: 'Saudi Arabia & Gulf' },
  { key: 'NorthAmerica', label: 'ISNA (North America)', region: 'USA, Canada' },
  { key: 'Egyptian', label: 'Egyptian General Authority', region: 'Egypt, Africa, Levant' },
  { key: 'Dubai', label: 'Dubai', region: 'United Arab Emirates' },
  { key: 'Kuwait', label: 'Kuwait', region: 'Kuwait' },
  { key: 'Qatar', label: 'Qatar', region: 'Qatar' },
  { key: 'Singapore', label: 'MUIS Singapore', region: 'Singapore, Malaysia, Indonesia' },
  { key: 'Turkey', label: 'Diyanet (Turkey)', region: 'Turkey & Balkans' },
  { key: 'Tehran', label: 'Institute of Geophysics, Tehran', region: 'Iran' },
];

export const PRAYER_META: Record<
  PrayerName,
  { label: string; arabic: string; isFard: boolean }
> = {
  fajr: { label: 'Fajr', arabic: 'الفجر', isFard: true },
  sunrise: { label: 'Sunrise', arabic: 'الشروق', isFard: false },
  dhuhr: { label: 'Dhuhr', arabic: 'الظهر', isFard: true },
  asr: { label: 'Asr', arabic: 'العصر', isFard: true },
  maghrib: { label: 'Maghrib', arabic: 'المغرب', isFard: true },
  isha: { label: 'Isha', arabic: 'العشاء', isFard: true },
};

function buildCalculationParams(
  methodKey: CalculationMethodKey,
  madhabKey: MadhabKey
): CalculationParameters {
  let params: CalculationParameters;
  switch (methodKey) {
    case 'Karachi':
      params = CalculationMethod.Karachi();
      break;
    case 'UmmAlQura':
      params = CalculationMethod.UmmAlQura();
      break;
    case 'NorthAmerica':
      params = CalculationMethod.NorthAmerica();
      break;
    case 'Egyptian':
      params = CalculationMethod.Egyptian();
      break;
    case 'Dubai':
      params = CalculationMethod.Dubai();
      break;
    case 'Kuwait':
      params = CalculationMethod.Kuwait();
      break;
    case 'Qatar':
      params = CalculationMethod.Qatar();
      break;
    case 'Singapore':
      params = CalculationMethod.Singapore();
      break;
    case 'Turkey':
      params = CalculationMethod.Turkey();
      break;
    case 'Tehran':
      params = CalculationMethod.Tehran();
      break;
    case 'MuslimWorldLeague':
    default:
      params = CalculationMethod.MuslimWorldLeague();
      break;
  }
  params.madhab = madhabKey === 'hanafi' ? Madhab.Hanafi : Madhab.Shafi;
  return params;
}

export function getPrayerTimesForDate(
  location: UserLocation,
  date: Date,
  methodKey: CalculationMethodKey,
  madhabKey: MadhabKey
): PrayerTimes {
  const coords = new Coordinates(location.latitude, location.longitude);
  const params = buildCalculationParams(methodKey, madhabKey);
  return new PrayerTimes(coords, date, params);
}

export function getAdjustedPrayerTimesForDate(
  location: UserLocation,
  date: Date,
  methodKey: CalculationMethodKey,
  madhabKey: MadhabKey,
  adjustments?: Record<FardPrayerName, PrayerTimeAdjustment>
): Record<PrayerName, Date> {
  const base = getPrayerTimesForDate(location, date, methodKey, madhabKey);
  return {
    fajr: applyPrayerAdjustment(base.fajr, adjustments?.fajr),
    sunrise: base.sunrise,
    dhuhr: applyPrayerAdjustment(base.dhuhr, adjustments?.dhuhr),
    asr: applyPrayerAdjustment(base.asr, adjustments?.asr),
    maghrib: applyPrayerAdjustment(base.maghrib, adjustments?.maghrib),
    isha: applyPrayerAdjustment(base.isha, adjustments?.isha),
  };
}

export interface DailyScheduleResult {
  schedule: PrayerScheduleItem[];
  currentPrayer: PrayerName;
  nextPrayer: PrayerName;
  nextPrayerLabel: string;
  nextPrayerArabic: string;
  nextPrayerTime: Date;
  previousPrayerTime: Date;
  remainingMs: number;
  progress: number;
  isFriday: boolean;
}

export interface ExtraPrayerWindows {
  tahajjudStart: Date;
  tahajjudEnd: Date;
  ishraqStart: Date;
  ishraqEnd: Date;
  duhaStart: Date;
  duhaEnd: Date;
  makruhWindows: {
    key: 'sunrise' | 'zawal' | 'sunset';
    labelEn: string;
    labelBn: string;
    start: Date;
    end: Date;
    isActiveNow: boolean;
  }[];
  isMakruhNow: boolean;
}

export function getDailySchedule(
  location: UserLocation,
  now: Date,
  methodKey: CalculationMethodKey,
  madhabKey: MadhabKey,
  adjustments?: Record<FardPrayerName, PrayerTimeAdjustment>
): DailyScheduleResult {
  const todayBase = getPrayerTimesForDate(location, now, methodKey, madhabKey);
  const today = getAdjustedPrayerTimesForDate(location, now, methodKey, madhabKey, adjustments);
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(now.getDate() + 1);
  const tomorrow = getAdjustedPrayerTimesForDate(location, tomorrowDate, methodKey, madhabKey, adjustments);

  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(now.getDate() - 1);
  const yesterday = getAdjustedPrayerTimesForDate(location, yesterdayDate, methodKey, madhabKey, adjustments);

  const ordered: { key: PrayerName; time: Date; calculatedTime: Date }[] = [
    { key: 'fajr', time: today.fajr, calculatedTime: todayBase.fajr },
    { key: 'sunrise', time: today.sunrise, calculatedTime: todayBase.sunrise },
    { key: 'dhuhr', time: today.dhuhr, calculatedTime: todayBase.dhuhr },
    { key: 'asr', time: today.asr, calculatedTime: todayBase.asr },
    { key: 'maghrib', time: today.maghrib, calculatedTime: todayBase.maghrib },
    { key: 'isha', time: today.isha, calculatedTime: todayBase.isha },
  ];

  const nowMs = now.getTime();
  let nextIdx = ordered.findIndex((p) => p.time.getTime() > nowMs);
  let nextPrayer: PrayerName;
  let nextPrayerTime: Date;
  let previousPrayerTime: Date;
  let currentPrayer: PrayerName;

  if (nextIdx === -1) {
    // Past Isha -> next prayer is tomorrow's Fajr
    currentPrayer = 'isha';
    nextPrayer = 'fajr';
    nextPrayerTime = tomorrow.fajr;
    previousPrayerTime = today.isha;
  } else if (nextIdx === 0) {
    // Before Fajr -> still in yesterday's Isha
    currentPrayer = 'isha';
    nextPrayer = 'fajr';
    nextPrayerTime = today.fajr;
    previousPrayerTime = yesterday.isha;
  } else {
    currentPrayer = ordered[nextIdx - 1].key;
    nextPrayer = ordered[nextIdx].key;
    nextPrayerTime = ordered[nextIdx].time;
    previousPrayerTime = ordered[nextIdx - 1].time;
  }

  const totalInterval = Math.max(1, nextPrayerTime.getTime() - previousPrayerTime.getTime());
  const elapsed = Math.max(0, nowMs - previousPrayerTime.getTime());
  const remainingMs = Math.max(0, nextPrayerTime.getTime() - nowMs);
  const progress = Math.min(1, Math.max(0, elapsed / totalInterval));

  const isFriday = now.getDay() === 5;
  const schedule: PrayerScheduleItem[] = ordered.map((item) => {
    const isFard = PRAYER_META[item.key].isFard;
    const isJumuah = isFriday && item.key === 'dhuhr';
    return {
      key: item.key,
      label: isJumuah ? 'Jumu‘ah' : PRAYER_META[item.key].label,
      arabicLabel: isJumuah ? 'الجمعة' : PRAYER_META[item.key].arabic,
      time: item.time,
      calculatedTime: item.calculatedTime,
      adjustmentTag: isFard
        ? formatAdjustmentTag(adjustments?.[item.key as FardPrayerName])
        : null,
      isFard,
      isCurrent: item.key === currentPrayer && nextIdx !== 0,
      isNext: item.key === nextPrayer && nextIdx !== -1,
      isPassed: item.time.getTime() <= nowMs,
    };
  });

  const isNextJumuah = isFriday && nextPrayer === 'dhuhr' && nextIdx !== -1;

  return {
    schedule,
    currentPrayer,
    nextPrayer,
    nextPrayerLabel: isNextJumuah ? 'Jumu‘ah' : PRAYER_META[nextPrayer].label,
    nextPrayerArabic: isNextJumuah ? 'الجمعة' : PRAYER_META[nextPrayer].arabic,
    nextPrayerTime,
    previousPrayerTime,
    remainingMs,
    progress,
    isFriday,
  };
}

export function getExtraPrayerWindows(
  location: UserLocation,
  now: Date,
  methodKey: CalculationMethodKey,
  madhabKey: MadhabKey,
  adjustments?: Record<FardPrayerName, PrayerTimeAdjustment>
): ExtraPrayerWindows {
  const todayBase = getPrayerTimesForDate(location, now, methodKey, madhabKey);
  const today = getAdjustedPrayerTimesForDate(location, now, methodKey, madhabKey, adjustments);
  const tomorrowDate = new Date(now);
  tomorrowDate.setDate(now.getDate() + 1);
  const tomorrow = getAdjustedPrayerTimesForDate(location, tomorrowDate, methodKey, madhabKey, adjustments);
  const yesterdayDate = new Date(now);
  yesterdayDate.setDate(now.getDate() - 1);
  const yesterday = getAdjustedPrayerTimesForDate(location, yesterdayDate, methodKey, madhabKey, adjustments);

  const nowMs = now.getTime();
  // Choose tonight's or early-morning's last third of night
  const nightStart = nowMs < today.fajr.getTime() ? yesterday.maghrib : today.maghrib;
  const nightEnd = nowMs < today.fajr.getTime() ? today.fajr : tomorrow.fajr;
  const nightLen = Math.max(60 * 60 * 1000, nightEnd.getTime() - nightStart.getTime());
  const tahajjudStart = new Date(nightEnd.getTime() - nightLen / 3);
  const tahajjudEnd = new Date(nightEnd.getTime() - 60 * 1000);

  const ishraqStart = new Date(todayBase.sunrise.getTime() + 15 * 60 * 1000);
  const ishraqEnd = new Date(todayBase.sunrise.getTime() + 45 * 60 * 1000);
  const duhaStart = ishraqStart;
  const duhaEnd = new Date(todayBase.dhuhr.getTime() - 10 * 60 * 1000);

  const sunriseEnd = new Date(todayBase.sunrise.getTime() + 15 * 60 * 1000);
  const zawalStart = new Date(todayBase.dhuhr.getTime() - 10 * 60 * 1000);
  const zawalEnd = todayBase.dhuhr;
  const sunsetStart = new Date(todayBase.maghrib.getTime() - 15 * 60 * 1000);
  const sunsetEnd = todayBase.maghrib;

  const makruhWindows = [
    {
      key: 'sunrise' as const,
      labelEn: 'Sunrise (Forbidden)',
      labelBn: 'সূর্যোদয়ের সময় (নিষিদ্ধ)',
      start: todayBase.sunrise,
      end: sunriseEnd,
      isActiveNow: nowMs >= todayBase.sunrise.getTime() && nowMs < sunriseEnd.getTime(),
    },
    {
      key: 'zawal' as const,
      labelEn: 'Solar Noon / Zawal',
      labelBn: 'দ্বিপ্রহর / যাওয়াল (নিষিদ্ধ)',
      start: zawalStart,
      end: zawalEnd,
      isActiveNow: nowMs >= zawalStart.getTime() && nowMs < zawalEnd.getTime(),
    },
    {
      key: 'sunset' as const,
      labelEn: 'Sunset (Forbidden)',
      labelBn: 'সূর্যাস্তের সময় (নিষিদ্ধ)',
      start: sunsetStart,
      end: sunsetEnd,
      isActiveNow: nowMs >= sunsetStart.getTime() && nowMs < sunsetEnd.getTime(),
    },
  ];

  return {
    tahajjudStart,
    tahajjudEnd,
    ishraqStart,
    ishraqEnd,
    duhaStart,
    duhaEnd,
    makruhWindows,
    isMakruhNow: makruhWindows.some((w) => w.isActiveNow),
  };
}

export function formatPrayerTime(date: Date, use24Hour = false): string {
  const hours = date.getHours();
  const minutes = date.getMinutes();
  const mm = String(minutes).padStart(2, '0');
  if (use24Hour) {
    return `${String(hours).padStart(2, '0')}:${mm}`;
  }
  const period = hours >= 12 ? 'PM' : 'AM';
  const hh = hours % 12 || 12;
  return `${hh}:${mm} ${period}`;
}

export function formatCountdown(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hrs = Math.floor(totalSeconds / 3600);
  const mins = Math.floor((totalSeconds % 3600) / 60);
  const secs = totalSeconds % 60;
  return [hrs, mins, secs].map((v) => String(v).padStart(2, '0')).join(':');
}

export function getQiblaBearing(location: UserLocation): number {
  const coords = new Coordinates(location.latitude, location.longitude);
  const bearing = Qibla(coords);
  return ((bearing % 360) + 360) % 360;
}

export function getDistanceToKaabaKm(location: UserLocation): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(KAABA_COORDS.latitude - location.latitude);
  const dLon = toRad(KAABA_COORDS.longitude - location.longitude);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(location.latitude)) *
      Math.cos(toRad(KAABA_COORDS.latitude)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c);
}

export function getCompassCardinal(deg: number): string {
  const normalized = ((deg % 360) + 360) % 360;
  const dirs = ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'];
  const idx = Math.round(normalized / 45) % 8;
  return dirs[idx];
}
