import AsyncStorage from '@react-native-async-storage/async-storage';
import * as Notifications from 'expo-notifications';
import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { AppState, Platform } from 'react-native';

import { DEFAULT_LOCATION } from '@/src/data/cities';
import {
  canScheduleNativeExactAlarms,
  isNativeAdhanAvailable,
  refreshNativeWidgets,
} from '@/src/services/nativeAdhanService';
import { scheduleWeeklyAdhanNotifications } from '@/src/services/notificationService';
import { DEFAULT_PRAYER_ADJUSTMENTS } from '@/src/services/prayerService';
import type {
  AppLanguage,
  AppSettings,
  AutoSilentDelayMin,
  AutoSilentDurationMin,
  BookmarkItem,
  CalculationMethodKey,
  CustomDuaItem,
  FardPrayerName,
  LastReadState,
  MadhabKey,
  MuezzinId,
  PreAdhanMinutes,
  PrayerAlertMode,
  PrayerTimeAdjustment,
  RamadanHomeMode,
  ReadingTheme,
  ReciterId,
  TasbihState,
  TranslationLanguage,
  UserLocation,
} from '@/src/types';

const SETTINGS_STORAGE_KEY = '@noor_salah_settings_v1';

const DEFAULT_SETTINGS: AppSettings = {
  location: DEFAULT_LOCATION,
  calculationMethod: 'Karachi',
  madhab: 'hanafi',
  muezzin: 'makkah',
  prayerAlerts: {
    fajr: 'adhan',
    dhuhr: 'adhan',
    asr: 'adhan',
    maghrib: 'adhan',
    isha: 'adhan',
  },
  prayerAdjustments: DEFAULT_PRAYER_ADJUSTMENTS,
  defaultReciter: 'alafasy',
  arabicFontSize: 28,
  showTranslation: true,
  translationLanguage: 'en',
  bookmarks: [],
  lastRead: null,
  favoriteDuas: [],
  tasbih: {
    presetId: 'subhanallah',
    count: 0,
    rounds: 0,
    total: 0,
  },
  dailyReflectionReminder: true,
  appLanguage: 'en',
  readingTheme: 'default',
  preAdhanMinutes: 0,
  jumuahKahfReminder: true,
  stickyPrayerBar: false,
  ayahNotes: {},
  customDuas: [],
  favoriteHadiths: [],
  showTajweedColors: false,
  showTransliteration: false,
  hijriOffsetDays: 0,
  ramadanHomeMode: 'show',
  duaCardOrder: [],
  homeQuickCardOrder: [],
  homeSectionOrder: [],
  adhanOverrideSilent: true,
  fajrFadeIn: true,
  prayerAutoSilentEnabled: false,
  prayerAutoSilentDelayMin: 10,
  prayerAutoSilentDurationMin: 20,
};

interface SettingsContextValue {
  settings: AppSettings;
  hydrated: boolean;
  scheduledCount: number;
  notificationPermission: boolean | null;
  setLocation: (location: UserLocation, recommendedMethod?: CalculationMethodKey) => void;
  setCalculationMethod: (method: CalculationMethodKey) => void;
  setMadhab: (madhab: MadhabKey) => void;
  setMuezzin: (muezzin: MuezzinId) => void;
  setPrayerAlert: (prayer: FardPrayerName, mode: PrayerAlertMode) => void;
  cyclePrayerAlert: (prayer: FardPrayerName) => void;
  setPrayerAdjustment: (prayer: FardPrayerName, adjustment: PrayerTimeAdjustment) => void;
  resetAllPrayerAdjustments: () => void;
  setDefaultReciter: (reciter: ReciterId) => void;
  setArabicFontSize: (size: number) => void;
  setShowTranslation: (show: boolean) => void;
  setTranslationLanguage: (lang: TranslationLanguage) => void;
  toggleBookmark: (item: Omit<BookmarkItem, 'createdAt'>) => void;
  isBookmarked: (surahNumber: number, ayahNumber: number) => boolean;
  setLastRead: (lastRead: LastReadState) => void;
  toggleFavoriteDua: (duaId: string) => void;
  updateTasbih: (patch: Partial<TasbihState>) => void;
  setDailyReflectionReminder: (enabled: boolean) => void;
  setAppLanguage: (lang: AppLanguage) => void;
  setReadingTheme: (theme: ReadingTheme) => void;
  setPreAdhanMinutes: (mins: PreAdhanMinutes) => void;
  setJumuahKahfReminder: (enabled: boolean) => void;
  setStickyPrayerBar: (enabled: boolean) => void;
  setAyahNote: (surahNumber: number, ayahNumber: number, text: string) => void;
  addCustomDua: (item: Omit<CustomDuaItem, 'id' | 'createdAt'>) => void;
  deleteCustomDua: (id: string) => void;
  toggleFavoriteHadith: (hadithNumber: number) => void;
  setShowTajweedColors: (enabled: boolean) => void;
  setShowTransliteration: (enabled: boolean) => void;
  setHijriOffsetDays: (days: number) => void;
  setRamadanHomeMode: (mode: RamadanHomeMode) => void;
  setDuaCardOrder: (order: string[]) => void;
  setHomeQuickCardOrder: (order: string[]) => void;
  setHomeSectionOrder: (order: string[]) => void;
  setAdhanOverrideSilent: (enabled: boolean) => void;
  setFajrFadeIn: (enabled: boolean) => void;
  setPrayerAutoSilentEnabled: (enabled: boolean) => void;
  setPrayerAutoSilentDelayMin: (mins: AutoSilentDelayMin) => void;
  setPrayerAutoSilentDurationMin: (mins: AutoSilentDurationMin) => void;
  rescheduleAdhanNotifications: () => Promise<{ scheduled: number; permissionGranted: boolean }>;
  reloadSettingsFromStorage: () => Promise<void>;
}

const SettingsContext = createContext<SettingsContextValue | null>(null);

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [hydrated, setHydrated] = useState(false);
  const [scheduledCount, setScheduledCount] = useState(0);
  const [notificationPermission, setNotificationPermission] = useState<boolean | null>(null);
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const lastAutoScheduleRef = useRef<number>(0);
  const notificationPermissionRef = useRef<boolean | null>(null);
  const exactAlarmAllowedRef = useRef<boolean | null>(null);

  const reloadSettingsFromStorage = useCallback(async () => {
    try {
      const raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return;
      const parsed = JSON.parse(raw) as Partial<AppSettings>;
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) return;
      setSettings((prev) => ({
        ...prev,
        ...parsed,
        location: parsed.location ?? prev.location,
        prayerAlerts: {
          ...prev.prayerAlerts,
          ...(parsed.prayerAlerts ?? {}),
        },
        prayerAdjustments: {
          ...prev.prayerAdjustments,
          ...(parsed.prayerAdjustments ?? {}),
        },
        tasbih: {
          ...prev.tasbih,
          ...(parsed.tasbih ?? {}),
        },
        bookmarks: Array.isArray(parsed.bookmarks) ? parsed.bookmarks : prev.bookmarks,
        favoriteDuas: Array.isArray(parsed.favoriteDuas) ? parsed.favoriteDuas : prev.favoriteDuas,
        ayahNotes:
          parsed.ayahNotes && typeof parsed.ayahNotes === 'object'
            ? parsed.ayahNotes
            : prev.ayahNotes,
        customDuas: Array.isArray(parsed.customDuas) ? parsed.customDuas : prev.customDuas,
        favoriteHadiths: Array.isArray(parsed.favoriteHadiths)
          ? parsed.favoriteHadiths
          : prev.favoriteHadiths,
        showTajweedColors:
          typeof parsed.showTajweedColors === 'boolean'
            ? parsed.showTajweedColors
            : prev.showTajweedColors,
        showTransliteration:
          typeof parsed.showTransliteration === 'boolean'
            ? parsed.showTransliteration
            : prev.showTransliteration,
        hijriOffsetDays:
          typeof parsed.hijriOffsetDays === 'number' &&
          Number.isFinite(parsed.hijriOffsetDays)
            ? Math.max(-2, Math.min(2, Math.round(parsed.hijriOffsetDays)))
            : prev.hijriOffsetDays,
        ramadanHomeMode:
          parsed.ramadanHomeMode === 'auto' ||
          parsed.ramadanHomeMode === 'show' ||
          parsed.ramadanHomeMode === 'hide'
            ? parsed.ramadanHomeMode
            : prev.ramadanHomeMode,
        duaCardOrder: Array.isArray(parsed.duaCardOrder)
          ? parsed.duaCardOrder.filter((x): x is string => typeof x === 'string')
          : prev.duaCardOrder,
        homeQuickCardOrder: Array.isArray(parsed.homeQuickCardOrder)
          ? parsed.homeQuickCardOrder.filter((x): x is string => typeof x === 'string')
          : prev.homeQuickCardOrder,
        homeSectionOrder: Array.isArray(parsed.homeSectionOrder)
          ? parsed.homeSectionOrder.filter((x): x is string => typeof x === 'string')
          : prev.homeSectionOrder,
        adhanOverrideSilent:
          typeof parsed.adhanOverrideSilent === 'boolean'
            ? parsed.adhanOverrideSilent
            : prev.adhanOverrideSilent,
        fajrFadeIn:
          typeof parsed.fajrFadeIn === 'boolean'
            ? parsed.fajrFadeIn
            : prev.fajrFadeIn,
        prayerAutoSilentEnabled:
          typeof parsed.prayerAutoSilentEnabled === 'boolean'
            ? parsed.prayerAutoSilentEnabled
            : prev.prayerAutoSilentEnabled,
        prayerAutoSilentDelayMin:
          parsed.prayerAutoSilentDelayMin === 5 ||
          parsed.prayerAutoSilentDelayMin === 10 ||
          parsed.prayerAutoSilentDelayMin === 15
            ? parsed.prayerAutoSilentDelayMin
            : prev.prayerAutoSilentDelayMin,
        prayerAutoSilentDurationMin:
          parsed.prayerAutoSilentDurationMin === 15 ||
          parsed.prayerAutoSilentDurationMin === 20 ||
          parsed.prayerAutoSilentDurationMin === 30 ||
          parsed.prayerAutoSilentDurationMin === 45
            ? parsed.prayerAutoSilentDurationMin
            : prev.prayerAutoSilentDurationMin,
      }));
    } catch {}
  }, []);

  // Hydrate persisted settings
  useEffect(() => {
    reloadSettingsFromStorage().finally(() => setHydrated(true));
  }, [reloadSettingsFromStorage]);

  // Persist on change after hydration
  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings)).catch(() => {});
  }, [settings, hydrated]);

  // Schedule native Adhan notifications when prayer-relevant settings change
  const scheduleKey = `${settings.location.latitude.toFixed(4)},${settings.location.longitude.toFixed(4)}|${settings.calculationMethod}|${settings.madhab}|${settings.muezzin}|${JSON.stringify(settings.prayerAlerts)}|${JSON.stringify(settings.prayerAdjustments)}|${settings.dailyReflectionReminder}|${settings.preAdhanMinutes}|${settings.jumuahKahfReminder}|${settings.stickyPrayerBar}|${settings.adhanOverrideSilent ?? true}|${settings.fajrFadeIn ?? true}|${settings.prayerAutoSilentEnabled ?? false}|${settings.prayerAutoSilentDelayMin ?? 10}|${settings.prayerAutoSilentDurationMin ?? 20}`;

  const rescheduleAdhanNotifications = useCallback(async () => {
    const result = await scheduleWeeklyAdhanNotifications(settingsRef.current);
    lastAutoScheduleRef.current = Date.now();
    notificationPermissionRef.current = result.permissionGranted;
    setScheduledCount(result.scheduled);
    setNotificationPermission(result.permissionGranted);
    if (Platform.OS === 'android' && isNativeAdhanAvailable()) {
      canScheduleNativeExactAlarms()
        .then((ok) => {
          exactAlarmAllowedRef.current = ok;
        })
        .catch(() => {});
    }
    return result;
  }, []);

  useEffect(() => {
    if (!hydrated || Platform.OS === 'web') return;
    const timer = setTimeout(() => {
      scheduleWeeklyAdhanNotifications(settingsRef.current)
        .then((res) => {
          lastAutoScheduleRef.current = Date.now();
          notificationPermissionRef.current = res.permissionGranted;
          setScheduledCount(res.scheduled);
          setNotificationPermission(res.permissionGranted);
        })
        .catch(() => {});
      if (Platform.OS === 'android' && isNativeAdhanAvailable()) {
        canScheduleNativeExactAlarms()
          .then((ok) => {
            exactAlarmAllowedRef.current = ok;
          })
          .catch(() => {});
      }
    }, 350);
    return () => clearTimeout(timer);
  }, [hydrated, scheduleKey]);

  // Refresh widgets and immediately re-arm alarms when permissions flip to allowed or after 6h
  useEffect(() => {
    if (!hydrated || Platform.OS === 'web') return;
    const SIX_HOURS_MS = 6 * 60 * 60 * 1000;
    const sub = AppState.addEventListener('change', (state) => {
      if (state !== 'active') return;
      const onNativeAndroid = Platform.OS === 'android' && isNativeAdhanAvailable();
      if (onNativeAndroid) {
        refreshNativeWidgets().catch(() => {});
      }
      const checkAndReschedule = async () => {
        // Read-only check so returning from refusal dialog NEVER re-prompts on Android 13+
        let notifNow: boolean | null = null;
        try {
          const perm = await Notifications.getPermissionsAsync();
          notifNow = perm.granted;
        } catch {}
        const notifFlippedToAllowed =
          notifNow === true && notificationPermissionRef.current !== true;
        if (notifNow !== null) {
          notificationPermissionRef.current = notifNow;
          setNotificationPermission(notifNow);
        }

        let exactFlippedToAllowed = false;
        if (onNativeAndroid) {
          const exactNow = await canScheduleNativeExactAlarms().catch(() => null);
          if (exactNow === true && exactAlarmAllowedRef.current === false) {
            exactFlippedToAllowed = true;
          }
          exactAlarmAllowedRef.current = exactNow;
        }

        const needsReschedule =
          notifFlippedToAllowed ||
          exactFlippedToAllowed ||
          (notifNow === true && Date.now() - lastAutoScheduleRef.current >= SIX_HOURS_MS);
        if (!needsReschedule) return;
        const res = await scheduleWeeklyAdhanNotifications(settingsRef.current, {
          requestPermission: false,
        });
        lastAutoScheduleRef.current = Date.now();
        notificationPermissionRef.current = res.permissionGranted;
        setScheduledCount(res.scheduled);
        setNotificationPermission(res.permissionGranted);
      };
      checkAndReschedule().catch(() => {});
    });
    return () => sub.remove();
  }, [hydrated]);

  const setLocation = useCallback(
    (location: UserLocation, recommendedMethod?: CalculationMethodKey) => {
      setSettings((prev) => ({
        ...prev,
        location,
        calculationMethod: recommendedMethod ?? prev.calculationMethod,
      }));
    },
    []
  );

  const setCalculationMethod = useCallback((calculationMethod: CalculationMethodKey) => {
    setSettings((prev) => ({ ...prev, calculationMethod }));
  }, []);

  const setMadhab = useCallback((madhab: MadhabKey) => {
    setSettings((prev) => ({ ...prev, madhab }));
  }, []);

  const setMuezzin = useCallback((muezzin: MuezzinId) => {
    setSettings((prev) => ({ ...prev, muezzin }));
  }, []);

  const setPrayerAlert = useCallback((prayer: FardPrayerName, mode: PrayerAlertMode) => {
    setSettings((prev) => ({
      ...prev,
      prayerAlerts: {
        ...prev.prayerAlerts,
        [prayer]: mode,
      },
    }));
  }, []);

  const cyclePrayerAlert = useCallback((prayer: FardPrayerName) => {
    setSettings((prev) => {
      const current = prev.prayerAlerts[prayer];
      const next: PrayerAlertMode =
        current === 'adhan' ? 'vibrate' : current === 'vibrate' ? 'silent' : 'adhan';
      return {
        ...prev,
        prayerAlerts: {
          ...prev.prayerAlerts,
          [prayer]: next,
        },
      };
    });
  }, []);

  const setPrayerAdjustment = useCallback(
    (prayer: FardPrayerName, adjustment: PrayerTimeAdjustment) => {
      setSettings((prev) => ({
        ...prev,
        prayerAdjustments: {
          ...prev.prayerAdjustments,
          [prayer]: adjustment,
        },
      }));
    },
    []
  );

  const resetAllPrayerAdjustments = useCallback(() => {
    setSettings((prev) => ({
      ...prev,
      prayerAdjustments: { ...DEFAULT_PRAYER_ADJUSTMENTS },
    }));
  }, []);

  const setDefaultReciter = useCallback((defaultReciter: ReciterId) => {
    setSettings((prev) => ({ ...prev, defaultReciter }));
  }, []);

  const setArabicFontSize = useCallback((size: number) => {
    const clamped = Math.max(20, Math.min(44, Math.round(size)));
    setSettings((prev) => ({ ...prev, arabicFontSize: clamped }));
  }, []);

  const setShowTranslation = useCallback((showTranslation: boolean) => {
    setSettings((prev) => ({ ...prev, showTranslation }));
  }, []);

  const setTranslationLanguage = useCallback((translationLanguage: TranslationLanguage) => {
    setSettings((prev) => ({ ...prev, translationLanguage }));
  }, []);

  const toggleBookmark = useCallback((item: Omit<BookmarkItem, 'createdAt'>) => {
    setSettings((prev) => {
      const exists = prev.bookmarks.some(
        (b) => b.surahNumber === item.surahNumber && b.ayahNumber === item.ayahNumber
      );
      const bookmarks = exists
        ? prev.bookmarks.filter(
            (b) => !(b.surahNumber === item.surahNumber && b.ayahNumber === item.ayahNumber)
          )
        : [{ ...item, createdAt: Date.now() }, ...prev.bookmarks];
      return { ...prev, bookmarks };
    });
  }, []);

  const isBookmarked = useCallback(
    (surahNumber: number, ayahNumber: number) =>
      settings.bookmarks.some(
        (b) => b.surahNumber === surahNumber && b.ayahNumber === ayahNumber
      ),
    [settings.bookmarks]
  );

  const setLastRead = useCallback((lastRead: LastReadState) => {
    setSettings((prev) => ({ ...prev, lastRead }));
  }, []);

  const toggleFavoriteDua = useCallback((duaId: string) => {
    setSettings((prev) => {
      const exists = prev.favoriteDuas.includes(duaId);
      return {
        ...prev,
        favoriteDuas: exists
          ? prev.favoriteDuas.filter((id) => id !== duaId)
          : [duaId, ...prev.favoriteDuas],
      };
    });
  }, []);

  const updateTasbih = useCallback((patch: Partial<TasbihState>) => {
    setSettings((prev) => ({
      ...prev,
      tasbih: {
        ...prev.tasbih,
        ...patch,
      },
    }));
  }, []);

  const setDailyReflectionReminder = useCallback((dailyReflectionReminder: boolean) => {
    setSettings((prev) => ({ ...prev, dailyReflectionReminder }));
  }, []);

  const setAppLanguage = useCallback((appLanguage: AppLanguage) => {
    setSettings((prev) => ({ ...prev, appLanguage }));
  }, []);

  const setReadingTheme = useCallback((readingTheme: ReadingTheme) => {
    setSettings((prev) => ({ ...prev, readingTheme }));
  }, []);

  const setPreAdhanMinutes = useCallback((preAdhanMinutes: PreAdhanMinutes) => {
    setSettings((prev) => ({ ...prev, preAdhanMinutes }));
  }, []);

  const setJumuahKahfReminder = useCallback((jumuahKahfReminder: boolean) => {
    setSettings((prev) => ({ ...prev, jumuahKahfReminder }));
  }, []);

  const setStickyPrayerBar = useCallback((stickyPrayerBar: boolean) => {
    setSettings((prev) => ({ ...prev, stickyPrayerBar }));
  }, []);

  const setAyahNote = useCallback(
    (surahNumber: number, ayahNumber: number, text: string) => {
      const key = `${surahNumber}:${ayahNumber}`;
      const trimmed = text.trim();
      setSettings((prev) => {
        const nextNotes = { ...(prev.ayahNotes ?? {}) };
        if (!trimmed) {
          delete nextNotes[key];
        } else {
          nextNotes[key] = trimmed;
        }
        return { ...prev, ayahNotes: nextNotes };
      });
    },
    []
  );

  const addCustomDua = useCallback(
    (item: Omit<CustomDuaItem, 'id' | 'createdAt'>) => {
      const newDua: CustomDuaItem = {
        ...item,
        id: `custom-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        createdAt: Date.now(),
      };
      setSettings((prev) => ({
        ...prev,
        customDuas: [newDua, ...(prev.customDuas ?? [])],
      }));
    },
    []
  );

  const deleteCustomDua = useCallback((id: string) => {
    setSettings((prev) => ({
      ...prev,
      customDuas: (prev.customDuas ?? []).filter((d) => d.id !== id),
    }));
  }, []);

  const toggleFavoriteHadith = useCallback((hadithNumber: number) => {
    setSettings((prev) => {
      const list = prev.favoriteHadiths ?? [];
      const exists = list.includes(hadithNumber);
      return {
        ...prev,
        favoriteHadiths: exists
          ? list.filter((n) => n !== hadithNumber)
          : [hadithNumber, ...list],
      };
    });
  }, []);

  const setShowTajweedColors = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, showTajweedColors: enabled }));
  }, []);

  const setShowTransliteration = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, showTransliteration: enabled }));
  }, []);

  const setHijriOffsetDays = useCallback((days: number) => {
    const clamped = Math.max(-2, Math.min(2, Math.round(days)));
    setSettings((prev) => ({ ...prev, hijriOffsetDays: clamped }));
  }, []);

  const setRamadanHomeMode = useCallback((mode: RamadanHomeMode) => {
    setSettings((prev) => ({ ...prev, ramadanHomeMode: mode }));
  }, []);

  const setDuaCardOrder = useCallback((order: string[]) => {
    setSettings((prev) => ({ ...prev, duaCardOrder: order }));
  }, []);

  const setHomeQuickCardOrder = useCallback((order: string[]) => {
    setSettings((prev) => ({ ...prev, homeQuickCardOrder: order }));
  }, []);

  const setHomeSectionOrder = useCallback((order: string[]) => {
    setSettings((prev) => ({ ...prev, homeSectionOrder: order }));
  }, []);

  const setAdhanOverrideSilent = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, adhanOverrideSilent: enabled }));
  }, []);

  const setFajrFadeIn = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, fajrFadeIn: enabled }));
  }, []);

  const setPrayerAutoSilentEnabled = useCallback((enabled: boolean) => {
    setSettings((prev) => ({ ...prev, prayerAutoSilentEnabled: enabled }));
  }, []);

  const setPrayerAutoSilentDelayMin = useCallback((mins: AutoSilentDelayMin) => {
    setSettings((prev) => ({ ...prev, prayerAutoSilentDelayMin: mins }));
  }, []);

  const setPrayerAutoSilentDurationMin = useCallback((mins: AutoSilentDurationMin) => {
    setSettings((prev) => ({ ...prev, prayerAutoSilentDurationMin: mins }));
  }, []);

  const value = useMemo<SettingsContextValue>(
    () => ({
      settings,
      hydrated,
      scheduledCount,
      notificationPermission,
      setLocation,
      setCalculationMethod,
      setMadhab,
      setMuezzin,
      setPrayerAlert,
      cyclePrayerAlert,
      setPrayerAdjustment,
      resetAllPrayerAdjustments,
      setDefaultReciter,
      setArabicFontSize,
      setShowTranslation,
      setTranslationLanguage,
      toggleBookmark,
      isBookmarked,
      setLastRead,
      toggleFavoriteDua,
      updateTasbih,
      setDailyReflectionReminder,
      setAppLanguage,
      setReadingTheme,
      setPreAdhanMinutes,
      setJumuahKahfReminder,
      setStickyPrayerBar,
      setAyahNote,
      addCustomDua,
      deleteCustomDua,
      toggleFavoriteHadith,
      setShowTajweedColors,
      setShowTransliteration,
      setHijriOffsetDays,
      setRamadanHomeMode,
      setDuaCardOrder,
      setHomeQuickCardOrder,
      setHomeSectionOrder,
      setAdhanOverrideSilent,
      setFajrFadeIn,
      setPrayerAutoSilentEnabled,
      setPrayerAutoSilentDelayMin,
      setPrayerAutoSilentDurationMin,
      rescheduleAdhanNotifications,
      reloadSettingsFromStorage,
    }),
    [
      settings,
      hydrated,
      scheduledCount,
      notificationPermission,
      setLocation,
      setCalculationMethod,
      setMadhab,
      setMuezzin,
      setPrayerAlert,
      cyclePrayerAlert,
      setPrayerAdjustment,
      resetAllPrayerAdjustments,
      setDefaultReciter,
      setArabicFontSize,
      setShowTranslation,
      setTranslationLanguage,
      toggleBookmark,
      isBookmarked,
      setLastRead,
      toggleFavoriteDua,
      updateTasbih,
      setDailyReflectionReminder,
      setAppLanguage,
      setReadingTheme,
      setPreAdhanMinutes,
      setJumuahKahfReminder,
      setStickyPrayerBar,
      setAyahNote,
      addCustomDua,
      deleteCustomDua,
      toggleFavoriteHadith,
      setShowTajweedColors,
      setShowTransliteration,
      setHijriOffsetDays,
      setRamadanHomeMode,
      setDuaCardOrder,
      setHomeQuickCardOrder,
      setHomeSectionOrder,
      setAdhanOverrideSilent,
      setFajrFadeIn,
      setPrayerAutoSilentEnabled,
      setPrayerAutoSilentDelayMin,
      setPrayerAutoSilentDurationMin,
      rescheduleAdhanNotifications,
      reloadSettingsFromStorage,
    ]
  );

  return <SettingsContext.Provider value={value}>{children}</SettingsContext.Provider>;
}

export function useSettings(): SettingsContextValue {
  const ctx = useContext(SettingsContext);
  if (!ctx) {
    throw new Error('useSettings must be used within SettingsProvider');
  }
  return ctx;
}
